(function () {
  'use strict';
  const VK = window.VK, M = VK.M;
  const MAXC = 1400, MAXS = 160, MAXVM = 160, MAXP = 2600, MAXT = 128, MAXD = 320;

  const SKYFN = `
uniform vec3 uSunDir, uSunCol, uSkyTop, uSkyHor, uSkyGnd;
vec3 skyBase(vec3 d){
  float t = d.y;
  vec3 c = t > 0.0 ? mix(uSkyHor, uSkyTop, pow(t, 0.45)) : mix(uSkyHor, uSkyGnd, pow(-t, 0.35));
  float s = max(dot(d, uSunDir), 0.0);
  c += uSunCol * (pow(s, 6.0) * 0.06 + pow(s, 48.0) * 0.14);
  return c;
}`;
  const VS_WORLD = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aT; layout(location=3) in vec4 aC; layout(location=4) in float aL;
uniform mat4 uVP;
out vec3 vW; out vec3 vN; out vec2 vUV; out vec4 vC; out float vL;
void main(){ vW = aP; vN = aN; vUV = aT; vC = aC; vL = aL; gl_Position = uVP * vec4(aP, 1.0); }`;
  const VS_INST = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aT;
layout(location=5) in vec4 m0; layout(location=6) in vec4 m1; layout(location=7) in vec4 m2; layout(location=8) in vec4 m3; layout(location=9) in vec4 iC;
uniform mat4 uVP;
out vec3 vW; out vec3 vN; out vec2 vUV; out vec4 vC; out float vL;
void main(){
  mat4 M = mat4(m0, m1, m2, m3); vec4 w = M * vec4(aP, 1.0); vW = w.xyz;
  vec3 s2 = vec3(dot(m0.xyz, m0.xyz), dot(m1.xyz, m1.xyz), dot(m2.xyz, m2.xyz));
  vN = normalize(mat3(M) * (aN / s2)); vUV = aT; vC = iC; vL = -1.0; gl_Position = uVP * w;
}`;
  const FS_DEPTH = `#version 300 es
precision lowp float; void main(){}`;
  const FS_LIT = `#version 300 es
precision highp float; precision highp sampler2DArray; precision highp sampler2DShadow;
in vec3 vW; in vec3 vN; in vec2 vUV; in vec4 vC; in float vL;
uniform sampler2DArray uTex; uniform sampler2DShadow uShadow; uniform sampler2D uAO;
uniform mat4 uSVP; uniform vec3 uCam, uSkyAmb, uGndAmb, uFogCol;
uniform float uFogD, uShadowOn, uShadowTexel, uWorldA, uBevel, uShadowHi;
uniform vec4 uPL[4]; uniform vec3 uPC[4];
out vec4 oC;
${SKYFN}
void main(){
  vec3 N = normalize(vN); vec3 V = normalize(uCam - vW);
  vec3 alb = vC.rgb; float gloss = 0.25; float emis = vC.a; float ao = 1.0;
  if (vL >= 0.0) {
    vec4 t = texture(uTex, vec3(vUV, vL)); alb *= pow(t.rgb, vec3(2.2)); gloss = t.a;
    float h = dot(t.rgb, vec3(0.333));
    vec3 dpx = dFdx(vW), dpy = dFdy(vW); float hx = dFdx(h), hy = dFdy(h);
    vec3 r1 = cross(dpy, N), r2 = cross(N, dpx); float det = dot(dpx, r1);
    if (abs(det) > 1e-9) { vec3 g = sign(det) * (hx * r1 + hy * r2); N = normalize(abs(det) * N - 0.022 * g); }
    if (vN.y > 0.7 && vW.y < 0.05) ao = texture(uAO, (vW.xz + uWorldA + 4.0) / (2.0 * uWorldA + 8.0)).r;
    else if (abs(vN.y) < 0.5) ao = mix(0.55, 1.0, smoothstep(0.0, 1.5, vW.y));
  } else {
    gloss = 0.5;
    if (uBevel > 0.5) { vec2 e = min(vUV, 1.0 - vUV); alb *= mix(0.5, 1.0, smoothstep(0.0, 0.09, min(e.x, e.y))); }
  }
  float ndl = max(dot(N, uSunDir), 0.0);
  float sh = 1.0;
  if (uShadowOn > 0.5) {
    vec4 sp = uSVP * vec4(vW + vN * 0.06, 1.0); vec3 sc = sp.xyz / sp.w * 0.5 + 0.5;
    if (sc.x > 0.0 && sc.x < 1.0 && sc.y > 0.0 && sc.y < 1.0 && sc.z < 1.0) {
      float z = sc.z - 0.0007; sh = 0.0;
      if (uShadowHi > 0.5) { for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) sh += texture(uShadow, vec3(sc.xy + vec2(float(i), float(j)) * uShadowTexel, z)); sh /= 9.0; }
      else { sh = texture(uShadow, vec3(sc.xy, z)); sh += texture(uShadow, vec3(sc.xy + vec2(uShadowTexel, 0.0), z)); sh += texture(uShadow, vec3(sc.xy + vec2(0.0, uShadowTexel), z)); sh += texture(uShadow, vec3(sc.xy + vec2(uShadowTexel), z)); sh *= 0.25; }
    }
  }
  vec3 amb = mix(uGndAmb, uSkyAmb, N.y * 0.5 + 0.5);
  vec3 lit = amb * ao + uSunCol * ndl * sh;
  for (int i = 0; i < 4; i++) {
    vec3 L = uPL[i].xyz - vW; float d = length(L); float a = clamp(1.0 - d / max(uPL[i].w, 0.01), 0.0, 1.0); a *= a;
    lit += uPC[i] * a * max(dot(N, L / max(d, 0.001)), 0.0) * 1.6;
  }
  vec3 col = alb * lit;
  vec3 H = normalize(uSunDir + V);
  float spec = pow(max(dot(N, H), 0.0), 18.0 + gloss * 200.0) * (0.15 + gloss * 2.2) * sh * step(0.0, ndl);
  col += uSunCol * spec * gloss;
  vec3 R = reflect(-V, N);
  float fr = 0.03 + 0.97 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
  col += skyBase(R) * (fr * gloss * 2.2 + gloss * 0.10) * ao;
  col += alb * emis;
  float dist = length(uCam - vW);
  float f = 1.0 - exp(-pow(dist * uFogD, 1.5));
  vec3 fc = uFogCol + uSunCol * 0.04 * pow(max(dot(-V, uSunDir), 0.0), 8.0);
  col = mix(col, fc, clamp(f, 0.0, 1.0));
  oC = vec4(col, 1.0);
}`;
  const VS_TRI = `#version 300 es
out vec2 vUv; out vec2 vP;
void main(){ vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); vUv = p; vP = p * 2.0 - 1.0; gl_Position = vec4(vP, 0.9999, 1.0); }`;
  const FS_SKY = `#version 300 es
precision highp float;
in vec2 vP; uniform vec3 uCam, uF, uR, uU, uSil; uniform vec2 uTan; uniform float uTime, uStars, uClouds, uWin; uniform vec3 uTrim;
out vec4 oC;
${SKYFN}
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * vn(p); p *= 2.03; a *= 0.5; } return s; }
void main(){
  vec3 d = normalize(uF + uR * (vP.x * uTan.x) + uU * (vP.y * uTan.y));
  vec3 c = skyBase(d);
  float s = dot(d, uSunDir); c += uSunCol * smoothstep(0.9988, 0.9996, s) * 2.0;
  if (uStars > 0.0 && d.y > 0.0) {
    vec3 p = d * 160.0; vec2 q = p.xz / (1.0 + abs(p.y) * 0.002) + p.y * 0.37; vec2 ip = floor(q); float h = hash(ip + 7.0);
    float tw = 0.65 + 0.35 * sin(uTime * 2.0 + h * 60.0); float m = smoothstep(0.35, 0.0, length(fract(q) - 0.5));
    c += vec3(0.75, 0.85, 1.0) * step(0.985, h) * tw * m * smoothstep(0.0, 0.35, d.y) * uStars * 1.6;
  }
  if (uClouds > 0.0 && d.y > 0.01) {
    vec2 uv = d.xz / (d.y + 0.13) * 0.8 + vec2(uTime * 0.006, uTime * 0.002); float n = fbm(uv * 1.6);
    float cov = smoothstep(0.5, 0.8, n) * uClouds;
    float shade = smoothstep(0.35, 0.85, fbm(uv * 1.6 + uSunDir.xz * 0.2));
    vec3 cc = mix(uSkyHor * 0.55 + 0.05, min(uSunCol * 0.32 + vec3(0.45), vec3(1.7)), shade);
    c = mix(c, cc, cov * smoothstep(0.01, 0.22, d.y));
  }
  float az = atan(d.x, d.z);
  float col = floor(az * 70.0); float bh = 0.02 + 0.075 * hash(vec2(col, 7.0)) * step(0.3, hash(vec2(col, 9.0))) + 0.02 * vn(vec2(az * 6.0, 2.0));
  if (d.y < bh) {
    vec3 sil = uSil;
    if (uWin > 0.5) { vec2 wc = vec2(floor(az * 420.0), floor(d.y * 260.0)); float wl = step(0.9, hash(wc)) * step(0.015, d.y); sil += mix(uTrim, vec3(1.0, 0.85, 0.5), hash(wc + 3.0)) * wl * 1.4; }
    c = sil;
  }
  oC = vec4(c, 1.0);
}`;
  const VS_PART = `#version 300 es
layout(location=0) in vec2 aQ; layout(location=1) in vec4 iPS; layout(location=2) in vec4 iCol; layout(location=3) in vec4 iVel; layout(location=4) in vec4 iEx;
uniform mat4 uVP; uniform vec3 uRight, uUp, uCam;
out vec2 vQ; out vec4 vCol; out float vShape;
void main(){
  vec3 wp = iPS.xyz;
  if (iVel.w > 0.0) {
    float sp = length(iVel.xyz);
    if (sp > 0.001) { vec3 ax = iVel.xyz / sp; vec3 tc = normalize(uCam - wp); vec3 sd = normalize(cross(ax, tc)); wp += ax * aQ.y * iPS.w * iVel.w + sd * aQ.x * iPS.w; }
    else wp += (uRight * aQ.x + uUp * aQ.y) * iPS.w;
  } else {
    float c = cos(iEx.y), s = sin(iEx.y); vec2 q = vec2(aQ.x * c - aQ.y * s, aQ.x * s + aQ.y * c);
    wp += (uRight * q.x + uUp * q.y) * iPS.w;
  }
  vQ = aQ; vCol = iCol; vShape = iEx.x; gl_Position = uVP * vec4(wp, 1.0);
}`;
  const FS_PART = `#version 300 es
precision highp float;
in vec2 vQ; in vec4 vCol; in float vShape; uniform float uAdd; out vec4 oC;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main(){
  float r2 = dot(vQ, vQ); if (r2 > 1.0) discard; float r = sqrt(r2); float a;
  if (vShape < 0.5) a = exp(-r2 * 4.0) * (1.0 - smoothstep(0.7, 1.0, r));
  else if (vShape < 1.5) { float n = hash(floor(vQ * 6.0 + vCol.r * 13.0)); a = (1.0 - smoothstep(0.2, 1.0, r)) * (0.75 + 0.25 * n); }
  else if (vShape < 2.5) a = smoothstep(0.55, 0.85, r) * (1.0 - smoothstep(0.85, 1.0, r));
  else { float ang = atan(vQ.y, vQ.x); float star = 0.5 + 0.5 * pow(abs(cos(ang * 2.0)), 6.0); a = exp(-r2 * 3.0) * star * 1.2 + exp(-r2 * 14.0) * 1.2; }
  a *= vCol.a;
  if (uAdd > 0.5) oC = vec4(vCol.rgb * a, 0.0); else oC = vec4(vCol.rgb * a, a);
}`;
  const VS_TRACE = `#version 300 es
layout(location=0) in vec2 aQ; layout(location=1) in vec4 iA; layout(location=2) in vec4 iB; layout(location=3) in vec4 iCol;
uniform mat4 uVP; uniform vec3 uCam; out vec2 vQ; out vec4 vCol;
void main(){
  vec3 ax = iB.xyz - iA.xyz; float t = aQ.y * 0.5 + 0.5; vec3 p = iA.xyz + ax * t;
  vec3 tc = normalize(uCam - p); vec3 sd = normalize(cross(ax, tc) + vec3(1e-5)); p += sd * aQ.x * iA.w;
  vQ = vec2(aQ.x, t); vCol = iCol; gl_Position = uVP * vec4(p, 1.0);
}`;
  const FS_TRACE = `#version 300 es
precision highp float; in vec2 vQ; in vec4 vCol; out vec4 oC;
void main(){ float a = exp(-vQ.x * vQ.x * 5.0) * pow(vQ.y, 2.5) * vCol.a; oC = vec4(vCol.rgb * a, 0.0); }`;
  const VS_DECAL = `#version 300 es
layout(location=0) in vec2 aQ; layout(location=1) in vec4 iP; layout(location=2) in vec4 iN; layout(location=3) in vec4 iC;
uniform mat4 uVP; out vec2 vQ; out vec4 vC;
void main(){
  vec3 n = iN.xyz; vec3 up = abs(n.y) > 0.9 ? vec3(1, 0, 0) : vec3(0, 1, 0); vec3 t = normalize(cross(n, up)); vec3 b = cross(n, t);
  float c = cos(iN.w), s = sin(iN.w); vec2 q = vec2(aQ.x * c - aQ.y * s, aQ.x * s + aQ.y * c);
  vec3 p = iP.xyz + n * 0.012 + (t * q.x + b * q.y) * iP.w; vQ = aQ; vC = iC; gl_Position = uVP * vec4(p, 1.0);
}`;
  const FS_DECAL = `#version 300 es
precision highp float; in vec2 vQ; in vec4 vC; out vec4 oC;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main(){
  float r = length(vQ); float ang = atan(vQ.y, vQ.x); float j = 0.75 + 0.25 * hash(vec2(floor(ang * 5.0), vC.g * 9.0));
  float core = 1.0 - smoothstep(0.12, 0.2, r); float halo = (1.0 - smoothstep(0.1, j, r)) * 0.6;
  float a = max(core, halo) * vC.a; oC = vec4(vec3(0.015, 0.012, 0.01) * a, a);
}`;
  const FS_PRE = `#version 300 es
precision highp float; in vec2 vUv; uniform sampler2D uTex; uniform vec2 uInv; uniform float uThr; out vec4 oC;
void main(){
  vec3 c = texture(uTex, vUv + uInv * vec2(-0.5, -0.5)).rgb + texture(uTex, vUv + uInv * vec2(0.5, -0.5)).rgb + texture(uTex, vUv + uInv * vec2(-0.5, 0.5)).rgb + texture(uTex, vUv + uInv * vec2(0.5, 0.5)).rgb;
  c *= 0.25; float br = max(c.r, max(c.g, c.b)); float knee = 0.5; float soft = clamp(br - uThr + knee, 0.0, 2.0 * knee); soft = soft * soft / (4.0 * knee + 1e-4);
  float w = max(soft, br - uThr) / max(br, 1e-4); oC = vec4(min(c * w, vec3(8.0)), 1.0);
}`;
  const FS_DOWN = `#version 300 es
precision highp float; in vec2 vUv; uniform sampler2D uTex; uniform vec2 uInv; out vec4 oC;
void main(){
  vec3 c = texture(uTex, vUv).rgb * 4.0;
  c += texture(uTex, vUv + uInv * vec2(-1, -1)).rgb + texture(uTex, vUv + uInv * vec2(1, -1)).rgb + texture(uTex, vUv + uInv * vec2(-1, 1)).rgb + texture(uTex, vUv + uInv * vec2(1, 1)).rgb;
  oC = vec4(c / 8.0, 1.0);
}`;
  const FS_UP = `#version 300 es
precision highp float; in vec2 vUv; uniform sampler2D uTex; uniform vec2 uInv; uniform float uW; out vec4 oC;
void main(){
  vec3 c = texture(uTex, vUv + uInv * vec2(-1, 0)).rgb + texture(uTex, vUv + uInv * vec2(1, 0)).rgb + texture(uTex, vUv + uInv * vec2(0, -1)).rgb + texture(uTex, vUv + uInv * vec2(0, 1)).rgb;
  c += texture(uTex, vUv + uInv * vec2(-1, -1)).rgb * 0.5 + texture(uTex, vUv + uInv * vec2(1, -1)).rgb * 0.5 + texture(uTex, vUv + uInv * vec2(-1, 1)).rgb * 0.5 + texture(uTex, vUv + uInv * vec2(1, 1)).rgb * 0.5;
  oC = vec4(c / 6.0 * uW, 1.0);
}`;
  const FS_COMP = `#version 300 es
precision highp float; in vec2 vUv; uniform sampler2D uScene, uBloom; uniform float uBloomK, uExp, uHurt, uFlash, uLow, uCA, uTime, uHasBloom; out vec4 oC;
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main(){
  vec2 q = vUv - 0.5; float vig = 1.0 - dot(q, q) * 0.9;
  vec3 c;
  if (uCA > 0.0005) { vec2 o = q * uCA; c = vec3(texture(uScene, vUv + o).r, texture(uScene, vUv).g, texture(uScene, vUv - o).b); }
  else c = texture(uScene, vUv).rgb;
  if (uHasBloom > 0.5) c += texture(uBloom, vUv).rgb * uBloomK;
  c *= uExp;
  c = aces(c);
  c = pow(c, vec3(1.0 / 2.2));
  float l = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(c, vec3(l), uLow * 0.7);
  c *= mix(1.0, vig, 0.75);
  c = mix(c, vec3(0.85, 0.05, 0.04), uHurt * smoothstep(0.15, 0.85, dot(q, q) * 3.2) * 0.85 + uHurt * 0.12);
  c += uFlash * vec3(1.0, 0.92, 0.8);
  c += (hash(gl_FragCoord.xy + uTime) - 0.5) / 160.0;
  oC = vec4(c, 1.0);
}`;
  const FS_FXAA = `#version 300 es
precision highp float; in vec2 vUv; uniform sampler2D uTex; uniform vec2 uInv; uniform float uOn; out vec4 oC;
float luma(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
void main(){
  vec3 rgbM = texture(uTex, vUv).rgb;
  if (uOn < 0.5) { oC = vec4(rgbM, 1.0); return; }
  vec3 rgbNW = texture(uTex, vUv + vec2(-1, -1) * uInv).rgb, rgbNE = texture(uTex, vUv + vec2(1, -1) * uInv).rgb, rgbSW = texture(uTex, vUv + vec2(-1, 1) * uInv).rgb, rgbSE = texture(uTex, vUv + vec2(1, 1) * uInv).rgb;
  float lNW = luma(rgbNW), lNE = luma(rgbNE), lSW = luma(rgbSW), lSE = luma(rgbSE), lM = luma(rgbM);
  float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE))), lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));
  vec2 dir = vec2(-((lNW + lNE) - (lSW + lSE)), ((lNW + lSW) - (lNE + lSE)));
  float dr = max((lNW + lNE + lSW + lSE) * 0.03125, 0.0078125); float rcp = 1.0 / (min(abs(dir.x), abs(dir.y)) + dr);
  dir = clamp(dir * rcp, -8.0, 8.0) * uInv;
  vec3 a = 0.5 * (texture(uTex, vUv + dir * (1.0 / 3.0 - 0.5)).rgb + texture(uTex, vUv + dir * (2.0 / 3.0 - 0.5)).rgb);
  vec3 b = a * 0.5 + 0.25 * (texture(uTex, vUv + dir * -0.5).rgb + texture(uTex, vUv + dir * 0.5).rgb);
  float lB = luma(b); oC = vec4((lB < lMin || lB > lMax) ? a : b, 1.0);
}`;

  function hash2(x, y, s) { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function vn(x, y, per, s) {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const x0 = ((xi % per) + per) % per, x1 = (x0 + 1) % per, y0 = ((yi % per) + per) % per, y1 = (y0 + 1) % per;
    const a = hash2(x0, y0, s), b = hash2(x1, y0, s), c = hash2(x0, y1, s), d = hash2(x1, y1, s);
    return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
  }
  function fbm(x, y, oct, per, s) { let a = 0.5, sum = 0, f = 1; for (let o = 0; o < oct; o++) { sum += a * vn(x * f, y * f, per * f, s + o); a *= 0.5; f *= 2; } return sum; }
  const TS = 256, NL = 8;
  function genTextures() {
    const out = [];
    for (let L = 0; L < NL; L++) {
      const d = new Uint8Array(TS * TS * 4);
      for (let py = 0; py < TS; py++) for (let px = 0; px < TS; px++) {
        const i = (py * TS + px) * 4, u = px / TS, v = py / TS; let r = 0.6, g = 0.6, b = 0.6, gl = 0.2;
        const gr = hash2(px, py, 91) - 0.5;
        if (L === 0) {
          const slab = hash2(px >> 7, py >> 7, 5) - 0.5, n = fbm(u * 4, v * 4, 4, 4, 11), st = fbm(u * 2, v * 2, 3, 2, 31);
          let k = 0.56 + (n - 0.5) * 0.4 + gr * 0.07 + slab * 0.1 - Math.max(0, st - 0.55) * 0.5;
          const ex = Math.min(px % 128, 127 - px % 128), ey = Math.min(py % 128, 127 - py % 128), e = Math.min(ex, ey);
          if (e < 2) k *= 0.45; else if (e < 4) k *= 0.8;
          if (hash2(px >> 2, py >> 2, 77) > 0.985) k *= 0.7; r = g = b = k; gl = 0.1 + (n > 0.62 ? 0.05 : 0);
        } else if (L === 1) {
          let k = 0.5 + gr * 0.04 + (vn(px * 0.03, py * 1.5, 8, 3) - 0.5) * 0.12;
          const lx = px % 128, ly = py % 128, e = Math.min(lx, 127 - lx, ly, 127 - ly);
          if (e < 2) k *= 0.4; else if (e < 5) k *= 1.25; else if (e < 7) k *= 0.85;
          for (const [cx, cy] of [[14, 14], [113, 14], [14, 113], [113, 113]]) { const dd = Math.hypot(lx - cx, ly - cy); if (dd < 4.5) k = dd < 2.8 ? k * 1.5 : k * 0.4; }
          if (lx > 40 && lx < 88 && ly > 48 && ly < 80 && ((ly - 48) % 8) < 4) k *= 0.35;
          r = k * 0.95; g = k; b = k * 1.06; gl = 0.55;
        } else if (L === 2) {
          const e = Math.min(px, 255 - px, py, 255 - py); let k = 0.62 + (vn(px * 0.02, py * 0.25, 8, 21) - 0.5) * 0.25 + gr * 0.04;
          if (e < 5) k *= 0.5; else if (e < 22) { k *= 1.18; if (e > 18) k *= 0.7; }
          else { const d1 = Math.abs(px - py), d2 = Math.abs(px + py - 255); if (d1 < 11 || d2 < 11) { k *= 1.12; if (d1 > 8 && d2 > 8 || (d1 < 11 && d1 > 8) || (d2 < 11 && d2 > 8)) k *= 0.6; } }
          if (e > 5 && e < 22) for (const [cx, cy] of [[11, 11], [244, 11], [11, 244], [244, 244]]) if (Math.hypot(px - cx, py - cy) < 4) k *= 1.5;
          r = k * 1.02; g = k * 0.98; b = k * 0.92; gl = 0.22;
        } else if (L === 3) { r = g = b = 1; gl = 0.35; }
        else if (L === 4) {
          const ox = (Math.floor(py / 32) % 2) * 16, u2 = ((px + ox) % 32) / 32, v2 = (py % 32) / 32; const dm = Math.abs(u2 - 0.5) + Math.abs(v2 - 0.5);
          let k = dm < 0.34 ? 0.62 - dm * 0.5 : 0.28; k += gr * 0.04 + (fbm(u * 3, v * 3, 3, 3, 17) - 0.5) * 0.08; r = k * 0.95; g = k; b = k * 1.08; gl = 0.7;
        } else if (L === 5) {
          const lx = px % 64, ly = py % 64, e = Math.min(lx, 63 - lx, ly, 63 - ly); let k = 0.66 + (hash2(px >> 6, py >> 6, 3) - 0.5) * 0.1 + gr * 0.03 + (fbm(u * 6, v * 6, 3, 6, 9) - 0.5) * 0.1;
          if (e < 2) k *= 0.35; else if (e < 4) k *= 1.1; r = k; g = k * 1.01; b = k * 1.04; gl = 0.5;
        } else if (L === 6) {
          const s = ((px + py) >> 5) & 1; const wear = fbm(u * 5, v * 5, 4, 5, 41); let k = 1; if (wear > 0.62) k = 0.55 + (wear - 0.62);
          if (s) { r = 0.95 * k; g = 0.72 * k; b = 0.04 * k; } else { r = g = b = 0.05 * k; } gl = 0.28;
        } else { const k = 0.9 + gr * 0.04; r = g = b = k; gl = 0.2; }
        d[i] = Math.min(255, Math.max(0, r * 255)); d[i + 1] = Math.min(255, Math.max(0, g * 255)); d[i + 2] = Math.min(255, Math.max(0, b * 255)); d[i + 3] = Math.min(255, Math.max(0, gl * 255));
      }
      out.push(d);
    }
    return out;
  }

  function lookAt(o, ex, ey, ez, tx, ty, tz) {
    let fx = tx - ex, fy = ty - ey, fz = tz - ez, l = Math.hypot(fx, fy, fz); fx /= l; fy /= l; fz /= l;
    let rx = fy * 0 - fz * 1, ry = fz * 0 - fx * 0, rz = fx * 1 - fy * 0;
    l = Math.hypot(rx, ry, rz) || 1; rx /= l; ry /= l; rz /= l;
    const ux = ry * fz - rz * fy, uy = rz * fx - rx * fz, uz = rx * fy - ry * fx;
    o[0] = rx; o[4] = ry; o[8] = rz; o[12] = -(rx * ex + ry * ey + rz * ez);
    o[1] = ux; o[5] = uy; o[9] = uz; o[13] = -(ux * ex + uy * ey + uz * ez);
    o[2] = -fx; o[6] = -fy; o[10] = -fz; o[14] = fx * ex + fy * ey + fz * ez; o[3] = o[7] = o[11] = 0; o[15] = 1; return o;
  }

  class Gfx {
    constructor(canvas) {
      this.canvas = canvas;
      const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false, depth: false, preserveDrawingBuffer: false });
      if (!gl) throw new Error('WebGL2');
      this.hdr = !!gl.getExtension('EXT_color_buffer_float');
      this.aniso = gl.getExtension('EXT_texture_filter_anisotropic');
      this.maxSamples = gl.getParameter(gl.MAX_SAMPLES) || 0;
      this.cfmt = this.hdr ? { internal: gl.RGBA16F, fmt: gl.RGBA, type: gl.HALF_FLOAT } : { internal: gl.RGBA8, fmt: gl.RGBA, type: gl.UNSIGNED_BYTE };
      this.progs = {}; this._u = new Map();
      this._mkPrograms(); this._mkTextures(); this._mkMeshes(); this._mkSets();
      this.V = new Float32Array(16); this.P = new Float32Array(16); this.VP = new Float32Array(16); this.VMP = new Float32Array(16); this.VMVP = new Float32Array(16); this.SV = new Float32Array(16); this.SP = new Float32Array(16); this.SVP = new Float32Array(16);
      this.pl = new Float32Array(16); this.pc = new Float32Array(12); this.nl = 0;
      this.q = { scale: 1, shadow: 2048, taps: 9, bloom: 1, msaa: 4, fxaa: 1 }; this.world = null; this.time = 0; this.W = 1; this.H = 1; this.rw = 1; this.rh = 1;
      this.fx = { hurt: 0, flash: 0, low: 0, ca: 0, exp: 1, bloomK: 0.5 }; this.camBasis = { f: [0, 0, -1], r: [1, 0, 0], u: [0, 1, 0] };
    }
    _sh(type, src, name) { const gl = this.gl, s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(name, gl.getShaderInfoLog(s)); throw new Error('shader ' + name + ': ' + gl.getShaderInfoLog(s)); } return s; }
    _prog(name, vs, fs) { const gl = this.gl, p = gl.createProgram(); gl.attachShader(p, this._sh(gl.VERTEX_SHADER, vs, name + '.vs')); gl.attachShader(p, this._sh(gl.FRAGMENT_SHADER, fs, name + '.fs')); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link ' + name + ': ' + gl.getProgramInfoLog(p)); this.progs[name] = p; return p; }
    _mkPrograms() {
      this._prog('world', VS_WORLD, FS_LIT); this._prog('inst', VS_INST, FS_LIT);
      this._prog('shW', VS_WORLD, FS_DEPTH); this._prog('shI', VS_INST, FS_DEPTH);
      this._prog('sky', VS_TRI, FS_SKY); this._prog('part', VS_PART, FS_PART); this._prog('trace', VS_TRACE, FS_TRACE); this._prog('decal', VS_DECAL, FS_DECAL);
      this._prog('pre', VS_TRI, FS_PRE); this._prog('down', VS_TRI, FS_DOWN); this._prog('up', VS_TRI, FS_UP); this._prog('comp', VS_TRI, FS_COMP); this._prog('fxaa', VS_TRI, FS_FXAA);
    }
    U(p, n) { let m = this._u.get(p); if (!m) { m = {}; this._u.set(p, m); } if (!(n in m)) m[n] = this.gl.getUniformLocation(p, n); return m[n]; }
    u1(p, n, v) { this.gl.uniform1f(this.U(p, n), v); }
    u2(p, n, a, b) { this.gl.uniform2f(this.U(p, n), a, b); }
    u3(p, n, v) { this.gl.uniform3f(this.U(p, n), v[0], v[1], v[2]); }
    um(p, n, m) { this.gl.uniformMatrix4fv(this.U(p, n), false, m); }
    ui(p, n, v) { this.gl.uniform1i(this.U(p, n), v); }
    _mkTextures() {
      const gl = this.gl, layers = genTextures(); const t = this.texArr = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 9, gl.RGBA8, TS, TS, NL);
      layers.forEach((d, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, TS, TS, 1, gl.RGBA, gl.UNSIGNED_BYTE, d));
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.REPEAT);
      if (this.aniso) gl.texParameterf(gl.TEXTURE_2D_ARRAY, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(this.aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      this.aoTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.aoTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array([255]));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      this.shadowTex = null;
      this.dummyShadow = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.dummyShadow); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 1, 1);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    }
    _mkMeshes() {
      const gl = this.gl;
      const faces = [[[1, 0, 0], [[.5, -.5, .5], [.5, -.5, -.5], [.5, .5, -.5], [.5, .5, .5]]], [[-1, 0, 0], [[-.5, -.5, -.5], [-.5, -.5, .5], [-.5, .5, .5], [-.5, .5, -.5]]],
        [[0, 1, 0], [[-.5, .5, .5], [.5, .5, .5], [.5, .5, -.5], [-.5, .5, -.5]]], [[0, -1, 0], [[-.5, -.5, -.5], [.5, -.5, -.5], [.5, -.5, .5], [-.5, -.5, .5]]],
        [[0, 0, 1], [[-.5, -.5, .5], [.5, -.5, .5], [.5, .5, .5], [-.5, .5, .5]]], [[0, 0, -1], [[.5, -.5, -.5], [-.5, -.5, -.5], [-.5, .5, -.5], [.5, .5, -.5]]]];
      const cv = [], ci = []; const uvs = [[0, 0], [1, 0], [1, 1], [0, 1]];
      faces.forEach((f, k) => { f[1].forEach((p, j) => cv.push(p[0], p[1], p[2], f[0][0], f[0][1], f[0][2], uvs[j][0], uvs[j][1])); ci.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3); });
      this.cubeMesh = { v: new Float32Array(cv), i: new Uint16Array(ci), n: ci.length };
      const sv = [], si = [], LA = 10, LO = 16;
      for (let a = 0; a <= LA; a++) { const th = a / LA * Math.PI; for (let b = 0; b <= LO; b++) { const ph = b / LO * Math.PI * 2, x = Math.sin(th) * Math.cos(ph), y = Math.cos(th), z = Math.sin(th) * Math.sin(ph); sv.push(x * .5, y * .5, z * .5, x, y, z, b / LO, a / LA); } }
      for (let a = 0; a < LA; a++) for (let b = 0; b < LO; b++) { const p = a * (LO + 1) + b, q = p + LO + 1; si.push(p, q, p + 1, p + 1, q, q + 1); }
      this.sphMesh = { v: new Float32Array(sv), i: new Uint16Array(si), n: si.length };
      for (const m of [this.cubeMesh, this.sphMesh]) { m.vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.STATIC_DRAW); m.ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.i, gl.STATIC_DRAW); }
      this.quadVB = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.quadVB); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      this.emptyVAO = gl.createVertexArray();
    }
    _mkSets() {
      const gl = this.gl;
      const inst = (mesh, max) => {
        const s = { data: new Float32Array(max * 20), n: 0, max: max, buf: gl.createBuffer(), mesh: mesh };
        gl.bindBuffer(gl.ARRAY_BUFFER, s.buf); gl.bufferData(gl.ARRAY_BUFFER, s.data.byteLength, gl.DYNAMIC_DRAW);
        s.vao = gl.createVertexArray(); gl.bindVertexArray(s.vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 32, 12); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 32, 24);
        gl.bindBuffer(gl.ARRAY_BUFFER, s.buf); for (let k = 0; k < 5; k++) { gl.enableVertexAttribArray(5 + k); gl.vertexAttribPointer(5 + k, 4, gl.FLOAT, false, 80, k * 16); gl.vertexAttribDivisor(5 + k, 1); }
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.ib); gl.bindVertexArray(null); return s;
      };
      this.cubes = inst(this.cubeMesh, MAXC); this.spheres = inst(this.sphMesh, MAXS); this.vmCubes = inst(this.cubeMesh, MAXVM); this.vmSph = inst(this.sphMesh, 24);
      const quadSet = (max, floats) => {
        const s = { data: new Float32Array(max * floats), n: 0, max: max, floats: floats, buf: gl.createBuffer(), vao: gl.createVertexArray() };
        gl.bindBuffer(gl.ARRAY_BUFFER, s.buf); gl.bufferData(gl.ARRAY_BUFFER, s.data.byteLength, gl.DYNAMIC_DRAW);
        gl.bindVertexArray(s.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.quadVB); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, s.buf); const k = floats / 4; for (let i = 0; i < k; i++) { gl.enableVertexAttribArray(1 + i); gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, floats * 4, i * 16); gl.vertexAttribDivisor(1 + i, 1); }
        gl.bindVertexArray(null); return s;
      };
      this.pAdd = quadSet(MAXP, 16); this.pAlpha = quadSet(MAXP, 16); this.pVm = quadSet(64, 16); this.tracers = quadSet(MAXT, 12); this.decals = quadSet(MAXD, 12); this.decals.dirty = true; this.decals.head = 0; this.decals.count = 0;
      this._tmpM = new Float32Array(16);
    }
    begin() { this.cubes.n = 0; this.spheres.n = 0; this.vmCubes.n = 0; this.vmSph.n = 0; this.pAdd.n = 0; this.pAlpha.n = 0; this.pVm.n = 0; this.tracers.n = 0; this.nl = 0; }
    cube(m, r, g, b, e) { const s = this.cubes; if (s.n >= s.max) return; const o = s.n++ * 20, d = s.data; for (let i = 0; i < 16; i++) d[o + i] = m[i]; d[o + 16] = r; d[o + 17] = g; d[o + 18] = b; d[o + 19] = e; }
    sphere(m, r, g, b, e) { const s = this.spheres; if (s.n >= s.max) return; const o = s.n++ * 20, d = s.data; for (let i = 0; i < 16; i++) d[o + i] = m[i]; d[o + 16] = r; d[o + 17] = g; d[o + 18] = b; d[o + 19] = e; }
    vmCube(m, r, g, b, e) { const s = this.vmCubes; if (s.n >= s.max) return; const o = s.n++ * 20, d = s.data; for (let i = 0; i < 16; i++) d[o + i] = m[i]; d[o + 16] = r; d[o + 17] = g; d[o + 18] = b; d[o + 19] = e; }
    vmSphere(m, r, g, b, e) { const s = this.vmSph; if (s.n >= s.max) return; const o = s.n++ * 20, d = s.data; for (let i = 0; i < 16; i++) d[o + i] = m[i]; d[o + 16] = r; d[o + 17] = g; d[o + 18] = b; d[o + 19] = e; }
    part(list, x, y, z, size, r, g, b, a, vx, vy, vz, stretch, shape, rot) {
      const s = list === 0 ? this.pAdd : list === 1 ? this.pAlpha : this.pVm; if (s.n >= s.max) return; const o = s.n++ * 16, d = s.data;
      d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = size; d[o + 4] = r; d[o + 5] = g; d[o + 6] = b; d[o + 7] = a; d[o + 8] = vx || 0; d[o + 9] = vy || 0; d[o + 10] = vz || 0; d[o + 11] = stretch || 0; d[o + 12] = shape || 0; d[o + 13] = rot || 0; d[o + 14] = 0; d[o + 15] = 0;
    }
    tracer(ax, ay, az, w, bx, by, bz, r, g, b, a) { const s = this.tracers; if (s.n >= s.max) return; const o = s.n++ * 12, d = s.data; d[o] = ax; d[o + 1] = ay; d[o + 2] = az; d[o + 3] = w; d[o + 4] = bx; d[o + 5] = by; d[o + 6] = bz; d[o + 7] = 1; d[o + 8] = r; d[o + 9] = g; d[o + 10] = b; d[o + 11] = a; }
    decal(x, y, z, nx, ny, nz, size, rot, a) { const s = this.decals, o = s.head * 12, d = s.data; d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = size; d[o + 4] = nx; d[o + 5] = ny; d[o + 6] = nz; d[o + 7] = rot; d[o + 8] = 1; d[o + 9] = Math.random(); d[o + 10] = 0; d[o + 11] = a; s.head = (s.head + 1) % s.max; if (s.count < s.max) s.count++; s.dirty = true; }
    clearDecals() { this.decals.head = 0; this.decals.count = 0; this.decals.dirty = true; }
    light(x, y, z, rad, r, g, b) { if (this.nl >= 4) return; const i = this.nl++; this.pl[i * 4] = x; this.pl[i * 4 + 1] = y; this.pl[i * 4 + 2] = z; this.pl[i * 4 + 3] = rad; this.pc[i * 3] = r; this.pc[i * 3 + 1] = g; this.pc[i * 3 + 2] = b; }

    setWorld(world) {
      const gl = this.gl; this.world = world; const th = world.theme;
      if (this.wvao) { gl.deleteVertexArray(this.wvao); gl.deleteBuffer(this.wvb); gl.deleteBuffer(this.wib); }
      const TSZ = [4, 2, 1, 1, 2, 3, 1, 1], v = [], idx = []; let vc = 0, rng_ = null;
      for (const b of world.boxes) {
        const sx = b.x1 - b.x0, sy = b.y1 - b.y0, sz = b.z1 - b.z0; if (sx <= 0 || sy <= 0 || sz <= 0) continue;
        const ts = TSZ[b.l] || 2, X = [b.x0, b.x1], Y = [b.y0, b.y1], Z = [b.z0, b.z1]; const _i0 = idx.length;
        const mk = (nx, ny, nz, pts) => {
          const n = [nx, ny, nz]; const e1 = [pts[1][0] - pts[0][0], pts[1][1] - pts[0][1], pts[1][2] - pts[0][2]], e2 = [pts[2][0] - pts[0][0], pts[2][1] - pts[0][1], pts[2][2] - pts[0][2]];
          const cx = e1[1] * e2[2] - e1[2] * e2[1], cy = e1[2] * e2[0] - e1[0] * e2[2], cz = e1[0] * e2[1] - e1[1] * e2[0]; const flip = (cx * nx + cy * ny + cz * nz) < 0;
          for (const p of pts) {
            let u, w; if (nx) { u = p[2]; w = p[1]; } else if (nz) { u = p[0]; w = p[1]; } else { u = p[0]; w = p[2]; }
            if (b.face) { const lo = nx ? [b.z0, b.y0] : nz ? [b.x0, b.y0] : [b.x0, b.z0], sz2 = nx ? [sz, sy] : nz ? [sx, sy] : [sx, sz]; u = (u - lo[0]) / sz2[0]; w = (w - lo[1]) / sz2[1]; } else { u /= ts; w /= ts; }
            v.push(p[0], p[1], p[2], n[0], n[1], n[2], u, w, b.c[0], b.c[1], b.c[2], b.e, b.l);
          }
          if (flip) idx.push(vc, vc + 2, vc + 1, vc, vc + 3, vc + 2); else idx.push(vc, vc + 1, vc + 2, vc, vc + 2, vc + 3); vc += 4;
        };
        mk(1, 0, 0, [[X[1], Y[0], Z[0]], [X[1], Y[0], Z[1]], [X[1], Y[1], Z[1]], [X[1], Y[1], Z[0]]]);
        mk(-1, 0, 0, [[X[0], Y[0], Z[1]], [X[0], Y[0], Z[0]], [X[0], Y[1], Z[0]], [X[0], Y[1], Z[1]]]);
        mk(0, 1, 0, [[X[0], Y[1], Z[0]], [X[1], Y[1], Z[0]], [X[1], Y[1], Z[1]], [X[0], Y[1], Z[1]]]);
        if (b.y0 > 0.01) mk(0, -1, 0, [[X[0], Y[0], Z[1]], [X[1], Y[0], Z[1]], [X[1], Y[0], Z[0]], [X[0], Y[0], Z[0]]]);
        mk(0, 0, 1, [[X[0], Y[0], Z[1]], [X[1], Y[0], Z[1]], [X[1], Y[1], Z[1]], [X[0], Y[1], Z[1]]]);
        mk(0, 0, -1, [[X[1], Y[0], Z[0]], [X[0], Y[0], Z[0]], [X[0], Y[1], Z[0]], [X[1], Y[1], Z[0]]]);
        (rng_ = rng_ || []).push({ s: _i0, e: idx.length, b });
      }
      { const CS = 10, cells = new Map();
        for (const r of (rng_ || [])) { const b = r.b, k = Math.floor((b.x0 + b.x1) / 2 / CS) + ',' + Math.floor((b.z0 + b.z1) / 2 / CS); let c = cells.get(k); if (!c) { c = { r: [], mn: [1e9, 1e9, 1e9], mx: [-1e9, -1e9, -1e9] }; cells.set(k, c); } c.r.push(r); c.mn[0] = Math.min(c.mn[0], b.x0); c.mn[1] = Math.min(c.mn[1], b.y0); c.mn[2] = Math.min(c.mn[2], b.z0); c.mx[0] = Math.max(c.mx[0], b.x1); c.mx[1] = Math.max(c.mx[1], b.y1); c.mx[2] = Math.max(c.mx[2], b.z1); }
        const sorted = [], list = []; let off = 0;
        for (const c of cells.values()) { const st = off; for (const r of c.r) { for (let i = r.s; i < r.e; i++) sorted.push(idx[i]); off += r.e - r.s; } list.push({ s: st, n: off - st, mn: c.mn, mx: c.mx }); }
        if (sorted.length === idx.length) { for (let i = 0; i < idx.length; i++) idx[i] = sorted[i]; this.wcells = list; } else this.wcells = null; }
      this.wn = idx.length; this.wvao = gl.createVertexArray(); gl.bindVertexArray(this.wvao);
      this.wvb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.wvb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
      const st = 52; gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, st, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, st, 12); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, st, 24);
      gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, st, 32); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 1, gl.FLOAT, false, st, 48);
      this.wib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.wib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(idx), gl.STATIC_DRAW); gl.bindVertexArray(null);
      const A = world.A, R = A + 4, sz = 288, ao = new Uint8Array(sz * sz), sol = world.boxes.filter(b => b.solid && b.y1 > 0.3 && b.y0 < 0.3 && b.y0 > -0.5);
      for (let j = 0; j < sz; j++) for (let i = 0; i < sz; i++) {
        const x = -R + (i + 0.5) / sz * 2 * R, z = -R + (j + 0.5) / sz * 2 * R; let md = 9;
        for (const b of sol) { const dx = Math.max(b.x0 - x, 0, x - b.x1), dz = Math.max(b.z0 - z, 0, z - b.z1), dd = dx * dx + dz * dz; if (dd < md * md) md = Math.sqrt(dd); if (md === 0) break; }
        ao[j * sz + i] = Math.round(255 * (1 - 0.62 * Math.exp(-md / 0.85)));
      }
      gl.bindTexture(gl.TEXTURE_2D, this.aoTex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, sz, sz, 0, gl.RED, gl.UNSIGNED_BYTE, ao);
      const sd = th.sunDir, sl = Math.hypot(sd[0], sd[1], sd[2]); this.sun = [sd[0] / sl, sd[1] / sl, sd[2] / sl];
      lookAt(this.SV, this.sun[0] * 70, this.sun[1] * 70, this.sun[2] * 70, 0, 0, 0); M.ortho(this.SP, -44, 44, -44, 44, 10, 150); M.mul(this.SVP, this.SP, this.SV);
      this.sil = [th.fogCol[0] * 0.38, th.fogCol[1] * 0.38, th.fogCol[2] * 0.38]; if (th.stars > 0.5) this.sil = [0.02, 0.02, 0.05];
      this.fx.exp = th.exposure; this.fx.bloomK = th.bloom;
    }

    setQuality(q) { Object.assign(this.q, q); this._targets(); }
    resize(w, h) { this.W = w; this.H = h; this.canvas.width = w; this.canvas.height = h; this._targets(); }
    _tex(w, h, f, filt) {
      const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, f.internal, w, h, 0, f.fmt, f.type, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filt || gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt || gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t;
    }
    _fbo(tex) { const gl = this.gl, f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); return f; }
    _free() {
      const gl = this.gl, T = this.t; if (!T) return;
      for (const k of ['sceneTex', 'ldrTex']) if (T[k]) gl.deleteTexture(T[k]);
      for (const k of ['fboScene', 'fboMS', 'fboLdr']) if (T[k]) gl.deleteFramebuffer(T[k]);
      for (const k of ['rbDepth', 'rbColMS', 'rbDepMS']) if (T[k]) gl.deleteRenderbuffer(T[k]);
      (T.bl || []).forEach(b => { gl.deleteTexture(b.tex); gl.deleteFramebuffer(b.fbo); });
    }
    _targets() {
      const gl = this.gl; gl.activeTexture(gl.TEXTURE0); this._free(); const q = this.q, T = this.t = { bl: [] };
      this.rw = Math.max(2, Math.round(this.W * q.scale)); this.rh = Math.max(2, Math.round(this.H * q.scale));
      T.sceneTex = this._tex(this.rw, this.rh, this.cfmt); T.fboScene = this._fbo(T.sceneTex);
      T.rbDepth = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, T.rbDepth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, this.rw, this.rh); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, T.rbDepth);
      T.ms = Math.min(q.msaa || 0, this.maxSamples);
      if (T.ms > 1) {
        T.fboMS = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, T.fboMS);
        T.rbColMS = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, T.rbColMS); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, T.ms, this.cfmt.internal, this.rw, this.rh); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, T.rbColMS);
        T.rbDepMS = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, T.rbDepMS); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, T.ms, gl.DEPTH_COMPONENT24, this.rw, this.rh); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, T.rbDepMS);
        if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { T.ms = 0; gl.deleteFramebuffer(T.fboMS); T.fboMS = null; }
      }
      T.ldrTex = this._tex(this.rw, this.rh, { internal: gl.RGBA8, fmt: gl.RGBA, type: gl.UNSIGNED_BYTE }); T.fboLdr = this._fbo(T.ldrTex);
      if (q.bloom) { let w = this.rw >> 1, h = this.rh >> 1; for (let i = 0; i < 4; i++) { w = Math.max(2, w); h = Math.max(2, h); const tex = this._tex(w, h, this.cfmt); T.bl.push({ tex: tex, fbo: this._fbo(tex), w: w, h: h }); w >>= 1; h >>= 1; } }
      const S = q.shadow | 0;
      if (S && this.shadowSize !== S) {
        if (this.shadowTex) { gl.deleteTexture(this.shadowTex); gl.deleteFramebuffer(this.shadowFbo); }
        const t = this.shadowTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, S, S);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
        this.shadowFbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowFbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); this.shadowSize = S;
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    _upload(s) { const gl = this.gl; if (!s.n) return; gl.bindBuffer(gl.ARRAY_BUFFER, s.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.data, 0, s.n * (s.floats || 20)); }
    _drawWorld(vp) {
      const gl = this.gl, S = (window.VK && VK.settings) || {}, cells = this.wcells, Nt = window.VK && VK.Net;
      const solo = !(Nt && ((Nt.conns && Nt.conns.size) || Nt.role === 'client'));
      if (!S.cull || !cells || !solo) { this.cullStat = null; gl.drawElements(gl.TRIANGLES, this.wn, gl.UNSIGNED_INT, 0); return; }
      const m = vp, pl = this._pl || (this._pl = new Float32Array(24));
      const row = (i) => [m[i], m[4 + i], m[8 + i], m[12 + i]];
      const r0 = row(0), r1 = row(1), r2 = row(2), r3 = row(3), P = [];
      for (const [a, s] of [[r0, 1], [r0, -1], [r1, 1], [r1, -1], [r2, 1], [r2, -1]]) P.push([r3[0] + s * a[0], r3[1] + s * a[1], r3[2] + s * a[2], r3[3] + s * a[3]]);
      let runS = -1, runN = 0, drawn = 0;
      const flush = () => { if (runN) { gl.drawElements(gl.TRIANGLES, runN, gl.UNSIGNED_INT, runS * 4); drawn += runN; runN = 0; } };
      for (const c of cells) {
        let vis = true;
        for (let i = 0; i < 6; i++) { const p = P[i]; if (p[0] * (p[0] > 0 ? c.mx[0] : c.mn[0]) + p[1] * (p[1] > 0 ? c.mx[1] : c.mn[1]) + p[2] * (p[2] > 0 ? c.mx[2] : c.mn[2]) + p[3] < 0) { vis = false; break; } }
        if (vis) { if (runN && runS + runN === c.s) runN += c.n; else { flush(); runS = c.s; runN = c.n; } } else flush();
      }
      flush(); this.cullStat = drawn / this.wn;
    }
    _drawInst(s) { if (!s.n) return; this.gl.bindVertexArray(s.vao); this.gl.drawElementsInstanced(this.gl.TRIANGLES, s.mesh.n, this.gl.UNSIGNED_SHORT, 0, s.n); }
    _lightU(p, vp, bevel) {
      const gl = this.gl, th = this.world.theme, hiS = this.q.shadow > 0;
      this.um(p, 'uVP', vp); this.um(p, 'uSVP', this.SVP); this.u3(p, 'uCam', this.cam); this.u3(p, 'uSunDir', this.sun); this.u3(p, 'uSunCol', th.sunCol); this.u3(p, 'uSkyAmb', th.skyAmb); this.u3(p, 'uGndAmb', th.gndAmb);
      this.u3(p, 'uFogCol', th.fogCol); this.u3(p, 'uSkyTop', th.skyTop); this.u3(p, 'uSkyHor', th.skyHor); this.u3(p, 'uSkyGnd', th.skyGnd); this.u1(p, 'uFogD', th.fogD);
      this.u1(p, 'uShadowOn', hiS ? 1 : 0); this.u1(p, 'uShadowTexel', 1 / (this.shadowSize || 1024)); this.u1(p, 'uShadowHi', this.q.taps >= 9 ? 1 : 0); this.u1(p, 'uWorldA', this.world.A); this.u1(p, 'uBevel', bevel);
      gl.uniform4fv(this.U(p, 'uPL'), this.pl); gl.uniform3fv(this.U(p, 'uPC'), this.pc);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.texArr); this.ui(p, 'uTex', 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, (this.q.shadow && this.shadowTex) || this.dummyShadow); this.ui(p, 'uShadow', 1);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.aoTex); this.ui(p, 'uAO', 2);
    }
    render(cam, time) {
      const gl = this.gl, q = this.q, T = this.t, W = this.world; if (!W || !T) return; this.time = time; this.cam = [cam.x, cam.y, cam.z];
      const asp = this.W / this.H;
      M.view(this.V, cam.x, cam.y, cam.z, cam.yaw, cam.pitch, cam.roll || 0); M.persp(this.P, cam.fov, asp, 0.08, 170); M.mul(this.VP, this.P, this.V);
      M.persp(this.VMP, (cam.vmFov || 62) * Math.PI / 180, asp, 0.02, 12); M.mul(this.VMVP, this.VMP, this.V);
      this.right = [this.V[0], this.V[4], this.V[8]]; this.up = [this.V[1], this.V[5], this.V[9]]; this.fwd = [-this.V[2], -this.V[6], -this.V[10]];
      for (const s of [this.cubes, this.spheres, this.vmCubes, this.vmSph, this.pAdd, this.pAlpha, this.pVm, this.tracers]) this._upload(s);
      if (this.decals.dirty) { this._upload({ buf: this.decals.buf, data: this.decals.data, n: this.decals.max, floats: 12 }); this.decals.dirty = false; }
      gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.frontFace(gl.CCW);
      if (q.shadow && this.shadowTex) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowFbo); gl.viewport(0, 0, this.shadowSize, this.shadowSize); gl.colorMask(false, false, false, false);
        gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 3.0);
        let p = this.progs.shW; gl.useProgram(p); this.um(p, 'uVP', this.SVP); gl.bindVertexArray(this.wvao); this._drawWorld(this.SVP);
        p = this.progs.shI; gl.useProgram(p); this.um(p, 'uVP', this.SVP); this._drawInst(this.cubes); this._drawInst(this.spheres);
        gl.disable(gl.POLYGON_OFFSET_FILL); gl.colorMask(true, true, true, true);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms > 1 && T.fboMS ? T.fboMS : T.fboScene); gl.viewport(0, 0, this.rw, this.rh);
      gl.depthMask(true); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const th = W.theme; let p = this.progs.sky; gl.useProgram(p); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.depthMask(false);
      this.u3(p, 'uCam', this.cam); this.u3(p, 'uF', this.fwd); this.u3(p, 'uR', this.right); this.u3(p, 'uU', this.up); const th2 = Math.tan(cam.fov / 2); this.u2(p, 'uTan', th2 * asp, th2);
      this.u3(p, 'uSunDir', this.sun); this.u3(p, 'uSunCol', th.sunCol); this.u3(p, 'uSkyTop', th.skyTop); this.u3(p, 'uSkyHor', th.skyHor); this.u3(p, 'uSkyGnd', th.skyGnd); this.u3(p, 'uSil', this.sil);
      this.u1(p, 'uTime', time); this.u1(p, 'uStars', th.stars); this.u1(p, 'uClouds', th.clouds); this.u1(p, 'uWin', th.stars > 0.5 ? 1 : 0); this.u3(p, 'uTrim', th.trimA);
      gl.bindVertexArray(this.emptyVAO); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.CULL_FACE);
      p = this.progs.world; gl.useProgram(p); this._lightU(p, this.VP, 0); gl.bindVertexArray(this.wvao); this._drawWorld(this.VP);
      p = this.progs.inst; gl.useProgram(p); this._lightU(p, this.VP, 1); this._drawInst(this.cubes); this.u1(p, 'uBevel', 0); this._drawInst(this.spheres);
      if (this.decals.count) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -2); gl.disable(gl.CULL_FACE);
        p = this.progs.decal; gl.useProgram(p); this.um(p, 'uVP', this.VP); gl.bindVertexArray(this.decals.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.decals.count); gl.disable(gl.POLYGON_OFFSET_FILL); }
      gl.enable(gl.BLEND); gl.depthMask(false); gl.disable(gl.CULL_FACE);
      p = this.progs.part; gl.useProgram(p); this.um(p, 'uVP', this.VP); this.u3(p, 'uRight', this.right); this.u3(p, 'uUp', this.up); this.u3(p, 'uCam', this.cam);
      if (this.pAlpha.n) { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); this.u1(p, 'uAdd', 0); gl.bindVertexArray(this.pAlpha.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.pAlpha.n); }
      gl.blendFunc(gl.ONE, gl.ONE); this.u1(p, 'uAdd', 1);
      if (this.pAdd.n) { gl.bindVertexArray(this.pAdd.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.pAdd.n); }
      if (this.tracers.n) { p = this.progs.trace; gl.useProgram(p); this.um(p, 'uVP', this.VP); this.u3(p, 'uCam', this.cam); gl.bindVertexArray(this.tracers.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.tracers.n); }
      gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.CULL_FACE);
      if (this.vmCubes.n || this.vmSph.n) {
        gl.clear(gl.DEPTH_BUFFER_BIT); p = this.progs.inst; gl.useProgram(p); this._lightU(p, this.VMVP, 1); this.u1(p, 'uShadowOn', 0); this._drawInst(this.vmCubes); this.u1(p, 'uBevel', 0); this._drawInst(this.vmSph);
        if (this.pVm.n) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.disable(gl.CULL_FACE); p = this.progs.part; gl.useProgram(p); this.um(p, 'uVP', this.VMVP); this.u3(p, 'uRight', this.right); this.u3(p, 'uUp', this.up); this.u3(p, 'uCam', this.cam); this.u1(p, 'uAdd', 1); gl.bindVertexArray(this.pVm.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.pVm.n); gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.CULL_FACE); }
      }
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.bindVertexArray(this.emptyVAO); gl.activeTexture(gl.TEXTURE0);
      if (T.ms > 1 && T.fboMS) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.fboMS); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.fboScene); gl.blitFramebuffer(0, 0, this.rw, this.rh, 0, 0, this.rw, this.rh, gl.COLOR_BUFFER_BIT, gl.NEAREST); }
      const bl = T.bl, hasB = q.bloom && bl.length === 4;
      if (hasB) {
        p = this.progs.pre; gl.useProgram(p); gl.bindFramebuffer(gl.FRAMEBUFFER, bl[0].fbo); gl.viewport(0, 0, bl[0].w, bl[0].h); gl.bindTexture(gl.TEXTURE_2D, T.sceneTex); this.ui(p, 'uTex', 0); this.u2(p, 'uInv', 1 / this.rw, 1 / this.rh); this.u1(p, 'uThr', 1.0); gl.drawArrays(gl.TRIANGLES, 0, 3);
        p = this.progs.down; gl.useProgram(p); this.ui(p, 'uTex', 0);
        for (let i = 1; i < 4; i++) { gl.bindFramebuffer(gl.FRAMEBUFFER, bl[i].fbo); gl.viewport(0, 0, bl[i].w, bl[i].h); gl.bindTexture(gl.TEXTURE_2D, bl[i - 1].tex); this.u2(p, 'uInv', 1 / bl[i - 1].w, 1 / bl[i - 1].h); gl.drawArrays(gl.TRIANGLES, 0, 3); }
        p = this.progs.up; gl.useProgram(p); this.ui(p, 'uTex', 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
        for (let i = 3; i > 0; i--) { gl.bindFramebuffer(gl.FRAMEBUFFER, bl[i - 1].fbo); gl.viewport(0, 0, bl[i - 1].w, bl[i - 1].h); gl.bindTexture(gl.TEXTURE_2D, bl[i].tex); this.u2(p, 'uInv', 1 / bl[i].w, 1 / bl[i].h); this.u1(p, 'uW', 1.0); gl.drawArrays(gl.TRIANGLES, 0, 3); }
        gl.disable(gl.BLEND);
      }
      p = this.progs.comp; gl.useProgram(p); gl.bindFramebuffer(gl.FRAMEBUFFER, T.fboLdr); gl.viewport(0, 0, this.rw, this.rh);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.sceneTex); this.ui(p, 'uScene', 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, hasB ? bl[0].tex : T.sceneTex); this.ui(p, 'uBloom', 1);
      const fx = this.fx; this.u1(p, 'uBloomK', fx.bloomK); this.u1(p, 'uExp', fx.exp); this.u1(p, 'uHurt', fx.hurt); this.u1(p, 'uFlash', fx.flash); this.u1(p, 'uLow', fx.low); this.u1(p, 'uCA', fx.ca); this.u1(p, 'uTime', time % 100); this.u1(p, 'uHasBloom', hasB ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      p = this.progs.fxaa; gl.useProgram(p); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.W, this.H); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.ldrTex); this.ui(p, 'uTex', 0);
      this.u2(p, 'uInv', 1 / this.rw, 1 / this.rh); this.u1(p, 'uOn', q.fxaa && !(T.ms > 1) ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.activeTexture(gl.TEXTURE0);
    }
  }
  VK.Gfx = Gfx;
})();
