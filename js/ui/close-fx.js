
(function () {
    'use strict';

    const rnd = (a, b) => a + Math.random() * (b - a);
    const rint = (a, b) => Math.floor(rnd(a, b + 1));
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const E = {
        in: t => t * t,
        out: t => 1 - (1 - t) * (1 - t),
        io: t => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)
    };

    const st = document.createElement('style');
    st.textContent =
        '.window.cfx-piece{backdrop-filter:none!important;-webkit-backdrop-filter:none!important;transition:none!important;' +
        'pointer-events:none!important;background-image:linear-gradient(rgba(var(--window-bg-color,20,20,40),.82),rgba(var(--window-bg-color,20,20,40),.82))!important}' +
        '.cfx-piece,.cfx-piece *{pointer-events:none!important}';
    document.head.appendChild(st);

    let layer = null;
    function getLayer() {
        if (layer && layer.isConnected) return layer;
        layer = document.createElement('div');
        layer.id = 'cfx-layer';
        layer.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:2147483200;pointer-events:none;';
        document.body.appendChild(layer);
        return layer;
    }

    function cloneForFx(win) {
        const c = win.cloneNode(true);
        c.removeAttribute('id'); c.removeAttribute('data-app'); c.removeAttribute('data-maximized');
        c.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
        c.querySelectorAll('[data-app]').forEach(n => n.removeAttribute('data-app'));
        c.querySelectorAll('script').forEach(n => n.remove());
        c.classList.remove('closing', 'focused', 'minimized');
        c.classList.add('active', 'cfx-piece');
        try {
            const src = win.querySelectorAll('canvas'), dst = c.querySelectorAll('canvas');
            src.forEach((s, i) => { try { const d = dst[i]; if (d) { d.width = s.width; d.height = s.height; d.getContext('2d').drawImage(s, 0, 0); } } catch (e) {  } });
        } catch (e) {  }
        c.querySelectorAll('iframe,video,audio,webview,embed,object').forEach(n => {
            const p = document.createElement('div');
            p.style.cssText = 'width:' + (n.clientWidth || 0) + 'px;height:' + (n.clientHeight || 0) + 'px;background:#0a0a14;';
            n.replaceWith(p);
        });
        return c;
    }

    function placeClone(c, r) {
        Object.assign(c.style, {
            position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px',
            margin: '0', transform: 'none', animation: 'none', opacity: '1', visibility: 'visible', display: 'flex',
            transition: 'none', zIndex: '1', minWidth: '0', minHeight: '0', boxSizing: 'border-box', filter: 'none'
        });
    }

    function overlay(r, pad) {
        pad = pad || 0;
        const c = document.createElement('canvas');
        c.width = Math.ceil(r.width + pad * 2); c.height = Math.ceil(r.height + pad * 2);
        c.style.cssText = 'position:fixed;left:' + (r.left - pad) + 'px;top:' + (r.top - pad) + 'px;width:' + c.width + 'px;height:' + c.height + 'px;pointer-events:none;';
        getLayer().appendChild(c);
        return { c: c, ctx: c.getContext('2d'), pad: pad, w: r.width, h: r.height };
    }

    function loop(ms, step, done) {
        let alive = true;
        const t0 = performance.now();
        let prev = t0;
        function f(now) {
            if (!alive) return;
            const u = clamp((now - t0) / ms, 0, 1);
            const dt = Math.min(.05, Math.max(.001, (now - prev) / 1000)); prev = now;
            step(u, dt, now);
            if (u < 1) requestAnimationFrame(f); else if (done) done();
        }
        requestAnimationFrame(f);
        return function () { alive = false; };
    }

    function setMask(el, v) { el.style.webkitMaskImage = v; el.style.maskImage = v; }

    function restore(el) {
        ['transform', 'filter', 'clipPath', 'opacity', 'visibility', 'transition', 'willChange', 'animation'].forEach(k => { el.style[k] = ''; });
        el.style.webkitMaskImage = ''; el.style.maskImage = '';
    }

    function pieceEffect(el, r, geo, animate, ms) {
        if (el.getElementsByTagName('*').length > 1400) return null;
        const L = getLayer(), pieces = [];
        geo.forEach((g, i) => {
            const c = cloneForFx(el);
            placeClone(c, r);
            c.style.clipPath = g.clip;
            c.style.transformOrigin = g.ox.toFixed(1) + 'px ' + g.oy.toFixed(1) + 'px';
            L.appendChild(c); pieces.push(c);
            animate(c, g, i);
        });
        el.style.visibility = 'hidden';
        return { ms: ms, cleanup: function () { pieces.forEach(p => p.remove()); } };
    }
    const poly = pts => 'polygon(' + pts.map(p => p[0].toFixed(1) + 'px ' + p[1].toFixed(1) + 'px').join(',') + ')';
    const rectClip = (x, y, w, h, W, H) => 'inset(' + y.toFixed(1) + 'px ' + (W - x - w).toFixed(1) + 'px ' + (H - y - h).toFixed(1) + 'px ' + x.toFixed(1) + 'px)';

    const FX = {};

    FX.glass = function (el, r) {
        const w = r.width, h = r.height, cols = 4, rows = 3, P = [];
        for (let i = 0; i <= cols; i++) {
            P[i] = [];
            for (let j = 0; j <= rows; j++) {
                let x = i * w / cols, y = j * h / rows;
                if (i > 0 && i < cols && j > 0 && j < rows) { x += rnd(-.28, .28) * w / cols; y += rnd(-.28, .28) * h / rows; }
                P[i][j] = [x, y];
            }
        }
        const geo = [];
        for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
            const a = P[i][j], b = P[i + 1][j], c = P[i + 1][j + 1], d = P[i][j + 1];
            const tris = Math.random() < .5 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]];
            tris.forEach(t => {
                const cx = (t[0][0] + t[1][0] + t[2][0]) / 3, cy = (t[0][1] + t[1][1] + t[2][1]) / 3;
                geo.push({ clip: poly(t), ox: cx, oy: cy, cx: cx, cy: cy, tri: t });
            });
        }
        const mx = Math.hypot(w / 2, h / 2);
        const res = pieceEffect(el, r, geo, function (c, g) {
            const vx = g.cx - w / 2, vy = g.cy - h / 2, dist = Math.hypot(vx, vy);
            const dx = (vx / (dist || 1)) * rnd(30, 150) + rnd(-20, 20), dy = rnd(h * .35, h * .85), rot = rnd(-70, 70);
            c.animate([
                { transform: 'none', opacity: 1, offset: 0 },
                { transform: 'translate(' + dx * .25 + 'px,' + (-rnd(2, 16)) + 'px) rotate(' + rot * .15 + 'deg)', opacity: 1, offset: .16 },
                { transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(' + rot + 'deg)', opacity: 0, offset: 1 }
            ], { duration: 660, delay: 110 + dist / mx * 150, easing: 'cubic-bezier(.45,0,1,.7)', fill: 'both' });
        }, 930);
        if (!res) return null;
        const ov = overlay(r, 0), ctx = ov.ctx;
        ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.2; ctx.beginPath();
        geo.forEach(g => { const t = g.tri; ctx.moveTo(t[0][0], t[0][1]); ctx.lineTo(t[1][0], t[1][1]); ctx.lineTo(t[2][0], t[2][1]); ctx.closePath(); });
        ctx.stroke();
        ov.c.animate([{ opacity: 1 }, { opacity: 1, offset: .5 }, { opacity: 0 }], { duration: 260, fill: 'forwards' });
        const cl = res.cleanup; res.cleanup = function () { cl(); ov.c.remove(); };
        return res;
    };

    FX.melt = function (el, r) {
        const n = 14, sw = r.width / n, geo = [];
        for (let i = 0; i < n; i++) geo.push({ clip: rectClip(i * sw, 0, sw + .6, r.height, r.width, r.height), ox: i * sw + sw / 2, oy: 0 });
        return pieceEffect(el, r, geo, function (c) {
            c.animate([
                { transform: 'none', opacity: 1 },
                { transform: 'translateY(' + r.height * rnd(.45, 1.05) + 'px) scaleY(' + rnd(1.05, 1.3) + ')', opacity: 0 }
            ], { duration: rnd(420, 600), delay: rnd(0, 320), easing: 'cubic-bezier(.55,0,1,.5)', fill: 'both' });
        }, 940);
    };

    FX.blinds = function (el, r) {
        const n = 8, sh = r.height / n, geo = [];
        for (let i = 0; i < n; i++) geo.push({ clip: rectClip(0, i * sh, r.width, sh + .6, r.width, r.height), ox: r.width / 2, oy: i * sh + sh / 2 });
        return pieceEffect(el, r, geo, function (c, g, i) {
            const dir = i % 2 ? 1 : -1;
            c.animate([
                { transform: 'none', opacity: 1, offset: 0 },
                { opacity: 1, offset: .8 },
                { transform: 'translateX(' + dir * r.width * 1.05 + 'px)', opacity: 0, offset: 1 }
            ], { duration: 420, delay: i * 45, easing: 'cubic-bezier(.5,0,.9,.5)', fill: 'both' });
        }, 760);
    };

    FX.tiles = function (el, r) {
        const cols = 6, rows = Math.max(3, Math.round(cols * r.height / r.width)), tw = r.width / cols, th = r.height / rows, geo = [];
        for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) geo.push({ clip: rectClip(i * tw, j * th, tw + .6, th + .6, r.width, r.height), ox: i * tw + tw / 2, oy: j * th + th / 2 });
        return pieceEffect(el, r, geo, function (c) {
            c.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(.15)', opacity: 0 }],
                { duration: 240, delay: rnd(0, 400), easing: 'ease-in', fill: 'both' });
        }, 680);
    };

    FX.hex = function (el, r) {
        const w = r.width, h = r.height;
        const R = clamp(Math.sqrt(w * h / (22 * 2.598)), 34, 140), geo = [], mx = Math.hypot(w / 2, h / 2);
        const dxs = 1.5 * R, dys = Math.sqrt(3) * R;
        for (let c = -1; c * dxs < w + R; c++) {
            for (let rr = -1; rr * dys < h + dys; rr++) {
                const cx = c * dxs, cy = rr * dys + (((c % 2) + 2) % 2 ? dys / 2 : 0);
                if (cx < -R || cx > w + R || cy < -R || cy > h + R) continue;
                const pts = []; for (let k = 0; k < 6; k++) { const a = Math.PI / 3 * k; pts.push([cx + R * 1.03 * Math.cos(a), cy + R * 1.03 * Math.sin(a)]); }
                geo.push({ clip: poly(pts), ox: cx, oy: cy, cx: cx, cy: cy });
            }
        }
        return pieceEffect(el, r, geo, function (c, g) {
            const dist = Math.hypot(g.cx - w / 2, g.cy - h / 2);
            c.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(0) rotate(60deg)', opacity: 0 }],
                { duration: 320, delay: dist / mx * 340, easing: 'ease-in', fill: 'both' });
        }, 700);
    };


    FX.burn = function (el, r) {
        const pad = 70, ov = overlay(r, pad), ctx = ov.ctx, W = ov.c.width, H = ov.c.height, parts = [];
        const stop = loop(960, function (u, dt) {
            const front = -12 + u * 124;
            const m = 'linear-gradient(to top, transparent ' + front.toFixed(1) + '%, #000 ' + (front + 12).toFixed(1) + '%)';
            setMask(el, m);
            el.style.filter = 'brightness(' + (1 + .35 * Math.sin(u * Math.PI)).toFixed(2) + ') sepia(' + (.5 * u).toFixed(2) + ')';
            ctx.clearRect(0, 0, W, H);
            const fy = pad + r.height * (1 - (front + 6) / 100);
            if (front > -8 && front < 108) {
                ctx.globalCompositeOperation = 'lighter';
                const g = ctx.createLinearGradient(0, fy - 40, 0, fy + 34);
                g.addColorStop(0, 'rgba(255,90,0,0)'); g.addColorStop(.55, 'rgba(255,150,30,.55)'); g.addColorStop(1, 'rgba(255,60,0,0)');
                ctx.fillStyle = g; ctx.fillRect(pad, fy - 40, r.width, 74);
                for (let x = 0; x < r.width; x += 5) {
                    const hh = rnd(10, 48);
                    const lg = ctx.createLinearGradient(0, fy, 0, fy - hh);
                    lg.addColorStop(0, 'rgba(255,215,90,.9)'); lg.addColorStop(.5, 'rgba(255,110,10,.6)'); lg.addColorStop(1, 'rgba(255,40,0,0)');
                    ctx.fillStyle = lg; ctx.fillRect(pad + x, fy - hh, 5, hh + 4);
                }
                for (let i = 0; i < 5; i++) parts.push({ x: pad + rnd(0, r.width), y: fy, vx: rnd(-30, 30), vy: rnd(-150, -50), l: 1, s: rnd(1.5, 3.2) });
            }
            ctx.globalCompositeOperation = 'lighter';
            for (let i = parts.length - 1; i >= 0; i--) {
                const p = parts[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.l -= dt * 1.4;
                if (p.l <= 0) { parts.splice(i, 1); continue; }
                ctx.fillStyle = 'rgba(255,' + Math.floor(120 + 100 * p.l) + ',40,' + p.l.toFixed(2) + ')'; ctx.fillRect(p.x, p.y, p.s, p.s);
            }
        }, function () { el.style.opacity = '0'; });
        return { ms: 960, cleanup: function () { stop(); ov.c.remove(); } };
    };

    FX.glitch = function (el, r) {
        const ov = overlay(r, 0), ctx = ov.ctx;
        let last = 0, jx = 0, sk = 0, hr = 0, clip = 'none', bars = [];
        const stop = loop(660, function (u, dt, now) {
            if (now - last > 55 || u > .78) {
                last = now; jx = rnd(-12, 12) * (u < .78 ? 1 : .3); sk = rnd(-4, 4); hr = rnd(-60, 60);
                clip = Math.random() < .35 ? 'inset(' + rint(0, 70) + '% 0 ' + rint(0, 25) + '% 0)' : 'none';
                bars = []; const n = rint(4, 10), cs = ['rgba(0,255,255,.45)', 'rgba(255,0,200,.4)', 'rgba(255,255,255,.35)'];
                for (let i = 0; i < n; i++) bars.push({ y: rnd(0, r.height), h: rnd(2, r.height * .08), x: rnd(0, r.width * .6), w: rnd(r.width * .2, r.width * .9), c: cs[rint(0, 2)] });
            }
            let tr = 'translateX(' + jx.toFixed(1) + 'px) skewX(' + sk.toFixed(1) + 'deg)', op = 1;
            if (u > .78) { const c = (u - .78) / .22; tr += ' scale(' + (1 - c * c).toFixed(3) + ',' + Math.max(.01, 1 - c * 1.1).toFixed(3) + ')'; op = 1 - c * c; }
            el.style.transform = tr; el.style.filter = 'hue-rotate(' + hr.toFixed(0) + 'deg) saturate(1.6) contrast(1.2)';
            el.style.clipPath = clip; el.style.opacity = op;
            ctx.clearRect(0, 0, r.width, r.height);
            if (u < .95) bars.forEach(b => { ctx.fillStyle = b.c; ctx.fillRect(b.x, b.y, b.w, b.h); });
        }, function () { el.style.opacity = '0'; });
        return { ms: 660, cleanup: function () { stop(); ov.c.remove(); } };
    };

    let rgbF = null;
    function rgbFilter() {
        if (rgbF && rgbF.r.isConnected) return rgbF;
        const d = document.createElement('div');
        d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none;';
        d.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0"><defs>' +
            '<filter id="cfx-rgb" x="-25%" y="-25%" width="150%" height="150%" color-interpolation-filters="sRGB">' +
            '<feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r"/>' +
            '<feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g"/>' +
            '<feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b"/>' +
            '<feOffset id="cfx-rgb-r" in="r" dx="0" dy="0" result="r2"/><feOffset id="cfx-rgb-b" in="b" dx="0" dy="0" result="b2"/>' +
            '<feBlend in="r2" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="b2" mode="screen"/></filter></defs></svg>';
        document.body.appendChild(d);
        rgbF = { r: d.querySelector('#cfx-rgb-r'), b: d.querySelector('#cfx-rgb-b') };
        return rgbF;
    }
    FX.rgb = function (el, r) {
        const f = rgbFilter();
        const stop = loop(620, function (u) {
            const d = E.in(u) * 46;
            f.r.setAttribute('dx', d.toFixed(1)); f.r.setAttribute('dy', (d * .25).toFixed(1));
            f.b.setAttribute('dx', (-d).toFixed(1)); f.b.setAttribute('dy', (-d * .25).toFixed(1));
            el.style.filter = 'url(#cfx-rgb)';
            el.style.transform = 'scale(' + (1 + .08 * u).toFixed(3) + ')';
            el.style.opacity = 1 - E.in(clamp((u - .3) / .7, 0, 1));
        }, function () { el.style.opacity = '0'; });
        return { ms: 620, cleanup: function () { stop(); f.r.setAttribute('dx', 0); f.b.setAttribute('dx', 0); } };
    };

    FX.dust = function (el, r) {
        const pad = 90, ov = overlay(r, pad), ctx = ov.ctx, W = ov.c.width, H = ov.c.height, parts = [];
        const cols = ['230,230,240', '190,200,230', '255,255,255', '160,170,210'];
        const stop = loop(970, function (u, dt) {
            const front = -30 + u * 134;
            setMask(el, 'linear-gradient(to right, transparent ' + front.toFixed(1) + '%, #000 ' + (front + 30).toFixed(1) + '%)');
            el.style.transform = 'translateX(' + (u * 14).toFixed(1) + 'px)';
            if (front > -28 && front < 100) for (let i = 0; i < 55; i++) {
                parts.push({ x: pad + r.width * rnd(front, front + 30) / 100, y: pad + rnd(0, r.height), vx: rnd(20, 150), vy: rnd(-90, 10), l: rnd(.5, 1.1), l0: 1, s: rnd(1.4, 3.4), c: cols[rint(0, 3)] });
            }
            ctx.clearRect(0, 0, W, H);
            for (let i = parts.length - 1; i >= 0; i--) {
                const p = parts[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 25 * dt; p.l -= dt;
                if (p.l <= 0) { parts.splice(i, 1); continue; }
                ctx.fillStyle = 'rgba(' + p.c + ',' + Math.min(1, p.l * 1.4).toFixed(2) + ')'; ctx.fillRect(p.x, p.y, p.s, p.s);
            }
        }, function () { el.style.opacity = '0'; });
        return { ms: 970, cleanup: function () { stop(); ov.c.remove(); } };
    };

    FX.wisps = function (el, r) {
        const pad = 80, ov = overlay(r, pad), ctx = ov.ctx, W = ov.c.width, H = ov.c.height, parts = [];
        const stop = loop(1070, function (u, dt, now) {
            const front = -35 + u * 140;
            setMask(el, 'linear-gradient(to top, transparent ' + front.toFixed(1) + '%, #000 ' + (front + 35).toFixed(1) + '%)');
            el.style.transform = 'translateY(' + (-u * 26).toFixed(1) + 'px)';
            el.style.filter = 'blur(' + (u * 4).toFixed(1) + 'px)';
            if (front > -33 && front < 100) for (let i = 0; i < 3; i++) {
                parts.push({ x: pad + rnd(0, r.width), y: pad + r.height * (1 - (front + rnd(0, 35)) / 100), vy: -rnd(40, 110), ph: rnd(0, 6.28), sw: rnd(10, 30), rad: rnd(10, 26), l: 1, hue: rnd(170, 210) });
            }
            ctx.clearRect(0, 0, W, H); ctx.globalCompositeOperation = 'lighter';
            for (let i = parts.length - 1; i >= 0; i--) {
                const p = parts[i]; p.y += p.vy * dt; p.l -= dt * .75;
                if (p.l <= 0) { parts.splice(i, 1); continue; }
                const x = p.x + Math.sin(now / 300 + p.ph) * p.sw, a = Math.sin(p.l * Math.PI) * .38;
                const g = ctx.createRadialGradient(x, p.y, 0, x, p.y, p.rad);
                g.addColorStop(0, 'hsla(' + p.hue + ',90%,85%,' + a.toFixed(2) + ')'); g.addColorStop(1, 'hsla(' + p.hue + ',90%,60%,0)');
                ctx.fillStyle = g; ctx.fillRect(x - p.rad, p.y - p.rad, p.rad * 2, p.rad * 2);
            }
        }, function () { el.style.opacity = '0'; });
        return { ms: 1070, cleanup: function () { stop(); ov.c.remove(); } };
    };

    FX.portal = function (el, r) {
        const pad = 60, ov = overlay(r, pad), ctx = ov.ctx, W = ov.c.width, H = ov.c.height;
        const R0 = .5 * Math.hypot(r.width, r.height), cx = W / 2, cy = H / 2;
        const stop = loop(720, function (u) {
            const e = E.in(u), rad = R0 * (1 - e), sc = 1 - e * .55;
            el.style.clipPath = 'circle(' + rad.toFixed(1) + 'px at 50% 50%)';
            el.style.transform = 'rotate(' + (e * 200).toFixed(1) + 'deg) scale(' + sc.toFixed(3) + ')';
            el.style.filter = 'hue-rotate(' + (e * 90).toFixed(0) + 'deg) saturate(' + (1 + e).toFixed(2) + ')';
            ctx.clearRect(0, 0, W, H);
            const rr = Math.max(2, rad * sc), fade = u > .85 ? 1 - (u - .85) / .15 : 1;
            ctx.save(); ctx.globalAlpha = fade; ctx.globalCompositeOperation = 'lighter';
            ctx.lineWidth = 6 + 10 * (1 - u); ctx.strokeStyle = 'rgba(150,100,255,.9)'; ctx.shadowColor = 'rgba(0,220,255,.95)'; ctx.shadowBlur = 26;
            ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.stroke();
            ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.stroke();
            ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(120,240,255,.9)';
            for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 + u * 9, q = rr * (1 + .08 * Math.sin(i * 2 + u * 20)); ctx.fillRect(cx + Math.cos(a) * q - 1.5, cy + Math.sin(a) * q - 1.5, 3, 3); }
            ctx.restore();
        }, function () { el.style.opacity = '0'; });
        return { ms: 720, cleanup: function () { stop(); ov.c.remove(); } };
    };

    FX.energy = function (el, r) {
        const pad = 90, ov = overlay(r, pad), ctx = ov.ctx, W = ov.c.width, H = ov.c.height, cx = W / 2, cy = H / 2;
        const R0 = .5 * Math.hypot(r.width, r.height), maxR = Math.max(r.width, r.height) * .75;
        const sparks = []; for (let i = 0; i < 30; i++) sparks.push({ a: rnd(0, 6.28), s: rnd(.5, 1), l: rnd(.12, .32) });
        const stop = loop(780, function (u) {
            ctx.clearRect(0, 0, W, H); ctx.globalCompositeOperation = 'lighter';
            if (u < .3) {
                const k = u / .3;
                el.style.filter = 'brightness(' + (1 + 1.6 * k).toFixed(2) + ') drop-shadow(0 0 ' + (30 * k).toFixed(0) + 'px rgba(0,212,255,.9))';
                el.style.transform = 'scale(' + (1 + .03 * k).toFixed(3) + ')';
            } else {
                const c = (u - .3) / .7, e = E.in(c);
                el.style.filter = 'brightness(3) drop-shadow(0 0 30px rgba(0,212,255,.9))';
                el.style.clipPath = 'circle(' + (R0 * (1 - e)).toFixed(1) + 'px at 50% 50%)';
                el.style.transform = 'scale(' + (1.03 - .03 * e).toFixed(3) + ')';
                const rad = E.out(c) * maxR;
                ctx.lineWidth = Math.max(.5, 8 * (1 - c)); ctx.strokeStyle = 'rgba(120,230,255,' + (1 - c).toFixed(2) + ')';
                ctx.shadowColor = 'rgba(0,200,255,1)'; ctx.shadowBlur = 20;
                ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke(); ctx.shadowBlur = 0;
                ctx.strokeStyle = 'rgba(255,255,255,' + (.9 * (1 - c)).toFixed(2) + ')'; ctx.lineWidth = 1.5;
                sparks.forEach(sp => {
                    const d0 = rad * sp.s, d1 = d0 + maxR * sp.l * (1 - c);
                    ctx.beginPath(); ctx.moveTo(cx + Math.cos(sp.a) * d0, cy + Math.sin(sp.a) * d0); ctx.lineTo(cx + Math.cos(sp.a) * d1, cy + Math.sin(sp.a) * d1); ctx.stroke();
                });
            }
            const gl = ctx.createRadialGradient(cx, cy, 0, cx, cy, 110 * (1 - Math.abs(u - .3)));
            gl.addColorStop(0, 'rgba(200,250,255,' + (.7 * (1 - Math.abs(u - .3) / .7)).toFixed(2) + ')'); gl.addColorStop(1, 'rgba(0,200,255,0)');
            ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);
        }, function () { el.style.opacity = '0'; });
        return { ms: 780, cleanup: function () { stop(); ov.c.remove(); } };
    };

    const GLYPHS = (function () { let s = '0123456789'; for (let c = 0xFF66; c <= 0xFF9D; c++) s += String.fromCharCode(c); return s; })();
    FX.matrix = function (el, r) {
        const ov = overlay(r, 0), ctx = ov.ctx, cw = 16, n = Math.max(4, Math.floor(r.width / cw));
        const off = []; for (let i = 0; i < n; i++) off.push(rnd(-.12, .12));
        ctx.font = '14px monospace'; ctx.textBaseline = 'top';
        const stop = loop(1020, function (u) {
            const a = Math.min(1, u * 4), front = -18 + u * 126;
            el.style.filter = 'grayscale(' + (a * .8).toFixed(2) + ') sepia(' + a.toFixed(2) + ') hue-rotate(' + (a * 75).toFixed(0) + 'deg) saturate(' + (1 + a * 1.5).toFixed(2) + ') brightness(' + (1 - .1 * a).toFixed(2) + ')';
            setMask(el, 'linear-gradient(to bottom, transparent ' + front.toFixed(1) + '%, #000 ' + (front + 18).toFixed(1) + '%)');
            ctx.clearRect(0, 0, r.width, r.height);
            const headBase = (front + 10) / 100 * r.height;
            for (let i = 0; i < n; i++) {
                const hy = headBase + off[i] * r.height, x = i * cw + 1;
                for (let k = 0; k < 11; k++) {
                    const y = hy - k * 15; if (y < -15 || y > r.height) continue;
                    const ch = GLYPHS.charAt(rint(0, GLYPHS.length - 1));
                    ctx.fillStyle = k === 0 ? '#d8ffe0' : 'rgba(0,255,90,' + (1 - k / 11).toFixed(2) + ')';
                    ctx.fillText(ch, x, y);
                }
            }
        }, function () { el.style.opacity = '0'; });
        return { ms: 1020, cleanup: function () { stop(); ov.c.remove(); } };
    };

    function run(id, el, opts) {
        opts = opts || {};
        const fn = FX[id];
        if (!fn || !el || !el.getBoundingClientRect) return 0;
        const r = el.getBoundingClientRect();
        if (r.width < 20 || r.height < 20) return 0;
        el.style.animation = 'none'; el.style.transition = 'none'; el.style.willChange = 'transform, opacity, filter';
        let res = null;
        try { res = fn(el, r); } catch (e) { console.error('CloseFX', id, e); res = null; }
        if (!res) return 0;
        setTimeout(function () {
            try { if (res.cleanup) res.cleanup(); } catch (e) {  }
            if (opts.restore) restore(el);
        }, res.ms + 40);
        return res.ms;
    }

    window.CloseFX = { run: run, ids: Object.keys(FX) };
})();
