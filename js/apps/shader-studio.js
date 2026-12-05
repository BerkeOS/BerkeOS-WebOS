(function () {
    'use strict';
    if (typeof window === 'undefined' || window.ShaderStudio) return;

    const KEY = 'berkeos_shader_wall';
    const PRESETS = {
        'Aurora': `void main(){
  vec2 uv = gl_FragCoord.xy / iResolution.xy;
  float t = iTime * 0.25;
  vec3 col = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float w = sin(uv.x * (3.0 + fi) + t * (1.0 + fi * 0.3) + sin(uv.y * 4.0 + t)) * 0.5 + 0.5;
    float band = smoothstep(0.55, 0.0, abs(uv.y - (0.35 + 0.12 * fi) - 0.12 * w));
    col += band * (0.5 + 0.5 * cos(vec3(0.0, 2.0, 4.0) + fi * 1.3 + t));
  }
  col += 0.06 * vec3(0.1, 0.2, 0.5);
  gl_FragColor = vec4(col * 0.8, 1.0);
}`,
        'Plazma': `void main(){
  vec2 p = (gl_FragCoord.xy / iResolution.xy - 0.5) * vec2(iResolution.x / iResolution.y, 1.0) * 6.0;
  p += (iMouse - 0.5) * 3.0;
  float t = iTime * 0.6;
  float v = sin(p.x + t) + sin(p.y * 1.3 + t * 1.2) + sin((p.x + p.y) * 0.7 + t * 0.7) + sin(length(p) * 1.5 - t);
  vec3 c = 0.5 + 0.5 * cos(vec3(0.0, 2.1, 4.2) + v * 1.2);
  gl_FragColor = vec4(c * 0.85, 1.0);
}`,
        'Tünel': `void main(){
  vec2 p = (gl_FragCoord.xy - 0.5 * iResolution.xy) / iResolution.y;
  p += (iMouse - 0.5) * 0.3;
  float a = atan(p.y, p.x), r = length(p);
  float t = iTime * 0.5;
  float f = sin(10.0 * a + 6.0 * log(r + 0.001) - 8.0 * t) * 0.5 + 0.5;
  float g = smoothstep(0.0, 0.8, r);
  vec3 c = mix(vec3(0.02, 0.03, 0.12), vec3(0.1, 0.6, 1.0), f * g);
  c += 0.4 * vec3(1.0, 0.3, 0.7) * pow(f, 6.0) * g;
  gl_FragColor = vec4(c, 1.0);
}`,
        'Yıldız Tozu': `float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main(){
  vec2 uv = gl_FragCoord.xy / iResolution.y;
  vec3 col = vec3(0.01, 0.01, 0.04) + 0.08 * vec3(0.2, 0.1, 0.5) * uv.y;
  for (int l = 0; l < 3; l++) {
    float s = 8.0 + float(l) * 10.0;
    vec2 g = uv * s + vec2(iTime * (0.05 + 0.03 * float(l)), 0.0) + (iMouse - 0.5) * float(l);
    vec2 id = floor(g), f = fract(g) - 0.5;
    float r = h(id);
    float d = length(f - (vec2(h(id + 1.0), h(id + 2.0)) - 0.5) * 0.6);
    float tw = 0.6 + 0.4 * sin(iTime * (1.0 + r * 3.0) + r * 20.0);
    col += step(0.82, r) * smoothstep(0.08, 0.0, d) * tw;
  }
  gl_FragColor = vec4(col, 1.0);
}`
    };

    const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.0,1.0);}';
    const HEAD = 'precision mediump float;uniform float iTime;uniform vec2 iResolution;uniform vec2 iMouse;\n';

    function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
    const T = (typeof window !== 'undefined' && window.WowT) || ((tr, en) => tr);
    const PRESET_LABELS = { 'Plazma': 'Plasma', 'Tünel': 'Tunnel', 'Yıldız Tozu': 'Stardust' };

    function Runner(canvas, scale) {
        const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
        const r = { gl, prog: null, raf: 0, t0: performance.now(), mouse: [0.5, 0.5], scale: scale || 1, err: '', running: false };
        if (!gl) { r.err = 'WebGL yok'; return r; }
        const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        r.compile = function (src) {
            const mk = (type, code) => { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : (r.err = gl.getShaderInfoLog(s) || 'derleme hatası', null); };
            const vs = mk(gl.VERTEX_SHADER, VS), fs = mk(gl.FRAGMENT_SHADER, HEAD + src);
            if (!vs || !fs) return false;
            const pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
            if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { r.err = gl.getProgramInfoLog(pr) || 'bağlama hatası'; return false; }
            if (r.prog) gl.deleteProgram(r.prog);
            r.prog = pr; r.err = ''; gl.useProgram(pr);
            const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
            r.u = { t: gl.getUniformLocation(pr, 'iTime'), res: gl.getUniformLocation(pr, 'iResolution'), m: gl.getUniformLocation(pr, 'iMouse') };
            return true;
        };
        r.frame = function () {
            if (!r.running) return;
            r.raf = requestAnimationFrame(r.frame);
            if (document.hidden || !r.prog || !canvas.isConnected) return;
            const w = Math.max(2, Math.floor(canvas.clientWidth * r.scale * (window.devicePixelRatio > 1 ? 1 : 1))), h = Math.max(2, Math.floor(canvas.clientHeight * r.scale));
            if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
            gl.viewport(0, 0, w, h);
            gl.uniform1f(r.u.t, (performance.now() - r.t0) / 1000);
            gl.uniform2f(r.u.res, w, h); gl.uniform2f(r.u.m, r.mouse[0], r.mouse[1]);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        };
        r.start = function () { if (!r.running) { r.running = true; r.raf = requestAnimationFrame(r.frame); } };
        r.stop = function () { r.running = false; cancelAnimationFrame(r.raf); };
        return r;
    }

    const wall = { el: null, run: null };
    function cfg() { try { return JSON.parse(localStorage.getItem(KEY) || 'null') || {}; } catch (e) { return {}; } }
    function saveCfg(c) { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) { } }

    function wallOff(persist) {
        if (wall.run) { wall.run.stop(); wall.run = null; }
        if (wall.el) { wall.el.remove(); wall.el = null; }
        if (persist) { const c = cfg(); c.on = false; saveCfg(c); }
    }
    function wallOn(code, scale) {
        const bg = document.getElementById('bg-container');
        if (!bg) return { ok: false, err: 'bg-container yok' };
        wallOff(false);
        const cv = document.createElement('canvas'); cv.id = 'shader-wallpaper';
        cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;';
        bg.insertBefore(cv, bg.firstChild);
        const r = Runner(cv, scale || 0.6);
        if (!r.compile(code)) { const err = r.err; cv.remove(); return { ok: false, err }; }
        wall.el = cv; wall.run = r;
        document.addEventListener('mousemove', wall._mm = e => { r.mouse = [e.clientX / innerWidth, 1 - e.clientY / innerHeight]; }, { passive: true });
        r.start();
        const c = cfg(); c.on = true; c.code = code; c.scale = scale || 0.6; saveCfg(c);
        return { ok: true };
    }

    function restore() {
        const c = cfg();
        if (c.on && c.code) { const x = wallOn(c.code, c.scale); if (!x.ok) console.warn('Shader duvar kâğıdı yüklenemedi:', x.err); }
    }

    function render(body) {
        const c = cfg();
        const start = c.code || PRESETS['Aurora'];
        body.innerHTML = `
<style>
.shs{display:flex;height:100%;background:#0f111a;color:#dfe;font-size:13px;overflow:hidden}
.shs-l{flex:1 1 52%;display:flex;flex-direction:column;min-width:0;min-height:0;border-right:1px solid rgba(255,255,255,.08)}
.shs-bar{display:flex;gap:8px;align-items:center;padding:8px;flex-wrap:wrap;border-bottom:1px solid rgba(255,255,255,.08)}
.shs select,.shs button{background:rgba(255,255,255,.08);color:inherit;border:1px solid rgba(255,255,255,.14);border-radius:8px;padding:5px 10px;cursor:pointer;font:inherit}
.shs button:hover{background:rgba(255,255,255,.16)}
.shs button.pri{background:var(--accent-color,#00D4FF);color:#00131a;font-weight:700;border-color:transparent}
.shs textarea{flex:1;background:#0a0c13;color:#bfe;border:0;outline:0;padding:12px;font:12.5px/1.5 ui-monospace,Consolas,monospace;resize:none;tab-size:2;white-space:pre}
.shs-err{min-height:20px;padding:4px 10px;font:11.5px ui-monospace,monospace;color:#ff8a8a;background:#1a0d10;white-space:pre-wrap;max-height:90px;overflow:auto}
.shs-err.ok{color:#7be3a2;background:#0d1a12}
.shs-r{flex:1 1 48%;display:flex;flex-direction:column;min-width:0;min-height:0;overflow:hidden}
.shs-r canvas{flex:1 1 0;height:0;width:100%;min-height:0;background:#000;display:block}
.shs-note{padding:8px 10px;font-size:11.5px;opacity:.6;line-height:1.5}
</style>
<div class="shs">
 <div class="shs-l">
  <div class="shs-bar">
   <select id="shs-pre">${Object.keys(PRESETS).map(k => `<option value="${esc(k)}">${esc(PRESET_LABELS[k] ? T(k, PRESET_LABELS[k]) : k)}</option>`).join('')}</select>
   <button id="shs-run" class="pri">▶ ${esc(T('Çalıştır', 'Run'))}</button>
   <button id="shs-wall">🖼️ ${esc(T('Duvar kâğıdı yap', 'Set as wallpaper'))}</button>
   <button id="shs-off">⏹ ${esc(T('Duvar kâğıdını kapat', 'Turn wallpaper off'))}</button>
   <select id="shs-sc" title="${esc(T('Çözünürlük ölçeği', 'Resolution scale'))}"><option value="0.35">35%</option><option value="0.6" selected>60%</option><option value="1">100%</option></select>
  </div>
  <textarea id="shs-code" spellcheck="false">${esc(start)}</textarea>
  <div id="shs-err" class="shs-err ok">✓</div>
 </div>
 <div class="shs-r"><canvas id="shs-cv"></canvas>
  <div class="shs-note">${esc(T('Uniform’lar: iTime (sn), iResolution (px), iMouse (0..1). main() içinde gl_FragColor yaz. Ctrl+Enter = çalıştır.', 'Uniforms: iTime (s), iResolution (px), iMouse (0..1). Write gl_FragColor in main(). Ctrl+Enter = run.'))}</div></div>
</div>`;
        const $ = id => body.querySelector('#' + id);
        const cv = $('shs-cv'), code = $('shs-code'), er = $('shs-err');
        $('shs-sc').value = String(c.scale || 0.6);
        const prev = Runner(cv, 1); render._prev = prev;
        cv.addEventListener('mousemove', e => { const b = cv.getBoundingClientRect(); prev.mouse = [(e.clientX - b.left) / b.width, 1 - (e.clientY - b.top) / b.height]; });
        const run = () => {
            if (!prev.gl) { er.className = 'shs-err'; er.textContent = 'WebGL desteklenmiyor'; return false; }
            const ok = prev.compile(code.value);
            er.className = 'shs-err' + (ok ? ' ok' : ''); er.textContent = ok ? '✓ ' + T('Derlendi', 'Compiled') : prev.err.replace(/\0/g, '');
            if (ok) prev.start();
            return ok;
        };
        $('shs-run').onclick = run;
        $('shs-pre').onchange = e => { code.value = PRESETS[e.target.value]; run(); };
        code.addEventListener('keydown', e => {
            if (e.key === 'Enter' && e.ctrlKey) { e.preventDefault(); run(); }
            else if (e.key === 'Tab') { e.preventDefault(); const s = code.selectionStart; code.setRangeText('  ', s, code.selectionEnd, 'end'); }
        });
        let deb = 0; code.addEventListener('input', () => { clearTimeout(deb); deb = setTimeout(run, 600); });
        $('shs-wall').onclick = () => {
            if (!run()) return;
            const x = wallOn(code.value, parseFloat($('shs-sc').value));
            if (typeof showNotification === 'function') showNotification('🖼️', x.ok ? T('Shader duvar kâğıdı etkin', 'Shader wallpaper enabled') : (T('Hata: ', 'Error: ') + x.err), x.ok ? '🖼️' : '⚠️', true);
        };
        $('shs-off').onclick = () => wallOff(true);
        run();
    }

    window.ShaderStudio = { PRESETS, wallOn, wallOff, restore, render };

    let tries = 0;
    (function reg() {
        if (typeof BerkeDW === 'undefined' || typeof LiteApps === 'undefined') { if (tries++ < 60) setTimeout(reg, 400); return; }
        if (!BerkeDW.apps.some(a => a.id === 'shaderstudio')) {
            BerkeDW.apps.push({ id: 'shaderstudio', name: T('Shader Stüdyosu', 'Shader Studio'), icon: '🌌', category: 'Medya', installed: true });
            LiteApps.register('shaderstudio', {
                setup: (win, body) => render(body),
                teardown: () => { if (render._prev) { render._prev.stop(); render._prev = null; } }
            });
        }
        try { if (window.AppIcons && AppIcons.files && !AppIcons.files.shaderstudio) {  } } catch (e) { }
    })();

    let pt = 0;
    (function hook() {
        if (typeof CommandPalette === 'undefined') { if (pt++ < 40) setTimeout(hook, 500); return; }
        if (CommandPalette._shs) return; CommandPalette._shs = true;
        const oc = CommandPalette.commands.bind(CommandPalette);
        CommandPalette.commands = function () {
            const c = oc();
            c.push({ id: 'cmd:shaderstudio', group: 'commands', icon: '🌌', title: T('Shader Stüdyosu', 'Shader Studio'), keys: 'shader glsl duvar kağıdı wallpaper canlı stüdyo',
                run: () => openApp('shaderstudio'), sub: T('Canlı GLSL duvar kâğıdı', 'Live GLSL wallpaper') });
            return c;
        };
    })();

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(restore, 1200));
    else setTimeout(restore, 1200);
})();
