(function () {
    const FONTS = { anton: 'Kule', black: 'Kalın', thin: 'İnce', round: 'Yuvarlak', serif: 'Klasik', geo: 'Geometrik' };
    const LOOKS = { solid: 'Dolu', glass: 'Cam', outline: 'Kontur', neon: 'Neon', duo: 'Gölge çizgi', dots: 'Noktalı', stripes: 'Şeritli', deep: '3B' };
    const BASE = { font: 'anton', look: 'solid', layout: 'row', c1: '#ff8f7a', c2: '#c8141f', w: 118, h: 300, t: 0, gap: 12, o1: 100, o2: 92, b1: 0, b2: 0, bg: 10 };
    const PRESETS = {
        'Kızıl': {},
        'Cam': { look: 'glass', c1: '#ffffff', c2: '#bcd8ff', w: 125, h: 310 },
        'Dev ikili': { font: 'black', layout: 'stack', c1: '#fff3df', c2: '#ff9d5c', w: 190, h: 170, o2: 80 },
        'Sis': { c1: '#ffffff', c2: '#ffffff', w: 105, h: 360, o2: 8, b2: 9 },
        'Zarif': { font: 'serif', c1: '#fff1d6', c2: '#e7b98a', w: 120, h: 190 },
        'Neon': { font: 'round', look: 'neon', c1: '#73f7ff', c2: '#a46bff', w: 110, h: 180 },
        'Tüy': { font: 'thin', c1: '#ffffff', c2: '#d7e3ff', w: 120, h: 230 },
        'Retro': { font: 'geo', look: 'deep', c1: '#ffe566', c2: '#ff7a1a', w: 115, h: 180 },
        'Gün batımı': { look: 'stripes', c1: '#ffd36b', c2: '#ff2f7d', w: 130, h: 270 }
    };
    const KEY = 'berkeos_lock_clock_v2';
    let cfg = Object.assign({}, BASE);
    try { Object.assign(cfg, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {} };

    function svg(hh, mm) {
        const c = cfg, F = window.LockFonts[c.font] || window.LockFonts.anton;
        const W = +c.w, H = +c.h, T = +c.t, G = +c.gap + Math.max(0, T), pad = 46;
        const stack = c.layout === 'stack';
        const pair = 2 * W + G, colon = stack ? 0 : W * .32;
        const VW = (stack ? pair : 2 * pair + colon + 2 * G) + pad * 2;
        const VH = (stack ? 2 * H + G + 12 : H) + pad * 2;
        const at = (d, x, y) => d.replace(/([MLCQHV])([^MLCQHVZ]*)/g, (_, k, a) => {
            const n = (a.match(/-?\d+/g) || []).map(Number);
            return k + n.map((v, i) => +((k === 'V' || (k !== 'H' && i % 2)) ? y + v * H / 1000 : x + v * W / F.a).toFixed(1)).join(' ');
        });
        let p = '';
        const put = (s, x, y) => [...s].forEach((n, i) => p += at(F.d[n], x + i * (W + G), y));
        put(hh, pad, pad);
        if (stack) put(mm, pad, pad + H + G + 12);
        else {
            const cx = pad + pair + G + colon / 2, r = Math.max(3, colon * (c.font === 'thin' ? .14 : .34) + T / 2);
            [.32, .68].forEach(k => p += `M${cx - r} ${pad + H * k}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`);
            put(mm, pad + pair + colon + 2 * G, pad);
        }
        const shape = (fill, stroke, sw, extra = '') => `<path d="${p}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" ${extra}/>`;
        const body = color => T >= 0 ? shape(color, color, T) : `<g mask="url(#lcE)">${shape(color, 'none', 0)}</g>`;
        const full = `x="0" y="0" width="${VW}" height="${VH}"`;
        const user = `gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${pad}" y2="${VH - pad}"`;
        const grad = (id, stops) => `<linearGradient id="${id}" ${user}>${stops.map(([o, col, a]) => `<stop offset="${o}" stop-color="${col}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
        const mask = (id, body) => `<mask id="${id}" maskUnits="userSpaceOnUse" ${full}>${body}</mask>`;
        const paint = 'url(#lcG)';
        let art, defs = grad('lcG', [[0, c.c1, c.o1 / 100], [1, c.c2, c.o2 / 100]]);
        if (T < 0) defs += mask('lcE', shape('#fff', '#000', -T));
        const tile = (shapeSvg, size) => { defs += `<pattern id="lcP" patternUnits="userSpaceOnUse" width="${size}" height="${size}">${shapeSvg}</pattern>` + mask('lcS', `<rect ${full} fill="url(#lcP)"/>`); return `<g mask="url(#lcS)">${body(paint)}</g>`; };
        if (c.look === 'outline') art = shape('none', paint, Math.max(2, 4 + T / 3));
        else if (c.look === 'glass') {
            defs += grad('lcW', [[0, '#fff', .95], [.45, '#fff', .15], [1, '#fff', .7]]) + mask('lcI', shape('#fff', 'none', 0));
            art = `<g style="filter:drop-shadow(0 10px 18px #0006)"><g opacity=".34">${body(paint)}</g></g><g mask="url(#lcI)">${shape('none', '#fff', 14, 'opacity=".28" style="filter:blur(5px)"')}</g>${shape('none', 'url(#lcW)', 2.2)}`;
        }
        else if (c.look === 'neon') art = `<g style="filter:drop-shadow(0 0 14px ${c.c2}) drop-shadow(0 0 5px ${c.c1})">${shape('none', paint, Math.max(4, 7 + T / 3))}${shape('none', '#fff', 2)}</g>`;
        else if (c.look === 'duo') art = `<g transform="translate(9 9)">${shape('none', c.c1, 2)}</g>${body(paint)}`;
        else if (c.look === 'dots') art = tile('<circle cx="5" cy="5" r="4" fill="#fff"/>', 10);
        else if (c.look === 'stripes') art = tile('<rect width="16" height="11" fill="#fff"/>', 16);
        else if (c.look === 'deep') art = `<g style="filter:brightness(.45)">${[9, 8, 7, 6, 5, 4, 3, 2, 1].map(i => `<g transform="translate(${i} ${i})">${body(c.c2)}</g>`).join('')}</g>${body(paint)}`;
        else art = `<g style="filter:drop-shadow(0 8px 20px #0005)">${body(paint)}</g>`;
        const b1 = +c.b1, b2 = +c.b2;
        if (b1 || b2) {
            const fade = (id, stops) => { defs += grad(id + 'g', stops) + mask(id, `<rect ${full} fill="url(#${id}g)"/>`); };
            fade('lcM', [[0, b1 ? '#000' : '#fff', 1], [.5, '#fff', 1], [1, b2 ? '#000' : '#fff', 1]]);
            let out = `<g mask="url(#lcM)">${art}</g>`;
            [[b1, 'lcT', [[0, '#fff', 1], [.6, '#000', 1]]], [b2, 'lcB', [[.4, '#000', 1], [1, '#fff', 1]]]].forEach(([b, id, stops]) => {
                if (!b) return;
                fade(id, stops);
                defs += `<filter id="${id}f" filterUnits="userSpaceOnUse" ${full}><feGaussianBlur stdDeviation="${b}"/></filter>`;
                out += `<g mask="url(#${id})"><g filter="url(#${id}f)">${art}</g></g>`;
            });
            art = out;
        }
        return `<svg viewBox="0 0 ${VW} ${VH}" style="width:min(${VW}px,94vw);height:auto;max-height:var(--lc-max,62vh);overflow:visible" role="img" aria-label="${hh}:${mm}"><defs>${defs}</defs>${art}</svg>`;
    }

    let repaint = null;
    const api = window.LockClock = {
        editing: false,
        config() { return Object.assign({}, cfg); },
        update(patch) {
            if (!patch || typeof patch !== 'object') return;
            const allowed = ['font','look','layout','c1','c2','w','h','t','gap','o1','o2','b1','b2','bg'];
            allowed.forEach(k => { if (Object.prototype.hasOwnProperty.call(patch, k)) cfg[k] = patch[k]; });
            save();
            try { if (typeof LockCover !== 'undefined' && LockCover._paintClock) LockCover._paintClock(); } catch (e) {}
            try { if (typeof BootFlow !== 'undefined' && BootFlow._paintClock) BootFlow._paintClock(); } catch (e) {}
        },
        preset(name) {
            if (!Object.prototype.hasOwnProperty.call(PRESETS, name)) return;
            cfg = Object.assign({}, BASE, PRESETS[name]);
            save();
            try { if (typeof LockCover !== 'undefined' && LockCover._paintClock) LockCover._paintClock(); } catch (e) {}
            try { if (typeof BootFlow !== 'undefined' && BootFlow._paintClock) BootFlow._paintClock(); } catch (e) {}
        },
        timeHtml(now) {
            const two = n => String(n).padStart(2, '0');
            return svg(two(now.getHours()), two(now.getMinutes()));
        },
        html(now, locale) {
            const date = now.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' });
            return `<div style="font-size:20px;color:rgba(255,255,255,.8)">${date}</div>${api.timeHtml(now)}`;
        },
        attach(overlay, paint) {
            api.editing = false;
            repaint = () => {
                const f = `blur(${cfg.bg}px) brightness(.8)`;
                overlay.style.backdropFilter = overlay.style.webkitBackdropFilter = f;
                paint();
            };
            repaint();
            const b = document.createElement('button');
            b.id = 'lc-open';
            b.textContent = '🎨 Saati özelleştir';
            b.style.cssText = 'position:absolute;right:18px;bottom:18px;padding:9px 16px;border-radius:99px;border:1px solid #fff4;background:#0006;color:#fff;cursor:pointer';
            b.onclick = e => { e.stopPropagation(); api.edit(); };
            overlay.appendChild(b);
        },
        edit() {
            const overlay = document.getElementById('lock-screen-overlay');
            if (!overlay || api.editing) return;
            api.editing = true;
            const el = document.createElement('div');
            el.style.cssText = 'position:absolute;bottom:10px;width:min(620px,94vw);max-height:44vh;overflow:auto;box-sizing:border-box;padding:14px;border-radius:20px;background:#10131cee;border:1px solid #fff3;cursor:default;font-size:12.5px';
            const chip = (attr, v, label, on) => `<button ${attr}="${v}" style="margin:0 6px 6px 0;padding:6px 12px;border-radius:99px;border:1px solid ${on ? '#00d4ff' : '#fff3'};background:${on ? '#00d4ff33' : 'transparent'};color:#fff;cursor:pointer">${label}</button>`;
            const range = (k, label, min, max) => `<label style="display:flex;flex-direction:column">${label}<input type="range" data-k="${k}" min="${min}" max="${max}" value="${cfg[k]}"></label>`;
            const draw = () => {
                const top = el.scrollTop;
                el.innerHTML = `<div>${Object.keys(PRESETS).map(n => chip('data-p', n, n)).join('')}</div><hr style="opacity:.2">
                    <div>${Object.entries(FONTS).map(([k, n]) => chip('data-f', k, n, cfg.font === k)).join('')}</div>
                    <div>${Object.entries(LOOKS).map(([k, n]) => chip('data-l', k, n, cfg.look === k)).join('')}</div>
                    <div>${chip('data-y', 'row', 'Yan yana', cfg.layout === 'row')}${chip('data-y', 'stack', 'Alt alta', cfg.layout === 'stack')}</div>
                    <div style="margin:4px 0 8px">Üst renk <input type="color" data-k="c1" value="${cfg.c1}"> Alt renk <input type="color" data-k="c2" value="${cfg.c2}"></div>
                    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px">
                    ${range('t', 'Kalınlık', -8, 24)}${range('h', 'Uzunluk', 90, 460)}${range('w', 'Genişlik', 60, 240)}${range('gap', 'Rakam arası', 2, 60)}
                    ${range('o1', 'Üst opaklık', 0, 100)}${range('o2', 'Alt opaklık', 0, 100)}${range('b1', 'Üst bulanıklık', 0, 30)}${range('b2', 'Alt bulanıklık', 0, 30)}${range('bg', 'Arka plan bulanıklığı', 0, 40)}</div>
                    <div style="margin-top:10px">${chip('data-x', 1, 'Tamam', true)}</div>`;
                el.scrollTop = top;
            };
            const update = () => { save(); repaint(); };
            const close = () => {
                api.editing = false; el.remove();
                overlay.style.justifyContent = 'center';
                overlay.style.removeProperty('--lc-max');
                overlay.querySelector('#lc-open').hidden = false;
            };
            el.addEventListener('input', e => { const k = e.target.dataset.k; if (k) { cfg[k] = e.target.value; update(); } });
            el.addEventListener('click', e => {
                e.stopPropagation();
                const d = e.target.dataset;
                if (d.x) return close();
                if (d.p) cfg = Object.assign({}, BASE, PRESETS[d.p]);
                else if (d.l) cfg.look = d.l;
                else if (d.y) cfg.layout = d.y;
                else if (d.f) cfg.font = d.f;
                else return;
                update(); draw();
            });
            el.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); });
            overlay.style.justifyContent = 'flex-start';
            overlay.style.setProperty('--lc-max', '40vh');
            overlay.querySelector('#lc-open').hidden = true;
            draw();
            overlay.appendChild(el);
        }
    };
})();
