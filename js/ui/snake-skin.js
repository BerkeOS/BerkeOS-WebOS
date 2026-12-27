const SnakeSkin = (function () {
    'use strict';
    const KEY = 'berkeos_snake_skin';
    const DEF = { on: false, design: 'twin', color: 'amethyst', scale: 'diamond', size: 100, rail: true, anim: true };
    const MOTION = '<style>' + '.sk-tw{animation:sk-tw 3s ease-in-out infinite}.sk-pulse{animation:sk-tw 6s ease-in-out infinite}' + '.sk-bob{animation:sk-bob 4s ease-in-out infinite}.sk-sway{animation:sk-bob 5s ease-in-out infinite}' + '.sk-rise{animation:sk-rise 5s linear infinite}.sk-fall{animation:sk-fall 6s linear infinite}' + '.sk-flow{animation:sk-flow 3s linear infinite}.sk-run{animation:sk-run 1.6s linear infinite}' + '.sk-fly{animation:sk-fly 9s ease-in-out infinite}.sk-comet{animation:sk-comet 7s linear infinite}' + '.sk-tail{transform-origin:9px -3px;animation:sk-tail 2.4s ease-in-out infinite}' + '@keyframes sk-tw{50%{opacity:.35}}@keyframes sk-bob{50%{transform:translateY(-4px)}}' + '@keyframes sk-rise{from{transform:translateY(6px);opacity:0}30%{opacity:1}to{transform:translateY(-14px);opacity:0}}' + '@keyframes sk-fall{from{transform:translate(0,-18px);opacity:0}20%{opacity:1}to{transform:translate(16px,18px);opacity:0}}' + '@keyframes sk-flow{to{stroke-dashoffset:-66}}@keyframes sk-run{to{stroke-dashoffset:-40}}' + '@keyframes sk-fly{50%{transform:translate(70px,-4px)}}' + '@keyframes sk-comet{from{transform:translate(-60px,-16px);opacity:0}15%{opacity:1}40%,to{transform:translate(70px,19px);opacity:0}}' + '@keyframes sk-tail{50%{transform:rotate(14deg)}}' + '.sk-wig{animation:sk-wig 2.2s ease-in-out infinite}.sk-swim{animation:sk-swim 4.5s ease-in-out infinite}.sk-flame{transform-box:fill-box;transform-origin:50% 100%;animation:sk-flame .9s ease-in-out infinite}.sk-wing{transform-origin:4px 4px;animation:sk-wing 1.6s ease-in-out infinite}.sk-grid{animation:sk-grid 2.4s linear infinite}' + '@keyframes sk-wig{50%{transform:translateX(3px)}}@keyframes sk-swim{50%{transform:translateY(-10px) scale(.94,1.08)}}@keyframes sk-flame{50%{transform:scale(.85,1.3) skewX(7deg)}}@keyframes sk-wing{50%{transform:rotate(16deg) scaleY(.75)}}@keyframes sk-grid{from{transform:translateY(0);opacity:0}to{transform:translateY(24px);opacity:1}}' + '.sk-sail{animation:sk-sail 14s ease-in-out infinite alternate}.sk-flap{animation:sk-flap .8s ease-in-out infinite}@keyframes sk-sail{from{transform:translateX(-90px)}to{transform:translateX(90px)}}@keyframes sk-flap{50%{transform:scaleY(.2)}}' + '@media (prefers-reduced-motion:reduce){[class^="sk-"]{animation:none!important}}</style>';
    const STYLES = ['berke', 'bar2', 'win11'];
    const DESIGNS = ['twin', 'duel', 'single', 'helix', 'crown', 'orb'];
    const SNAKES = DESIGNS.slice();
    DESIGNS.push(...Object.keys(SkinScenes.scenes));
    const SCALES = ['diamond', 'round', 'armor'];
    const COLORS = {
        amethyst: ['#07040f', '#241640', '#8d7bb8', '#b44cff'],
        emerald: ['#020d08', '#0c3b27', '#6fbf95', '#2dff9a'],
        ember: ['#100302', '#47100a', '#c9785c', '#ff6a1a'],
        frost: ['#06111c', '#2b5272', '#e2f6ff', '#56d8ff'],
        gold: ['#170f02', '#6b4a0e', '#ffe7a3', '#ffc21f'],
        crimson: ['#050506', '#1b1b22', '#777783', '#ff1f4b'],
        venom: ['#080d01', '#2c3d05', '#b7cf52', '#d4ff00'],
        bone: ['#3a3428', '#a99d82', '#fff8e6', '#ff8a3d'],
        blossom: ['#1a0a10', '#5a2b3a', '#ffe3ec', '#ff8fb4']
    };
    const L = {
        tr: { title: 'Altbar Kaplaması', anim: 'Animasyon', desc: 'Altbarın üstüne takılan süs; altbarın rengine dokunmaz.', on: 'Kaplamayı aç', design: 'Tasarım', color: 'Renk', scale: 'Pul dokusu', size: 'Boyut', rail: 'Metal montaj rayı', twin: 'İkiz Muhafız', duel: 'Düello', single: 'Uzun Engerek', helix: 'Sarmal', crown: 'Taçlı Baş', orb: 'İnci Bekçileri', diamond: 'Baklava', round: 'Yuvarlak', armor: 'Zırh', amethyst: 'Ametist', emerald: 'Zümrüt', ember: 'Kor', frost: 'Buz', gold: 'Altın', crimson: 'Kızıl Göz', venom: 'Zehir', bone: 'Fildişi', blossom: 'Pembe' },
        en: { title: 'Taskbar Skin', anim: 'Animation', desc: 'An ornament mounted on the taskbar; taskbar colors stay as they are.', on: 'Enable skin', design: 'Design', color: 'Color', scale: 'Scale texture', size: 'Size', rail: 'Metal mounting rail', twin: 'Twin Guards', duel: 'Duel', single: 'Long Viper', helix: 'Helix', crown: 'Crowned Head', orb: 'Pearl Keepers', diamond: 'Diamond', round: 'Round', armor: 'Armor', amethyst: 'Amethyst', emerald: 'Emerald', ember: 'Ember', frost: 'Frost', gold: 'Gold', crimson: 'Crimson Eye', venom: 'Venom', bone: 'Ivory', blossom: 'Blossom' },
        de: { title: 'Taskleisten-Skin', anim: 'Animation', desc: 'Ein Schmuck auf der Taskleiste; deren Farben bleiben unverändert.', on: 'Skin aktivieren', design: 'Design', color: 'Farbe', scale: 'Schuppenmuster', size: 'Größe', rail: 'Metall-Montageschiene', twin: 'Zwillingswächter', duel: 'Duell', single: 'Lange Viper', helix: 'Helix', crown: 'Gekröntes Haupt', orb: 'Perlenhüter', diamond: 'Raute', round: 'Rund', armor: 'Panzer', amethyst: 'Amethyst', emerald: 'Smaragd', ember: 'Glut', frost: 'Frost', gold: 'Gold', crimson: 'Rotauge', venom: 'Gift', bone: 'Elfenbein', blossom: 'Blütenrosa' },
        fr: { title: 'Habillage de la barre', anim: 'Animation', desc: 'Un ornement posé sur la barre des tâches, sans modifier ses couleurs.', on: 'Activer l’habillage', design: 'Motif', color: 'Couleur', scale: 'Texture des écailles', size: 'Taille', rail: 'Rail métallique', twin: 'Gardiens jumeaux', duel: 'Duel', single: 'Longue vipère', helix: 'Hélice', crown: 'Tête couronnée', orb: 'Gardiens de la perle', diamond: 'Losange', round: 'Rond', armor: 'Armure', amethyst: 'Améthyste', emerald: 'Émeraude', ember: 'Braise', frost: 'Givre', gold: 'Or', crimson: 'Œil cramoisi', venom: 'Venin', bone: 'Ivoire', blossom: 'Rose' }
    };
    Object.keys(L).forEach(k => Object.assign(L[k], SkinScenes.names[k]));
    let cfg = Object.assign({}, DEF), layer = null, last = '', uid = 0;
    try { Object.assign(cfg, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
    if (!DESIGNS.includes(cfg.design)) cfg.design = DEF.design;
    if (!COLORS[cfg.color]) cfg.color = DEF.color;
    if (!SCALES.includes(cfg.scale)) cfg.scale = DEF.scale;
    cfg.size = Math.max(70, Math.min(150, +cfg.size || 100));
    const t = k => (L[(window.appLocale ? window.appLocale() : 'tr').slice(0, 2)] || L.en)[k];
    const n = v => Math.round(v * 10) / 10;

    function body(id, x0, x1, base, amp, r, phase, waves) {
        const len = Math.abs(x1 - x0), steps = Math.max(24, Math.round(len / 5)), pts = [];
        for (let i = 0; i <= steps; i++) {
            const u = i / steps;
            const ease = Math.min(1, (1 - u) * 5);
            pts.push([x0 + (x1 - x0) * u, base - r - amp * ease * (0.5 + 0.5 * Math.sin(u * waves * 6.283 + phase)), r * (0.12 + 0.88 * Math.min(1, u * 2.6))]);
        }
        const line = (k, from) => pts.slice(from || 0).map(p => n(p[0]) + ' ' + n(p[1] + p[2] * k)).join(' L');
        const d = 'M' + line(-1) + ' L' + pts.slice().reverse().map(p => n(p[0]) + ' ' + n(p[1] + p[2])).join(' L') + 'Z';
        const end = pts[pts.length - 1];
        return {
            end,
            svg: `<path d="${d}" fill="url(#${id}b)" stroke="url(#${id}e)" stroke-width="1.2"/><path d="${d}" fill="url(#${id}s)"/><path d="${d}" fill="url(#${id}v)"/>` +
                `<path d="M${line(-0.62, 3)}" fill="none" stroke="#fff" stroke-opacity=".38" stroke-width="${n(r * 0.14)}" stroke-linecap="round"/>` +
                `<path class="sk-pulse" d="M${line(0.55, Math.round(steps * 0.12))}" fill="none" stroke="url(#${id}g)" stroke-width="${n(r * 0.3)}" stroke-linecap="round" filter="url(#${id}f)"/>`
        };
    }

    function head(id, x, y, r, dir, c) {
        const k = r / 6.6;
        return `<g transform="translate(${n(x)} ${n(y - 11 * k + r)}) scale(${n(dir * k)} ${n(k)})">` +
            `<path d="M-6 -10C3 -16 14 -12 24 -5Q31 -2 30 1L18 3L27 5Q17 12 5 10L-5 9Q-13 0 -6 -10Z" fill="url(#${id}b)" stroke="${c[2]}" stroke-width="1.1"/>` +
            `<path d="M-4 2Q8 6 20 2M0 -6q5 3 3 9m4-11q5 3 3 9" fill="none" stroke="${c[2]}" stroke-opacity=".6" stroke-width=".8"/>` +
            `<path d="M-2 -10L-13 -17L5 -13ZM5 -12L-1 -20L13 -10Z" fill="${c[2]}"/>` +
            `<path d="M29 1L18 3L27 5" fill="none" stroke="${c[0]}" stroke-width="1.6"/><path d="M23 3l-2 5-1-5z" fill="#fff"/>` +
            `<path d="M30 1q6 2 9-2m-9 2q6 1 9 5" fill="none" stroke="${c[3]}" stroke-width="1.1" stroke-linecap="round"/>` +
            `<path d="M7 -8Q14 -10 18 -4Q11 -3 7 -8Z" fill="${c[3]}" filter="url(#${id}f)"/><path d="M13 -8.4l1 4.6" stroke="${c[0]}" stroke-width="1.3"/>` +
            `<path d="M4 -10L20 -5" stroke="${c[2]}" stroke-width="1.6" stroke-linecap="round"/></g>`;
    }

    function emblem(id, x, H, c) {
        const k = H / 30;
        return `<g transform="translate(${n(x)} ${n(H)}) scale(${n(k)})">` +
            `<path d="M-46 0L-30 -12L-20 -9L-24 -30L-9 -18L0 -23L9 -18L24 -30L20 -9L30 -12L46 0Z" fill="url(#${id}b)" stroke="url(#${id}e)" stroke-width="1.2"/>` +
            `<path d="M-9 -18L0 -23L9 -18L7 -6L0 0L-7 -6Z" fill="${c[1]}" stroke="${c[2]}" stroke-width=".8"/>` +
            `<path d="M-14 -14L-3 -9L-10 -8ZM14 -14L3 -9L10 -8Z" fill="${c[3]}" filter="url(#${id}f)"/>` +
            `<path d="M0 -21V-12M-3 -3l1 3M3 -3l-1 3" stroke="${c[2]}" stroke-width="1"/></g>`;
    }

    function art(W, H, o) {
        const c = COLORS[o.color], id = 'sk' + (++uid), r = H * 0.235, amp = H * 0.29, base = H - (o.rail ? H * 0.14 : 0);
        const s = Math.max(6, r * 0.8), mid = W / 2, waves = len => Math.max(1, len / (H * 5.5));
        const h = n(s / 2), q = n(s / 4), w = n(s);
        const one = (x, y) => o.scale === 'round' ? `<circle cx="${n(x)}" cy="${n(y)}" r="${n(s * 0.48)}"/>`
            : o.scale === 'armor' ? `<path d="M${n(x - s / 2)} ${n(y - s * 0.45)}H${n(x + s * 0.2)}L${n(x + s / 2)} ${n(y)}L${n(x + s * 0.2)} ${n(y + s * 0.45)}H${n(x - s / 2)}Z"/>`
            : `<path d="M${n(x - s * 0.55)} ${n(y)}Q${n(x)} ${n(y - s * 0.7)} ${n(x + s * 0.55)} ${n(y)}Q${n(x)} ${n(y + s * 0.7)} ${n(x - s * 0.55)} ${n(y)}Z"/>`;
        const tex = one(h, q) + one(0, s * 0.75) + one(w, s * 0.75);
        const defs = `<defs><linearGradient id="${id}v" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".12"/><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient><linearGradient id="${id}p" x1="1" y1="0" x2="0" y2="0"><stop stop-color="${c[2]}" stop-opacity=".75"/><stop offset=".55" stop-color="${c[2]}" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient><linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c[2]}"/><stop offset=".35" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[0]}"/></linearGradient>` +
            `<linearGradient id="${id}e" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${n(W / 4)}" y2="0" spreadMethod="reflect"><stop stop-color="${c[2]}"/><stop offset="1" stop-color="${c[3]}"/></linearGradient>` +
            `<linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${n(H * 4)}" y2="0" spreadMethod="reflect"><stop stop-color="${c[3]}" stop-opacity="0"/><stop offset=".6" stop-color="${c[3]}"/><stop offset="1" stop-color="${c[3]}" stop-opacity="0"/></linearGradient>` +
            `<pattern id="${id}s" width="${n(s)}" height="${n(s)}" patternUnits="userSpaceOnUse"><g fill="url(#${id}p)" stroke="${c[0]}" stroke-width="1">${tex}</g></pattern>` +
            `<filter id="${id}f" x="-30%" y="-200%" width="160%" height="500%"><feGaussianBlur stdDeviation="1.6" result="a"/><feMerge><feMergeNode in="a"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`;
        let out = '';
        if (o.rail) {
            const y = H - H * 0.17, e = H * 0.5;
            out += `<path d="M2 ${H}L${n(e)} ${n(y)}H${n(W - e)}L${n(W - 2)} ${H}Z" fill="url(#${id}b)" stroke="url(#${id}e)" stroke-width="1"/>`;
            [0.14, 0.32, 0.68, 0.86].forEach(p => { out += `<path d="M${n(W * p - e)} ${H}l${n(e * 0.5)} ${n(-H * 0.26)}h${n(e)}l${n(e * 0.5)} ${n(H * 0.26)}Z" fill="${c[1]}" stroke="${c[2]}" stroke-width=".8"/><circle cx="${n(W * p)}" cy="${n(H - H * 0.13)}" r="${n(H * 0.045)}" fill="${c[3]}"/>`; });
        }
        const scene = SkinScenes.scenes[o.design];
        const snake = (x0, x1, phase, rr, a) => {
            const b = body(id, x0, x1, base, a === undefined ? amp : a, rr || r, phase, waves(Math.abs(x1 - x0)));
            return b.svg + head(id, b.end[0], b.end[1], rr || r, x1 > x0 ? 1 : -1, c);
        };
        const gap = H * 1.55, reach = r * 6.2, edge = 4;
        if (scene) out = scene(W, H, base, c) + out;
        else if (o.design === 'single') out += snake(edge, W - reach - edge, 0);
        else if (o.design === 'helix') out += snake(edge, W - reach - edge, 0, r * 0.82) + snake(W - edge, reach + edge, 3.14, r * 0.82);
        else if (o.design === 'duel') out += snake(edge, mid - reach - 5, 1) + snake(W - edge, mid + reach + 5, 1);
        else if (o.design === 'crown') out += snake(mid - gap * 0.4, edge + reach, 4) + snake(mid + gap * 0.4, W - edge - reach, 4) + emblem(id, mid, H, c);
        else if (o.design === 'orb') {
            out += snake(edge, mid - reach - H * 0.45, 2) + snake(W - edge, mid + reach + H * 0.45, 2);
            out += `<circle cx="${n(mid)}" cy="${n(base - H * 0.3)}" r="${n(H * 0.27)}" fill="${c[3]}" filter="url(#${id}f)"/><circle cx="${n(mid - H * 0.08)}" cy="${n(base - H * 0.39)}" r="${n(H * 0.08)}" fill="#fff" opacity=".85"/><path d="M${n(mid - H * 0.45)} ${n(base)}q${n(H * 0.45)} ${n(-H * 0.22)} ${n(H * 0.9)} 0" fill="none" stroke="${c[2]}" stroke-width="2"/>`;
        } else out += snake(edge, mid - gap - reach * 0.3, 0) + snake(W - edge, mid + gap + reach * 0.3, 0) + emblem(id, mid, H, c);
        return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="display:block;overflow:visible;filter:drop-shadow(0 2px 2px rgba(0,0,0,.85))">${o.anim ? MOTION : ''}${defs}${out}</svg>`;
    }

    function currentStyle() {
        const b = document.body.classList;
        if (b.contains('dock-apple')) return '';
        let v = 'berke';
        try { v = localStorage.getItem('berkeos_taskbar_style') || 'berke'; } catch (e) {}
        return STYLES.includes(v) ? v : '';
    }

    function powerMode() {
        try { return (typeof PowerModes !== 'undefined' && PowerModes.current) || localStorage.getItem('berkeos_power_mode') || 'performance'; } catch (e) { return 'performance'; }
    }
    const animOn = () => cfg.anim && powerMode() === 'performance';

    function update() {
        const bar = document.getElementById('taskbar');
        const style = currentStyle();
        if (!bar || !cfg.on || powerMode() === 'saver' || !style || !bar.offsetWidth || bar.offsetHeight > bar.offsetWidth) {
            if (layer) layer.remove();
            last = '';
            return;
        }
        let left = 0, width = bar.offsetWidth, inset = 0, height = bar.offsetHeight;
        if (style === 'bar2') {
            const pills = Array.from(bar.querySelectorAll('.b2-pill, .b2-circle, .taskbar-tray')).filter(el => el.offsetWidth && !el.parentElement.closest('.b2-pill'));
            if (pills.length) {
                const boxes = pills.map(el => el.getBoundingClientRect()), own = bar.getBoundingClientRect(), z = own.width / bar.offsetWidth || 1;
                left = (Math.min(...boxes.map(b => b.left)) - own.left) / z;
                width = (Math.max(...boxes.map(b => b.right)) - own.left) / z - left;
                inset = (Math.min(...boxes.map(b => b.top)) - own.top) / z;
                height = boxes[0].height / z;
            }
        }
        const rect = bar.getBoundingClientRect(), flip = rect.top < window.innerHeight / 3;
        const W = Math.round(width), H = Math.round(Math.max(18, Math.min(64, height * 0.85)) * cfg.size / 100);
        const sig = [W, H, Math.round(left), Math.round(inset), flip, cfg.design, cfg.color, cfg.scale, cfg.rail, animOn()].join();
        if (!layer) {
            layer = document.createElement('div');
            layer.id = 'snake-skin';
            layer.setAttribute('aria-hidden', 'true');
        }
        if (sig === last && layer.parentElement === bar) return;
        last = sig;
        const y = flip ? `top:${Math.round(bar.offsetHeight - 1)}px;transform:scaleY(-1)` : `top:${Math.round(inset - H - bar.clientTop + 1)}px`;
        layer.style.cssText = `position:absolute;left:${Math.round(left)}px;width:${W}px;height:${H}px;pointer-events:none;z-index:0;margin:0;padding:0;${y}`;
        layer.innerHTML = art(W, H, Object.assign({}, cfg, { anim: animOn() }));
        if (layer.parentElement !== bar) bar.appendChild(layer);
    }

    function set(patch) {
        Object.assign(cfg, patch);
        try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {}
        update();
    }

    function renderSettings() {
        const btn = (k, v, inner) => `<button type="button" data-sk="${k}" data-v="${v}" aria-pressed="${cfg[k] === v}" style="cursor:pointer;color:inherit;padding:8px;border-radius:10px;background:rgba(127,127,127,.12);border:2px solid ${cfg[k] === v ? COLORS[cfg.color][3] : 'transparent'};font-size:12px;">${inner}</button>`;
        const head2 = k => `<div style="font-size:12px;margin:12px 0 6px;">${t(k)}</div>`;
        const check = k => `<label style="display:flex;gap:8px;align-items:center;margin-top:10px;font-size:12.5px;cursor:pointer;"><input type="checkbox" data-sk="${k}" ${cfg[k] ? 'checked' : ''}>${t(k)}</label>`;
        let h = `<div style="font-size:13px;font-weight:600;">${t('title')}</div><div style="font-size:11.5px;opacity:.7;">${t('desc')}</div>${check('on')}`;
        if (cfg.on) {
            h += head2('design') + `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px;">${DESIGNS.map(d => btn('design', d, `<div style="overflow:hidden;padding:6px 0;background:#0c0c14;border-radius:6px;">${art(230, 36, Object.assign({}, cfg, { design: d, anim: animOn() }))}</div><div style="margin-top:4px;">${t(d)}</div>`)).join('')}</div>`;
            h += head2('color') + `<div style="display:flex;flex-wrap:wrap;gap:6px;">${Object.keys(COLORS).map(k => btn('color', k, `<span style="display:inline-block;width:12px;height:12px;border-radius:50%;margin-right:6px;background:linear-gradient(135deg,${COLORS[k][3]},${COLORS[k][1]});"></span>${t(k)}`)).join('')}</div>`;
            if (SNAKES.includes(cfg.design)) h += head2('scale') + `<div style="display:flex;flex-wrap:wrap;gap:6px;">${SCALES.map(k => btn('scale', k, t(k))).join('')}</div>`;
            h += head2('size') + `<input type="range" data-sk="size" min="70" max="150" step="5" value="${cfg.size}" aria-label="${t('size')}" style="width:100%;">` + check('rail') + check('anim');
        }
        return `<div id="snake-skin-settings" style="margin-top:14px;">${h}</div>`;
    }

    function wireSettings() {
        const root = document.getElementById('snake-skin-settings');
        if (!root) return;
        const redraw = () => { root.outerHTML = renderSettings(); wireSettings(); };
        root.querySelectorAll('button[data-sk]').forEach(el => el.addEventListener('click', () => { set({ [el.dataset.sk]: el.dataset.v }); redraw(); }));
        root.querySelectorAll('input[type="checkbox"][data-sk]').forEach(el => el.addEventListener('change', () => { set({ [el.dataset.sk]: el.checked }); redraw(); }));
        root.querySelectorAll('input[type="range"][data-sk]').forEach(el => el.addEventListener('input', () => set({ size: +el.value })));
    }

    setInterval(() => { if (cfg.on || layer) update(); }, 400);
    window.addEventListener('resize', update);
    document.addEventListener('berkeos:powermode', update);
    return { renderSettings, wireSettings, update, art };
})();
