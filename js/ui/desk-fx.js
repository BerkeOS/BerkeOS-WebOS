(function () {
    'use strict';

    const DEF = {
        sh: { on: false, color: '#000000', alpha: 80, blur: 3, x: 0, y: 1, layers: 1 },
        fl: { on: false, mode: 'cycle', speed: 40, strength: 50 },
        ad: { on: false, accent: true, taskbar: false, windows: false, amount: 50, interval: 30, follow: false }
    };
    const MODES = ['cycle', 'sway'];
    const T = (k, fb) => (typeof t === 'function' ? t(k, fb) : fb);
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const clamp = (v, a, b, d) => { v = Number(v); return isNaN(v) ? d : Math.min(b, Math.max(a, v)); };
    const $ = (id) => document.getElementById(id);
    const KEY = () => (typeof wpKey === 'function' ? wpKey('deskfx') : 'berkeos_deskfx');

    function load() {
        let raw = {}; try { raw = JSON.parse(localStorage.getItem(KEY()) || '{}') || {}; } catch (e) { raw = {}; }
        const r = (k) => Object.assign({}, DEF[k], (raw && typeof raw[k] === 'object' && raw[k]) || {});
        const sh = r('sh'), fl = r('fl'), ad = r('ad');
        sh.on = sh.on === true; sh.color = /^#[0-9a-fA-F]{6}$/.test(String(sh.color)) ? sh.color : DEF.sh.color;
        sh.alpha = clamp(sh.alpha, 0, 100, 80); sh.blur = clamp(sh.blur, 0, 16, 3); sh.x = clamp(sh.x, -8, 8, 0); sh.y = clamp(sh.y, -8, 8, 1); sh.layers = Math.round(clamp(sh.layers, 1, 4, 1));
        fl.on = fl.on === true; if (MODES.indexOf(fl.mode) < 0) fl.mode = 'cycle'; fl.speed = clamp(fl.speed, 5, 180, 40); fl.strength = clamp(fl.strength, 0, 100, 50);
        ad.on = ad.on === true; ad.accent = ad.accent !== false; ad.taskbar = ad.taskbar === true; ad.windows = ad.windows === true; ad.follow = ad.follow === true;
        ad.amount = clamp(ad.amount, 0, 100, 50); ad.interval = Math.round(clamp(ad.interval, 5, 300, 30));
        return { sh, fl, ad };
    }
    function save(c) { try { localStorage.setItem(KEY(), JSON.stringify(c)); } catch (e) {  } }

    function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
    function rgbHex(r, g, b) { return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
    function rgb2hsl(r, g, b) {
        r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0;
        if (mx !== mn) {
            const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
            h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60;
        }
        return [h, s, l];
    }
    function hsl2rgb(h, s, l) {
        h = ((h % 360) + 360) % 360; const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2; let r = 0, g = 0, b = 0;
        if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; } else if (h < 180) { g = c; b = x; } else if (h < 240) { g = x; b = c; } else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
        return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
    }

    function shadowCss(sh) {
        const [R, G, B] = hexRgb(sh.color);
        const one = sh.x + 'px ' + sh.y + 'px ' + sh.blur + 'px rgba(' + R + ',' + G + ',' + B + ',' + (sh.alpha / 100).toFixed(2) + ')';
        return Array(sh.layers).fill(one).join(', ');
    }
    function applyShadow() {
        const sh = load().sh, root = document.documentElement;
        if (!sh.on) { root.classList.remove('dfx-ls'); root.style.removeProperty('--dfx-label-shadow'); return; }
        root.style.setProperty('--dfx-label-shadow', shadowCss(sh));
        root.classList.add('dfx-ls');
    }

    let anim = null, flowState = 'off', visHooked = false;
    const reduced = () => document.documentElement.classList.contains('lite-reduce-motion') || !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    function stopFlow() { if (anim) { try { anim.cancel(); } catch (e) {  } anim = null; } flowState = 'off'; }
    function applyFlow() {
        stopFlow(); const fl = load().fl; if (!fl.on) return;
        const bg = $('bg-container'); if (!bg || typeof bg.animate !== 'function') { flowState = 'unsupported'; return; }
        if (reduced()) { flowState = 'motion'; return; }
        const sat = (1 + fl.strength / 100 * 0.8).toFixed(2), dur = fl.speed * 1000;
        if (fl.mode === 'sway') {
            const r = Math.round(20 + fl.strength / 100 * 160);
            anim = bg.animate([{ filter: 'hue-rotate(' + (-r) + 'deg) saturate(' + sat + ')' }, { filter: 'hue-rotate(' + r + 'deg) saturate(' + sat + ')' }], { duration: dur / 2, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
        } else {
            anim = bg.animate([{ filter: 'hue-rotate(0deg) saturate(' + sat + ')' }, { filter: 'hue-rotate(360deg) saturate(' + sat + ')' }], { duration: dur, iterations: Infinity, easing: 'linear' });
        }
        flowState = 'run';
        if (!visHooked) {
            visHooked = true;
            document.addEventListener('visibilitychange', () => { if (!anim) return; try { if (document.hidden) anim.pause(); else anim.play(); } catch (e) {  } });
        }
        if (document.hidden) { try { anim.pause(); } catch (e) {  } }
    }
    function currentAngle() {
        const bg = $('bg-container'); if (!bg || !anim) return 0;
        const m = /hue-rotate\((-?[\d.]+)deg\)/.exec(getComputedStyle(bg).filter || ''); return m ? parseFloat(m[1]) : 0;
    }

    const A = { base: null, pal: [], status: '', styleEl: null, mo: null, deb: null, sampleT: null, followT: null, lastHue: -1, token: 0 };
    const setStatus = (key, fb) => { A.status = T(key, fb); const e = $('dfx-ad-status'); if (e) e.textContent = A.status; };
    function themeIsDark() {
        try { const th = (typeof Themes !== 'undefined') && Themes[BerkeOS.store.theme]; const m = th && /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(th.window || ''); if (m) return (0.299 * m[1] + 0.587 * m[2] + 0.114 * m[3]) < 140; } catch (e) {  }
        return true;
    }
    function loadImg(url) {
        return new Promise((res, rej) => {
            const im = new Image(); if (/^https?:/i.test(url)) im.crossOrigin = 'anonymous';
            const to = setTimeout(() => rej(new Error('timeout')), 8000);
            im.onload = () => { clearTimeout(to); res(im); }; im.onerror = () => { clearTimeout(to); rej(new Error('load')); }; im.src = url;
        });
    }
    function waitVideo(v) {
        return new Promise((res) => { if (v.readyState >= 2) return res(); const to = setTimeout(res, 5000); v.addEventListener('loadeddata', () => { clearTimeout(to); res(); }, { once: true }); });
    }
    async function samplePixels() {
        const W = 64, H = 36, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
        const g = cv.getContext('2d', { willReadFrequently: true });
        const v = $('video-wallpaper'), bg = $('bg-container');
        if (v) { await waitVideo(v); if (!v.videoWidth) throw new Error('nosrc'); g.drawImage(v, 0, 0, W, H); }
        else {
            const bi = (bg && (bg.style.backgroundImage || getComputedStyle(bg).backgroundImage)) || '';
            const m = /url\(\s*["']?(.*?)["']?\s*\)/.exec(bi);
            if (m && m[1]) { let im; try { im = await loadImg(m[1]); } catch (e) { throw new Error('taint'); } g.drawImage(im, 0, 0, W, H); }
            else {
                const txt = bi + ' ' + ((bg && (bg.style.background || getComputedStyle(bg).backgroundColor)) || '');
                const cols = (txt.match(/#[0-9a-fA-F]{6}\b|rgba?\([^)]*\)/g) || []).map(s => { if (s[0] === '#') return hexRgb(s); const n = s.match(/[\d.]+/g) || []; return (n.length >= 3 && !(n[3] !== undefined && +n[3] === 0)) ? [+n[0], +n[1], +n[2]] : null; }).filter(Boolean);
                if (!cols.length) throw new Error('nosrc');
                const out = new Uint8ClampedArray(cols.length * 4); cols.forEach((c, i) => { out[i * 4] = c[0]; out[i * 4 + 1] = c[1]; out[i * 4 + 2] = c[2]; out[i * 4 + 3] = 255; });
                return out;
            }
        }
        try { return g.getImageData(0, 0, W, H).data; } catch (e) { throw new Error('taint'); }
    }
    function analyze(d) {
        const B = []; for (let i = 0; i < 24; i++) B.push({ w: 0, r: 0, g: 0, b: 0 });
        let n = 0, tw = 0;
        for (let i = 0; i < d.length; i += 4) {
            if (d[i + 3] < 128) continue; n++;
            const hsl = rgb2hsl(d[i], d[i + 1], d[i + 2]), s = hsl[1], l = hsl[2];
            if (s < 0.12 || l < 0.08 || l > 0.94) continue;
            const w = s * (1 - Math.abs(2 * l - 1)), b = B[Math.floor(hsl[0] / 15) % 24];
            b.w += w; b.r += d[i] * w; b.g += d[i + 1] * w; b.b += d[i + 2] * w; tw += w;
        }
        const arr = B.map((b, i) => ({ b, i })).filter(x => x.b.w > 0).sort((a, c) => c.b.w - a.b.w);
        if (!n || !arr.length || tw / n < 0.01) return { pal: [], gray: true };
        const pal = [];
        arr.forEach(x => {
            if (pal.length >= 5) return;
            if (pal.some(p => { const dh = Math.abs(p.k - x.i); return Math.min(dh, 24 - dh) <= 2; })) return;
            const r = x.b.r / x.b.w, g = x.b.g / x.b.w, bl = x.b.b / x.b.w, hsl = rgb2hsl(r, g, bl);
            pal.push({ r, g, b: bl, h: hsl[0], s: hsl[1], l: hsl[2], k: x.i });
        });
        return { pal, gray: false };
    }
    function styleEl() { if (!A.styleEl) { const s = document.createElement('style'); s.id = 'dfx-adapt-style'; document.head.appendChild(s); A.styleEl = s; } return A.styleEl; }
    function clearAdapt() {
        A.token++;
        if (A.styleEl) { A.styleEl.remove(); A.styleEl = null; }
        if (A.mo) { A.mo.disconnect(); A.mo = null; }
        clearTimeout(A.deb); clearInterval(A.sampleT); clearInterval(A.followT); A.sampleT = A.followT = null;
        A.base = null; A.pal = []; A.lastHue = -1;
    }
    function writeAdapt(shift) {
        const ad = load().ad; if (!ad.on || !A.base) return;
        const h = (A.base.h + (shift || 0) + 720) % 360;
        if (Math.abs(h - A.lastHue) < 0.8 && shift !== undefined && A.lastHue >= 0) return;
        A.lastHue = h;
        const s = Math.max(A.base.s, 0.5), l = Math.min(0.66, Math.max(0.5, A.base.l));
        const acc = rgbHex.apply(null, hsl2rgb(h, s, l));
        const amt = ad.amount / 100, tint = hsl2rgb(h, 0.25 + amt * 0.45, 0.08 + amt * 0.10).map(Math.round);
        let css = '';
        if (ad.accent) css += ':root{--accent-color:' + acc + ' !important;--dfx-accent:' + acc + ';}';
        else css += ':root{--dfx-accent:' + acc + ';}';
        if (ad.taskbar) css += '#taskbar{background:rgba(' + tint.join(',') + ',0.62) !important;}';
        if (ad.windows && themeIsDark()) css += '.window{background:rgba(' + tint.join(',') + ',0.92) !important;}';
        styleEl().textContent = css;
    }
    async function runAdapt() {
        const c = load().ad; if (!c.on) return;
        const my = ++A.token;
        setStatus('dfx.ad_working', 'Analiz ediliyor…');
        let px; try { px = await samplePixels(); } catch (e) {
            if (my !== A.token) return;
            setStatus(String(e && e.message) === 'taint' ? 'dfx.ad_taint' : 'dfx.ad_nosrc', String(e && e.message) === 'taint' ? 'Bu görsel/video başka bir siteden geldiği için renkleri okunamıyor (CORS). Dosyayı yükleyerek dene.' : 'Örneklenecek duvar kağıdı bulunamadı.');
            return;
        }
        if (my !== A.token) return;
        const r = analyze(px); A.pal = r.pal; renderPalette();
        if (r.gray) { A.base = null; if (A.styleEl) A.styleEl.textContent = ''; setStatus('dfx.ad_gray', 'Görsel neredeyse renksiz; vurgu rengi değiştirilmedi.'); return; }
        A.base = r.pal[0]; A.lastHue = -1; writeAdapt(load().fl.on && c.follow ? currentAngle() : 0);
        setStatus('dfx.ad_ok', 'Uygulandı'); schedule();
    }
    function renderPalette() {
        const e = $('dfx-ad-pal'); if (!e) return;
        e.innerHTML = A.pal.map(p => '<span title="' + rgbHex(p.r, p.g, p.b) + '" style="width:26px;height:26px;border-radius:50%;background:' + rgbHex(p.r, p.g, p.b) + ';border:2px solid rgba(255,255,255,.35);display:inline-block"></span>').join('');
    }
    function schedule() {
        const c = load();
        clearInterval(A.sampleT); clearInterval(A.followT); A.sampleT = A.followT = null;
        if (!c.ad.on) return;
        if ($('video-wallpaper')) A.sampleT = setInterval(() => { if (!document.hidden) runAdapt(); }, c.ad.interval * 1000);
        if (c.ad.follow && c.fl.on) A.followT = setInterval(() => { if (!document.hidden && anim) writeAdapt(currentAngle()); }, 2000);
        const bg = $('bg-container');
        if (bg && !A.mo) {
            A.mo = new MutationObserver(() => { clearTimeout(A.deb); A.deb = setTimeout(runAdapt, 700); });
            A.mo.observe(bg, { attributes: true, attributeFilter: ['style'], childList: true });
        }
    }
    function applyAdapt(resample) {
        const c = load().ad;
        if (!c.on) { clearAdapt(); return; }
        if (resample || !A.base) runAdapt(); else { A.lastHue = -1; writeAdapt(load().fl.on && c.follow ? currentAngle() : 0); schedule(); }
    }

    const DeskFx = {
        get: load,
        set(path, v) {
            const p = String(path).split('.'), c = load(); if (!c[p[0]] || !(p[1] in c[p[0]])) return;
            c[p[0]][p[1]] = v; save(c); const k = p[0];
            if (k === 'sh') applyShadow();
            else if (k === 'fl') { applyFlow(); if (load().ad.on) applyAdapt(false); }
            else applyAdapt(p[1] === 'on');
        },
        reset() { try { localStorage.removeItem(KEY()); } catch (e) {  } this.apply(); },
        apply() { applyShadow(); applyFlow(); applyAdapt(true); },
        analyzeNow() { A.base = null; applyAdapt(true); },

        renderSettings() {
            const c = load(), I = (n, s) => IconSettings.render(n, { size: s || 16 });
            const sel = 'padding:6px 10px;border-radius:8px;background:rgba(255,255,255,.06);color:#fff;border:1px solid rgba(255,255,255,.1);';
            const row = (label, ctl) => '<label style="display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:13px;color:#ccc;margin-top:10px;"><span>' + esc(label) + '</span>' + ctl + '</label>';
            const rng = (path, min, max, val, unit) => '<span style="display:flex;align-items:center;gap:8px;"><input type="range" data-dfx="' + path + '" data-num="1" data-unit="' + unit + '" min="' + min + '" max="' + max + '" value="' + val + '"><b data-dfx-v="' + path + '" style="min-width:52px;text-align:right;color:#ddd;font-size:12px;">' + val + unit + '</b></span>';
            const chk = (path, v) => '<input type="checkbox" data-dfx="' + path + '" data-bool="1" ' + (v ? 'checked' : '') + '>';
            const head = (path, v, label) => '<label style="display:flex;align-items:center;justify-content:space-between;background:rgba(255,255,255,.05);padding:10px;border-radius:8px;font-size:13px;color:#ddd;"><span>' + esc(label) + '</span>' + chk(path, v) + '</label>';
            const body = (id, on, html) => '<div id="' + id + '" style="' + (on ? '' : 'opacity:.45;pointer-events:none;') + '">' + html + '</div>';
            const note = (txt) => '<div style="color:#888;font-size:11.5px;margin:8px 0 10px;">' + esc(txt) + '</div>';
            const sh = c.sh, fl = c.fl, ad = c.ad;
            const prevShadow = sh.on ? shadowCss(sh) : '0 1px 2px rgba(0,0,0,0.8)';
            const modeName = { cycle: T('dfx.fl_m_cycle', 'Tam döngü (gökkuşağı)'), sway: T('dfx.fl_m_sway', 'Salınım (git-gel)') };
            return `
                <div class="settings-section" id="dfx-section">
                    <h4>${I('wand')} ${esc(T('dfx.h', 'Masaüstü Efektleri'))}</h4>
                    <div style="color:#888;font-size:11.5px;margin-bottom:6px;">${esc(T('dfx.desc', 'Simge yazısı gölgesi, duvar kağıdı renk akışı ve duvar kağıdına uyum. Hepsi varsayılan olarak kapalıdır.'))}</div>

                    <div style="margin-top:14px;font-weight:700;color:#e8e8e8;font-size:13px;">${I('type', 15)} ${esc(T('dfx.sh_h', 'Simge yazısı gölgesi'))}</div>
                    ${note(T('dfx.sh_hint', 'Kapalıyken BerkeOS\'un varsayılan gölgesi kullanılır.'))}
                    ${head('sh.on', sh.on, T('dfx.sh_on', 'Gölgeyi özelleştir'))}
                    ${body('dfx-sh-body', sh.on, `
                        <div style="margin-top:10px;padding:14px;border-radius:10px;background:linear-gradient(135deg,#4a6cf7,#f7b24a);text-align:center;">
                            <span id="dfx-sh-prev" style="color:#fff;font-size:13px;text-shadow:${esc(prevShadow)};">${esc(T('dfx.sh_sample', 'Örnek Simge'))}</span></div>
                        ${row(T('dfx.sh_color', 'Gölge rengi'), '<input type="color" data-dfx="sh.color" value="' + esc(sh.color) + '" style="width:48px;height:28px;border:0;background:none;padding:0;">')}
                        ${row(T('dfx.sh_alpha', 'Koyuluk'), rng('sh.alpha', 0, 100, sh.alpha, '%'))}
                        ${row(T('dfx.sh_blur', 'Yumuşaklık'), rng('sh.blur', 0, 16, sh.blur, 'px'))}
                        ${row(T('dfx.sh_x', 'Yatay kaydırma'), rng('sh.x', -8, 8, sh.x, 'px'))}
                        ${row(T('dfx.sh_y', 'Dikey kaydırma'), rng('sh.y', -8, 8, sh.y, 'px'))}
                        ${row(T('dfx.sh_layers', 'Güç (katman sayısı)'), rng('sh.layers', 1, 4, sh.layers, '×'))}`)}

                    <div style="margin-top:20px;font-weight:700;color:#e8e8e8;font-size:13px;">${I('droplet', 15)} ${esc(T('dfx.fl_h', 'Duvar kağıdı renk akışı'))}</div>
                    ${note(T('dfx.fl_desc', 'Fotoğraf ve videoda renkler kendiliğinden, sürekli akar (ton döngüsü).'))}
                    ${head('fl.on', fl.on, T('dfx.fl_on', 'Rengi kendiliğinden değiştir'))}
                    ${body('dfx-fl-body', fl.on, `
                        ${row(T('dfx.fl_mode', 'Biçim'), '<select data-dfx="fl.mode" style="' + sel + '">' + MODES.map(m => '<option value="' + m + '" ' + (fl.mode === m ? 'selected' : '') + '>' + esc(modeName[m]) + '</option>').join('') + '</select>')}
                        ${row(T('dfx.fl_speed', 'Hız (tur süresi)'), rng('fl.speed', 5, 180, fl.speed, ' sn'))}
                        ${row(T('dfx.fl_strength', 'Güç (canlılık / salınım genişliği)'), rng('fl.strength', 0, 100, fl.strength, '%'))}
                        <div id="dfx-fl-status" style="color:#ffb84d;font-size:11.5px;margin-top:8px;">${flowState === 'motion' ? esc(T('dfx.fl_motion', 'Animasyonları azalt açık olduğu için renk akışı durduruldu.')) : ''}</div>
                        ${note(T('dfx.fl_note', 'Tam ekran filtre kullanır; zayıf cihazlarda işlemciyi biraz yorabilir. Sekme gizliyken durur.'))}`)}

                    <div style="margin-top:20px;font-weight:700;color:#e8e8e8;font-size:13px;">${I('palette', 15)} ${esc(T('dfx.ad_h', 'Duvar kağıdına uyum'))}</div>
                    ${note(T('dfx.ad_desc', 'Fotoğraf ya da videodaki baskın renk BerkeOS\'un vurgu rengi olur.'))}
                    ${head('ad.on', ad.on, T('dfx.ad_on', 'BerkeOS duvar kağıdının renklerine uyum sağlasın'))}
                    ${body('dfx-ad-body', ad.on, `
                        ${row(T('dfx.ad_accent', 'Vurgu rengini uyarla'), chk('ad.accent', ad.accent))}
                        ${row(T('dfx.ad_taskbar', 'Görev çubuğunu boya'), chk('ad.taskbar', ad.taskbar))}
                        ${row(T('dfx.ad_windows', 'Pencereleri boya (yalnızca koyu temalarda)'), chk('ad.windows', ad.windows))}
                        ${row(T('dfx.ad_amount', 'Boyama miktarı'), rng('ad.amount', 0, 100, ad.amount, '%'))}
                        ${row(T('dfx.ad_interval', 'Video yeniden örnekleme'), rng('ad.interval', 5, 300, ad.interval, ' sn'))}
                        ${row(T('dfx.ad_follow', 'Renk akışıyla birlikte değiş'), chk('ad.follow', ad.follow))}
                        <div style="margin-top:12px;font-size:12.5px;color:#ccc;">${esc(T('dfx.ad_palette', 'Algılanan renkler'))}</div>
                        <div id="dfx-ad-pal" style="display:flex;gap:8px;margin-top:6px;min-height:28px;"></div>
                        <div id="dfx-ad-status" style="color:#9fd8ff;font-size:11.5px;margin-top:8px;min-height:16px;">${esc(A.status)}</div>
                        <button class="btn-secondary" id="dfx-ad-now" style="padding:7px 16px;font-size:12.5px;margin-top:10px;">${I('refresh', 14)} ${esc(T('dfx.ad_now', 'Şimdi analiz et'))}</button>`)}

                    <button class="btn-secondary" id="dfx-reset" style="padding:7px 16px;font-size:12.5px;margin-top:18px;">${I('undo', 14)} ${esc(T('dfx.reset', 'Varsayılana dön'))}</button>
                </div>`;
        },
        wireSettings() {
            const root = $('dfx-section'); if (!root) return;
            const toggle = (id, on) => { const b = $(id); if (b) { b.style.opacity = on ? '' : '.45'; b.style.pointerEvents = on ? '' : 'none'; } };
            const bodyOf = { 'sh.on': 'dfx-sh-body', 'fl.on': 'dfx-fl-body', 'ad.on': 'dfx-ad-body' };
            root.querySelectorAll('[data-dfx]').forEach(inp => {
                const path = inp.dataset.dfx, isRange = inp.type === 'range' || inp.type === 'color';
                inp.addEventListener(isRange ? 'input' : 'change', () => {
                    const v = inp.dataset.bool ? inp.checked : (inp.dataset.num ? Number(inp.value) : inp.value);
                    this.set(path, v);
                    const lab = root.querySelector('[data-dfx-v="' + path + '"]'); if (lab) lab.textContent = inp.value + (inp.dataset.unit || '');
                    if (bodyOf[path]) toggle(bodyOf[path], inp.checked);
                    if (path.indexOf('sh.') === 0) { const pv = $('dfx-sh-prev'); if (pv) pv.style.textShadow = load().sh.on ? shadowCss(load().sh) : '0 1px 2px rgba(0,0,0,0.8)'; }
                    if (path === 'fl.on' || path.indexOf('fl.') === 0) { const st = $('dfx-fl-status'); if (st) st.textContent = flowState === 'motion' ? T('dfx.fl_motion', 'Animasyonları azalt açık olduğu için renk akışı durduruldu.') : ''; }
                });
            });
            $('dfx-ad-now')?.addEventListener('click', () => this.analyzeNow());
            $('dfx-reset')?.addEventListener('click', () => { this.reset(); if (typeof switchSettingsTab === 'function') switchSettingsTab('personalization'); });
            renderPalette();
        }
    };

    window.DeskFx = DeskFx;
    function boot() { try { DeskFx.apply(); } catch (e) {  } }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 600));
    else setTimeout(boot, 600);
})();
