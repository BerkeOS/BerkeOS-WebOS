const SkinScenes = (function () {
    'use strict';
    const n = v => Math.round(v * 10) / 10;
    const rnd = i => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
    const each = (W, step, fn) => { let s = ''; for (let i = 0, x = step / 2; x < W; i++, x += step) s += fn(x, i); return s; };
    const P = (d, fill, extra) => `<path d="${d}" fill="${fill}" ${extra || ''}/>`;
    const C = (x, y, r, fill, extra) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}" ${extra || ''}/>`;
    const L = (d, col, w, extra) => P(d, 'none', `stroke="${col}" stroke-width="${n(w)}" stroke-linecap="round" stroke-linejoin="round" ${extra || ''}`);
    const at = (x, y, s, body) => `<g transform="translate(${n(x)} ${n(y)}) scale(${n(s * 100) / 100})">${body}</g>`;
    const wave = (W, y, a, len, ph) => { let d = 'M0 ' + n(y + a * Math.sin(ph)); for (let x = 6; x <= W + 5; x += 6) d += `L${Math.min(x, W)} ${n(y + a * Math.sin(Math.min(x, W) / len * 6.283 + ph))}`; return d; };

    let uid = 0;
    const A = (cls, body, delay) => `<g class="sk-${cls}" style="animation-delay:${n(-(delay || 0))}s">${body}</g>`;
    function kit(W, H, c) {
        const id = 'sc' + (++uid);
        const grad = (k, stops, x2, y2) => `<linearGradient id="${id}${k}" x1="0" y1="0" x2="${x2 || 0}" y2="${y2 === undefined ? 1 : y2}">${stops.map(s => `<stop offset="${s[0]}" stop-color="${s[1]}" stop-opacity="${s[2] === undefined ? 1 : s[2]}"/>`).join('')}</linearGradient>`;
        const defs = '<defs>' + grad('body', [[0, c[2]], [0.3, c[1]], [1, c[0]]]) + grad('side', [[0, c[2]], [0.5, c[3]], [1, c[0]]], 1, 0) +
            grad('fade', [[0, c[3], 0], [0.6, c[3], 0.45], [1, c[3], 0]]) + grad('mist', [[0, c[3], 0], [1, c[3], 0.4]]) +
            `<radialGradient id="${id}orb" cx=".35" cy=".3" r=".8"><stop stop-color="${c[2]}"/><stop offset=".45" stop-color="${c[3]}"/><stop offset="1" stop-color="${c[0]}"/></radialGradient>` +
            `<radialGradient id="${id}halo"><stop stop-color="${c[3]}" stop-opacity=".65"/><stop offset="1" stop-color="${c[3]}" stop-opacity="0"/></radialGradient>` +
            `<filter id="${id}g" filterUnits="userSpaceOnUse" x="-60" y="-100" width="${W + 120}" height="${H + 200}"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`;
        return { defs, u: k => `url(#${id}${k})`, glow: body => `<g filter="url(#${id}g)">${body}</g>` };
    }
    const star = (x, y, r, col) => P(`M${n(x)} ${n(y - r)}Q${n(x)} ${n(y)} ${n(x + r)} ${n(y)}Q${n(x)} ${n(y)} ${n(x)} ${n(y + r)}Q${n(x)} ${n(y)} ${n(x - r)} ${n(y)}Q${n(x)} ${n(y)} ${n(x)} ${n(y - r)}Z`, col);
    const mist = (W, H, B, k) => P(`M0 ${n(B - H * 0.4)}H${W}V${B}H0Z`, k.u('mist'));

    const scenes = {
        city(W, H, B, c, k) {
            const layer = (step, max, seed, far) => each(W, H * step, (x, i) => {
                const r = rnd(i + seed), h = H * (0.25 + r * max), w = H * (step * 0.72), l = x - w / 2, t = B - h;
                const top = r > 0.66 ? `V${n(t + 5)}l${n(w * 0.25)} -5h${n(w * 0.5)}l${n(w * 0.25)} 5` : `V${n(t)}h${n(w)}`;
                let s = P(`M${n(l)} ${n(B)}${top}V${n(B)}Z`, far ? c[1] : k.u('body'), far ? 'opacity=".45"' : `stroke="${c[2]}" stroke-opacity=".45" stroke-width=".7"`);
                if (far) return s;
                let lit = '';
                for (let y = t + 7, j = 0; y < B - 4; y += 5) for (let q = l + 3; q < l + w - 3; q += 4.5, j++) if (rnd(i * 31 + j) > 0.62) lit += P(`M${n(q)} ${n(y)}h2v2.6h-2z`, rnd(j + i) > 0.75 ? c[2] : c[3]);
                if (r > 0.8) lit += L(`M${n(x)} ${n(t)}v${n(-H * 0.2)}`, c[2], 0.8) + C(x, t - H * 0.2, 1.7, c[3]);
                return s + A('tw', k.glow(lit), rnd(i) * 4);
            });
            const mx = W * 0.8, my = B - H * 1.02;
            return A('pulse', C(mx, my, H * 0.55, k.u('halo'))) + C(mx, my, H * 0.2, k.u('orb')) + layer(0.3, 0.95, 70, true) + layer(0.52, 0.72, 3) + mist(W, H, B, k) + k.glow(L(`M4 ${n(B - 2)}L${W - 4} ${n(B - 2.5)}`, c[3], 1.5));
        },
        ocean(W, H, B, c, k) {
            const whale = C(10, -12, 50, k.u('halo'), 'opacity=".5"') + P('M-42 -2C-40 -24 0 -32 22 -14Q32 -7 40 -18Q36 -27 24 -30Q40 -33 45 -23Q52 -35 68 -30Q55 -26 52 -17Q45 3 24 6Q-10 16 -42 -2Z', k.u('body'), `stroke="${c[2]}" stroke-width="1.2"`) +
                P('M-41 0Q-16 14 22 5Q0 3 -16 -3Z', c[2], 'opacity=".75"') + L('M-34 4Q-18 9 -2 8M-28 1Q-12 5 4 4', c[1], 0.8) + P('M-6 1Q2 16 14 15Q8 9 8 1Z', c[1], `stroke="${c[2]}"`) + C(-27, -8, 2.6, c[0]) + C(-27.8, -8.8, 0.9, '#fff') + k.glow(L('M-18 -27q-3 -12 -14 -11m14 11q2 -14 13 -13m-13 13v-15', c[3], 1.8));
            const sea = (y, a, len, ph, op) => { const d = wave(W, y, a, len, ph); return P(d + `V${B}H0Z`, k.u('body'), `opacity="${op}"`) + k.glow(L(d, c[3], 1.3, 'class="sk-flow" stroke-dasharray="60 6"')) + L(wave(W, y + 3.5, a, len, ph + 0.25), c[2], 0.8, `opacity=".5" stroke-dasharray="14 22"`); };
            return each(W, H * 0.6, (x, i) => C(x, B - H * (0.35 + rnd(i) * 0.7), 0.8 + rnd(i + 3) * 2, 'none', `stroke="${c[2]}" stroke-opacity=".55"`)).replace(/<circle[^>]*>/g, m => A('rise', m, rnd(m.length + m.charCodeAt(12)) * 5)) +
                sea(B - H * 0.48, H * 0.14, H * 2.6, 0, 0.55) + A('bob', at(W * 0.22, B - H * 0.42, H / 58, whale)) + A('bob', at(W * 0.74, B - H * 0.34, H / 78, `<g transform="scale(-1 1)">${whale}</g>`), 2) + sea(B - H * 0.27, H * 0.11, H * 1.7, 2, 0.85) + sea(B - H * 0.11, H * 0.06, H * 1.1, 4, 1);
        },
        sakura(W, H, B, c, k) {
            const petal = 'M0 0C-7 -3 -7 -11 -2.5 -11L0 -8.5L2.5 -11C7 -11 7 -3 0 0Z';
            const flower = (x, y, r, rot) => at(x, y, r / 10, `<g transform="rotate(${n(rot)})">` + [0, 72, 144, 216, 288].map(a => `<g transform="rotate(${a})">` + P(petal, k.u('body'), `stroke="${c[3]}" stroke-width=".6"`) + L('M0 -2V-6', c[3], 0.6) + '</g>').join('') + [0, 60, 120, 180, 240, 300].map(a => `<g transform="rotate(${a + 20})">` + L('M0 0V-4.5', c[3], 0.5) + C(0, -4.8, 0.8, '#ffd76a') + '</g>').join('') + C(0, 0, 1.4, c[3]) + '</g>');
            const y = x => B - H * 0.42 - H * 0.18 * Math.sin(x / (H * 2.2));
            let d = `M0 ${n(y(0))}`;
            for (let x = 8; x <= W; x += 8) d += `L${x} ${n(y(x) + rnd(x) * 2)}`;
            const bark = L(d, '#2a1612', H * 0.13) + L(d, '#6b3f33', H * 0.07) + L(d, '#b98a74', 0.8, 'opacity=".7" stroke-dasharray="9 13"');
            return bark + each(W, H * 0.9, (x, i) => {
                const ty = y(x) + (i % 2 ? 1 : -1) * H * (0.12 + rnd(i) * 0.18), x0 = x - H * 0.35;
                return L(`M${n(x0)} ${n(y(x0))}Q${n(x - H * 0.1)} ${n(y(x))} ${n(x)} ${n(ty)}`, '#5a342b', H * 0.04) + C(x, ty, H * 0.34, k.u('halo'), 'opacity=".45"') +
                    flower(x - H * 0.2, ty + H * 0.07, H * 0.14, i * 40) + A('sway', flower(x, ty, H * (0.22 + rnd(i + 5) * 0.06), i * 23), i * 0.7) + C(x + H * 0.22, ty - H * 0.08, H * 0.045, c[3]) + C(x + H * 0.29, ty - H * 0.02, H * 0.032, c[2]) +
                    A('fall', P(petal, c[2], `opacity=".75" transform="translate(${n(x + H * 0.45)} ${n(B - H * rnd(i + 2) * 0.55)}) rotate(${n(rnd(i) * 360)}) scale(${n(H / 90)})"`), rnd(i) * 5);
            });
        },
        circuit(W, H, B, c, k) {
            const board = `<path d="M0 ${n(B - H * 0.2)}H${W}V${B}H0Z" fill="${k.u('body')}" opacity=".8"/>`;
            return board + each(W, H * 1.7, (x, i) => {
                let dim = '', lit = '';
                for (let q = 0; q < 5; q++) {
                    const sx = x - H * 0.8 + q * H * 0.34, h = H * (0.25 + rnd(i * 5 + q) * 0.65), dx = H * 0.18 * (rnd(i + q * 7) > 0.5 ? 1 : -1);
                    const d = `M${n(sx)} ${n(B)}v${n(-h * 0.45)}l${n(dx)} ${n(-h * 0.25)}v${n(-h * 0.3)}`;
                    dim += L(d, c[1], 3.2);
                    lit += L(d, c[3], 1) + C(sx + dx, B - h, 2.6, c[0], `stroke="${c[3]}" stroke-width="1.2"`) + L(d, c[2], 1.8, `class="sk-run" stroke-dasharray="3 37" style="animation-delay:${n(-rnd(q + i) * 2)}s"`);
                }
                const s = H * 0.66, l = x - s / 2, t = B - H * 0.8;
                const pins = [0.2, 0.4, 0.6, 0.8].map(f => L(`M${n(l + s * f)} ${n(t - 4)}v4M${n(l - 4)} ${n(t + s * f * 0.8)}h4M${n(l + s)} ${n(t + s * f * 0.8)}h4`, c[2], 1.6)).join('');
                const chip = pins + `<rect x="${n(l)}" y="${n(t)}" width="${n(s)}" height="${n(s * 0.8)}" rx="3" fill="${k.u('body')}" stroke="${c[2]}"/>` + `<rect x="${n(x - s * 0.22)}" y="${n(t + s * 0.18)}" width="${n(s * 0.44)}" height="${n(s * 0.44)}" rx="2" fill="${k.u('orb')}"/>`;
                return dim + k.glow(lit) + (i % 2 ? k.glow(chip) : '');
            });
        },
        aurora(W, H, B, c, k) {
            const curtain = (y, ph, op) => { let s = ''; for (let x = 0; x < W; x += 7) { const yy = y + H * 0.18 * Math.sin(x / (H * 1.6) + ph) + H * 0.07 * Math.sin(x / 23 + ph); s += `<rect class="sk-tw" style="animation-delay:${n(-x / 90)}s" x="${x}" y="${n(yy - H * 0.55)}" width="7.5" height="${n(H * (0.55 + rnd(x) * 0.3))}" fill="${k.u('fade')}" opacity="${n(op * (0.6 + rnd(x + 1) * 0.4))}"/>`; } return s; };
            const range = (step, lo, seed, op) => each(W + H, H * step, (x, i) => {
                const h = H * (lo + rnd(i + seed) * 0.35), w = H * step * 0.8, t = B - h;
                return `<g opacity="${op}">` + P(`M${n(x - w)} ${B}L${n(x - w * 0.45)} ${n(B - h * 0.55)}L${n(x - w * 0.3)} ${n(B - h * 0.6)}L${n(x)} ${n(t)}L${n(x + w * 0.4)} ${n(B - h * 0.5)}L${n(x + w)} ${B}Z`, k.u('body')) +
                    P(`M${n(x)} ${n(t)}L${n(x + w * 0.4)} ${n(B - h * 0.5)}L${n(x + w)} ${B}H${n(x + w * 0.2)}Z`, c[0], 'opacity=".65"') +
                    P(`M${n(x)} ${n(t)}L${n(x - w * 0.28)} ${n(t + h * 0.36)}l${n(w * 0.14)} ${n(-h * 0.06)}l${n(w * 0.08)} ${n(h * 0.14)}l${n(w * 0.1)} ${n(-h * 0.12)}l${n(w * 0.18)} ${n(h * 0.08)}Z`, '#f4fbff') + '</g>';
            });
            const pines = each(W, H * 0.3, (x, i) => { const h = H * (0.14 + rnd(i + 40) * 0.24) * (rnd(i + 2) > 0.25 ? 1 : 0); let d = ''; for (let q = 0; q < 3; q++) d += `M${n(x - h * (0.34 - q * 0.07))} ${n(B - h * q * 0.27)}L${n(x)} ${n(B - h * (0.5 + q * 0.27))}L${n(x + h * (0.34 - q * 0.07))} ${n(B - h * q * 0.27)}Z`; return P(d, '#03070a'); });
            return each(W, H * 0.4, (x, i) => A('tw', star(x, B - H * (0.6 + rnd(i) * 0.6), 0.8 + rnd(i + 5) * 1.8, c[2]), rnd(i) * 3)) + curtain(B - H * 0.55, 0, 0.9) + curtain(B - H * 0.4, 2.5, 0.55) + range(1.1, 0.5, 9, 0.55) + range(1.7, 0.42, 1, 1) + mist(W, H, B, k) + pines;
        },
        space(W, H, B, c, k) {
            const planet = (x, r, ring) => { const y = B - H * 0.55, arc = (sw) => `<path d="M${n(x - r * 1.9)} ${n(y)}A${n(r * 1.9)} ${n(r * 0.5)} 0 0 ${sw} ${n(x + r * 1.9)} ${n(y)}" fill="none" stroke="${k.u('side')}" stroke-width="${n(r * 0.22)}" transform="rotate(-14 ${n(x)} ${n(y)})"/>`;
                return C(x, y, r * 2, k.u('halo')) + (ring ? arc(1) : '') + C(x, y, r, k.u('orb')) + [-0.35, 0.05, 0.45].map(f => L(`M${n(x - r * 0.85)} ${n(y + r * f)}q${n(r * 0.85)} ${n(r * 0.3)} ${n(r * 1.7)} 0`, c[0], r * 0.13, 'opacity=".4"')).join('') + (ring ? arc(0) : ''); };
            const rocket = k.glow(P('M-18 -5Q-52 0 -18 5Z', c[3]) + P('M-18 -3Q-34 0 -18 3Z', '#fff')) + P('M-8 -7L-19 -16L-15 -3ZM-8 7L-19 16L-15 3Z', c[3]) + P('M26 0Q12 -12 -10 -9L-18 -5V5L-10 9Q12 12 26 0Z', k.u('body'), `stroke="${c[2]}"`) + P('M16 -6Q22 -3 26 0Q22 3 16 6Z', c[3]) + C(4, 0, 4.5, k.u('orb'), `stroke="${c[2]}" stroke-width="1.5"`);
            const nebula = each(W, H * 4, (x, i) => `<ellipse cx="${n(x)}" cy="${n(B - H * (0.3 + rnd(i) * 0.4))}" rx="${n(H * 2.4)}" ry="${n(H * 0.5)}" fill="${k.u('halo')}" opacity=".55"/>`);
            const comet = x => L(`M${n(x)} ${n(B - H * 0.95)}l${n(H * 1.1)} ${n(H * 0.3)}`, k.u('side'), 1.6) + k.glow(C(x, B - H * 0.95, 2, '#fff'));
            return nebula + each(W, H * 0.22, (x, i) => C(x, B - H * rnd(i), 0.4 + rnd(i + 8) * 0.8, c[2])) + k.glow(each(W, H * 1.3, (x, i) => A('tw', star(x, B - H * (0.2 + rnd(i + 1) * 0.8), 3.5, c[2]), i))) + A('comet', comet(W * 0.64)) + planet(W * 0.13, H * 0.3, true) + planet(W * 0.52, H * 0.18) + planet(W * 0.86, H * 0.25, true) + A('fly', at(W * 0.34, B - H * 0.45, H / 52, rocket));
        },
        cats(W, H, B, c, k) {
            const fur = k.u('body'), rim = `stroke="${c[2]}" stroke-width=".9"`;
            const eye = (x, y) => k.glow(`<ellipse cx="${x}" cy="${y}" rx="2.7" ry="2.3" fill="${c[3]}"/>`) + `<ellipse cx="${x}" cy="${y}" rx=".7" ry="2" fill="#000"/>` + C(x - 0.9, y - 0.9, 0.6, '#fff');
            const whisk = (y) => L(`M-6 ${y}l-11 -2M-6 ${y + 2}l-11 1M7 ${y}l11 -2M7 ${y + 2}l11 1`, c[2], 0.45);
            const sit = A('tail', L('M9 -3Q28 2 25 -16Q24 -23 30 -24', c[1], 5)) + P('M-11 0Q-15 -18 -6 -25H7Q16 -16 12 0Z', fur, rim) + P('M-4 -24Q0 -10 5 -24Z', c[2], 'opacity=".6"') + L('M-5 0v-9M5 0v-9', c[2], 0.9) +
                P('M-11 -32L-12 -47L-4 -41Q0 -43 5 -41L13 -47L12 -32Q10 -23 0 -23Q-10 -23 -11 -32Z', fur, rim) + P('M-10 -43l1 7l4 -4zM11 -43l-1 7l-4 -4z', c[3], 'opacity=".6"') + eye(-4.5, -33) + eye(5.5, -33) + P('M-.8 -29h2.6l-1.3 1.6z', c[3]) + whisk(-29) + L('M-8 -23Q0 -19 9 -23', c[3], 2) + k.glow(C(0.5, -19.5, 2, '#ffd76a'));
            const sleep = P('M-24 0Q-23 -24 3 -22Q20 -21 24 0Z', fur, rim) + L('M-12 -18q4 5 2 9M-3 -21q4 5 2 10M6 -20q4 4 3 9', c[2], 1, 'opacity=".45"') + P('M9 -8L9 -23L16 -16Q19 -17 23 -16L30 -23L30 -8Q28 0 19 0Q11 0 9 -8Z', fur, rim) + L('M13 -9q2.5 2.5 5 0m4 0q2.5 2.5 5 0', c[2], 1.1) + P('M19 -6h2.4l-1.2 1.4z', c[3]) + L('M-22 -2Q-8 6 14 -1', c[1], 5) + A('rise', k.glow(L('M33 -26h5l-5 6h5M41 -36h4l-4 5h4', c[3], 1.1)));
            const yarn = C(0, -9, 9, k.u('orb')) + L('M-8 -12q9 -1 14 9M-6 -16q11 2 14 12M-9 -7q7 -2 11 6M-2 -18q8 4 11 10', c[2], 0.8, 'opacity=".7"') + L('M7 -4Q14 3 24 -1T42 -1', c[3], 1.2);
            return each(W, H * 2.8, (x, i) => `<ellipse cx="${n(x)}" cy="${n(B)}" rx="${n(H * 0.7)}" ry="${n(H * 0.12)}" fill="${k.u('halo')}"/>` + at(x, B, H / 46, [sit, sleep, yarn][i % 3]));
        },
        crystal(W, H, B, c, k) {
            const shard = (bx, h, w, lean) => { const tx = bx + lean * h, sy = B - h * 0.76; return P(`M${n(bx - w)} ${B}L${n(tx - w)} ${n(sy)}L${n(tx)} ${n(B - h)}L${n(tx + w)} ${n(sy)}L${n(bx + w)} ${B}Z`, k.u('body'), `stroke="${c[2]}" stroke-width=".7"`) +
                P(`M${n(bx)} ${B}L${n(tx)} ${n(sy + h * 0.06)}L${n(tx + w)} ${n(sy)}L${n(bx + w)} ${B}Z`, c[3], 'opacity=".45"') + L(`M${n(tx - w)} ${n(sy)}L${n(tx)} ${n(sy + h * 0.06)}L${n(tx + w)} ${n(sy)}M${n(tx)} ${n(sy + h * 0.06)}L${n(tx)} ${n(B - h)}`, c[2], 0.7) + L(`M${n(bx - w * 0.55)} ${n(B - 3)}L${n(tx - w * 0.55)} ${n(sy + 3)}`, '#fff', 1.1, 'opacity=".6"'); };
            return each(W, H * 0.5, (x, i) => `<g opacity=".35">${shard(x, H * (0.3 + rnd(i + 60) * 0.55), H * 0.07, rnd(i) - 0.5)}</g>`) + each(W, H * 1.25, (x, i) => C(x, B - H * 0.3, H * 0.8, k.u('halo')) +
                [[-0.3, 0.36, -0.55], [0.32, 0.42, 0.5], [-0.13, 0.62, -0.2], [0.16, 0.55, 0.25], [0, 0.82, 0.03]].map((q, j) => shard(x + q[0] * H, H * q[1] * (0.7 + rnd(i * 5 + j) * 0.45), H * (j === 4 ? 0.12 : 0.085), q[2])).join('') + A('tw', k.glow(star(x + H * (rnd(i) - 0.3), B - H * (0.65 + rnd(i + 4) * 0.35), 5, '#fff')), rnd(i) * 4)) + mist(W, H, B, k);
        },
        jelly(W, H, B, c, k) {
            const hues = ['#56d8ff', '#ff6ad5', '#a77bff', '#5dffc8'];
            const one = (i, h) => C(0, 0, 34, h, 'opacity=".13"') + C(0, 0, 23, h, 'opacity=".16"') + [-12, -6, 0, 6, 12].map((x, j) => A('wig', L(`M${x} 3q-7 8 0 16t0 ${14 + (j % 2) * 9}`, h, j % 2 ? 0.8 : 1.8, 'opacity=".75"'), j * 0.35 + i)).join('') + k.glow(P('M-19 4C-21 -25 21 -25 19 4Q14 0 10 5Q5 0 0 5Q-5 0 -10 5Q-14 0 -19 4Z', h, 'fill-opacity=".55" stroke="#fff" stroke-width=".8"')) + P('M-11 0C-11 -16 11 -16 11 0Q0 -6 -11 0Z', '#fff', 'opacity=".35"') + C(-7, -11, 2.6, '#fff');
            const weed = each(W, H * 0.45, (x, i) => A('wig', L(`M${n(x)} ${B}q${n(-H * 0.12)} ${n(-H * 0.16)} 0 ${n(-H * 0.3)}t0 ${n(-H * (0.1 + rnd(i) * 0.3))}`, hues[3], 2, 'opacity=".4"'), rnd(i)));
            return weed + each(W, H * 0.25, (x, i) => A('rise', C(x, B - H * rnd(i), 0.6 + rnd(i + 2) * 2, 'none', 'stroke="#cdf4ff" stroke-opacity=".7"'), rnd(i + 4) * 5)) +
                each(W, H * 1.25, (x, i) => at(x, B - H * (0.55 + rnd(i) * 0.45), H / 80 * (0.7 + rnd(i + 5) * 0.6), A('swim', one(i, hues[i % 4]), i * 1.3)));
        },
        phoenix(W, H, B, c, k) {
            const flame = (x, h, w, col, op) => P(`M${n(x - w)} ${B}C${n(x - w * 1.3)} ${n(B - h * 0.4)} ${n(x + w * 0.2)} ${n(B - h * 0.55)} ${n(x + w * 0.1)} ${n(B - h)}C${n(x + w * 0.5)} ${n(B - h * 0.55)} ${n(x + w * 1.4)} ${n(B - h * 0.35)} ${n(x + w)} ${B}Z`, col, `opacity="${op}"`);
            const fire = [['#a80f12', 0.75, 0.34, 0.75], ['#ff5a12', 0.52, 0.26, 0.85], ['#ffc53d', 0.3, 0.2, 0.95]].map((q, z) => each(W, H * q[2], (x, i) => A('flame', flame(x, H * q[1] * (0.45 + rnd(i + z * 9) * 0.75), H * 0.17, q[0], q[3]), rnd(i + z) * 2))).join('');
            const feather = (j, col) => P(`M2 ${-4 + j * 4}Q${30 - j * 3} ${-34 + j * 9} ${70 - j * 11} ${-30 + j * 12}Q${44 - j * 6} ${-12 + j * 8} 4 ${4 + j * 3}Z`, col);
            const wing = d => `<g transform="scale(${d} 1)">` + A('wing', feather(0, '#e8231a') + feather(1, '#ff7a14') + feather(2, '#ffd23f')) + '</g>';
            const tail = [-1, 0, 1].map((d, j) => A('wig', L(`M0 8C${d * 6} 20 ${d * 20} 18 ${d * 16} 34`, ['#ff7a14', '#ffd23f', '#ff7a14'][j], 3), j * 0.5)).join('');
            const bird = A('bob', C(0, 0, 52, '#ff6a1a', 'opacity=".12"') + k.glow(tail + wing(1) + wing(-1) + P('M0 -14C9 -8 8 6 0 14C-8 6 -9 -8 0 -14Z', '#ffb329') + C(0, -16, 5.5, '#ffe58a') + L('M0 -21q-2 -8 -9 -9M0 -21q2 -7 8 -10', '#ffd23f', 1.5)) + C(-2, -17, 1, '#3b0500') + C(2, -17, 1, '#3b0500'));
            return fire + each(W, H * 0.2, (x, i) => A('rise', C(x, B - H * (0.25 + rnd(i) * 0.8), 0.6 + rnd(i + 1) * 1.4, '#ffd76a'), rnd(i + 7) * 5)) + each(W, H * 4.6, x => at(x, B - H * 0.68, H / 80, bird));
        },
        retro(W, H, B, c, k) {
            const hz = B - H * 0.32, mid = W / 2, r = H * 0.72, sid = 'rs' + (++uid);
            const sky = `<defs><linearGradient id="${sid}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff06a"/><stop offset=".55" stop-color="#ff5fa2"/><stop offset="1" stop-color="#8a2bff"/></linearGradient></defs>`;
            const sun = A('pulse', C(mid, hz, r * 1.5, '#ff3d9a', 'opacity=".16"')) + P(`M${n(mid - r)} ${n(hz)}A${n(r)} ${n(r)} 0 0 1 ${n(mid + r)} ${n(hz)}Z`, `url(#${sid})`) + [0.08, 0.2, 0.34, 0.5].map((f, i) => L(`M${n(mid - r)} ${n(hz - r * f)}h${n(r * 2)}`, '#0b0820', 3.2 - i * 0.6)).join('');
            const hills = each(W, H * 0.9, (x, i) => Math.abs(x - mid) < r * 1.2 ? '' : P(`M${n(x - H * 0.8)} ${n(hz)}L${n(x)} ${n(hz - H * (0.2 + rnd(i) * 0.4))}L${n(x + H * 0.8)} ${n(hz)}Z`, '#1a0b3a', 'stroke="#38e8ff" stroke-width="1"'));
            const palm = x => A('sway', L(`M${n(x)} ${n(hz)}q${n(H * 0.1)} ${n(-H * 0.3)} 0 ${n(-H * 0.65)}`, '#ff3d9a', 2.4) + [[-0.4, 0.1], [-0.3, -0.18], [0.05, -0.28], [0.34, -0.14], [0.4, 0.12]].map(q => L(`M${n(x)} ${n(hz - H * 0.65)}q${n(H * q[0] * 0.6)} ${n(H * (q[1] - 0.14))} ${n(H * q[0])} ${n(H * q[1])}`, '#ff3d9a', 2)).join(''), x % 3);
            const floor = P(`M0 ${n(hz)}H${W}V${B}H0Z`, '#14062e') + each(W, H * 0.5, x => L(`M${n(mid + (x - mid) * 0.75)} ${n(hz)}L${n(mid + (x - mid) * 1.15)} ${n(B)}`, '#ff3d9a', 0.9)) + [0, 1, 2, 3].map(j => A('grid', L(`M0 ${n(hz)}H${W}`, '#38e8ff', 1), j * 0.6)).join('');
            return sky + each(W, H * 0.3, (x, i) => A('tw', star(x, B - H * (0.5 + rnd(i) * 0.75), 1 + rnd(i + 5) * 2, '#fff'), rnd(i) * 3)) + sun + hills + `<svg x="0" y="${n(hz)}" width="${W}" height="${n(B - hz)}" viewBox="0 ${n(hz)} ${W} ${n(B - hz)}" overflow="hidden">${floor}</svg>` + k.glow(L(`M0 ${n(hz)}H${W}`, '#38e8ff', 1.2) + [-4.2, -2.1, 2.1, 4.2].map(f => palm(mid + H * f)).join(''));
        },
        fireflies(W, H, B, c, k) {
            const pine = (x, h, col) => P([0, 1, 2, 3].map(q => { const y = B - h * q * 0.21, w = h * (0.3 - q * 0.055); return `M${n(x - w)} ${n(y)}Q${n(x)} ${n(y - h * 0.1)} ${n(x)} ${n(y - h * 0.37)}Q${n(x)} ${n(y - h * 0.1)} ${n(x + w)} ${n(y)}Z`; }).join(''), col);
            const woods = [['#12403a', 1.05, 0.34], ['#0b2a27', 0.8, 0.48], ['#061715', 0.55, 0.62]].map((q, z) => each(W, H * q[2], (x, i) => pine(x + rnd(i + z) * 9, H * q[1] * (0.6 + rnd(i + z * 7) * 0.5), q[0]))).join('');
            const shroom = (x, i) => { const s = H * (0.1 + rnd(i) * 0.08), col = i % 2 ? '#41f0d0' : '#ff7ad9'; return C(x, B - s, s * 1.7, col, 'opacity=".16"') + P(`M${n(x - s * 0.25)} ${B}v${n(-s)}h${n(s * 0.5)}V${B}Z`, '#e8fff6') + k.glow(P(`M${n(x - s)} ${n(B - s)}Q${n(x)} ${n(B - s * 2.6)} ${n(x + s)} ${n(B - s)}Z`, col)) + C(x - s * 0.3, B - s * 1.4, s * 0.13, '#fff'); };
            const mx = W * 0.72, my = B - H * 0.95;
            return C(mx, my, H * 0.55, '#dfffe0', 'opacity=".08"') + C(mx, my, H * 0.24, '#f3ffd9') + woods + each(W, H * 1.4, shroom) +
                each(W, H * 0.27, (x, i) => A('fly', A('tw', C(x - 35, B - H * (0.1 + rnd(i + 3) * 0.95), 4.5, '#d8ff3e', 'opacity=".2"') + C(x - 35, B - H * (0.1 + rnd(i + 3) * 0.95), 1.5, '#fbffc2'), rnd(i) * 3), rnd(i + 6) * 9));
        },
        istanbul(W, H, B, c, k) {
            const sea = B - H * 0.24, gold = '#ffd36b';
            const mosque = x => at(x, sea, H / 64, P('M-34 0V-14H-24Q-24 -30 0 -32Q24 -30 24 -14H34V0Z', '#241a4a', 'stroke="#ffd36b" stroke-width=".7"') + [-44, 44].map(m => P(`M${m - 2} 0V-44L${m} -56L${m + 2} -44V0Z`, '#241a4a', 'stroke="#ffd36b" stroke-width=".7"')).join('') + L('M0 -32v-7', gold, 1) + [-16, -8, 0, 8, 16].map(q => A('tw', P(`M${q - 2} -4v-6q2 -3 4 0v6z`, gold), q * 0.1)).join(''));
            const galata = x => at(x, sea, H / 64, P('M-9 0L-7 -34H-10V-39H-7V-44L0 -60L7 -44V-39H10V-34H7L9 0Z', '#33245c', 'stroke="#ffd36b" stroke-width=".7"') + [-5, 0, 5].map(q => A('tw', P(`M${q - 1} -38h2v3h-2z`, gold), q)).join(''));
            const bridge = x => { const a = x - H * 1.9, b = x + H * 1.9, t = sea - H * 0.85, d = sea - H * 0.22; return L(`M${n(a)} ${n(sea)}V${n(t)}M${n(b)} ${n(sea)}V${n(t)}M${n(a - H)} ${n(d)}H${n(b + H)}`, '#e8435a', 2.6) + L(`M${n(a - H)} ${n(d)}L${n(a)} ${n(t)}Q${n(x)} ${n(d * 2 - t - H * 0.1)} ${n(b)} ${n(t)}L${n(b + H)} ${n(d)}`, '#ff8a98', 1.2) + k.glow(L(`M${n(a - H)} ${n(d)}H${n(b + H)}`, gold, 2, 'class="sk-run" stroke-dasharray="3 17"')); };
            const ferry = A('sail', P('M-30 -6H30L22 4H-22Z', '#f4f1ea') + P('M-18 -6V-14H16V-6Z', '#d8d3c8') + P('M-2 -14V-23H6V-14Z', '#e8435a') + [-13, -5, 3, 11].map(q => P(`M${q - 2} -12h4v4h-4z`, gold)).join(''));
            const gull = (x, y, i) => A('fly', at(x, y, H / 80, A('flap', L('M-8 0Q-4 -6 0 0Q4 -6 8 0', '#fff', 1.6), i)), i * 2);
            const moon = C(W * 0.9, B - H, H * 0.19, '#ffeeb8') + C(W * 0.9 + H * 0.08, B - H * 1.03, H * 0.16, '#0b0820');
            return moon + each(W, H * 0.4, (x, i) => A('tw', C(x, B - H * (0.7 + rnd(i) * 0.6), 0.9, '#fff'), i)) + bridge(W * 0.5) + mosque(W * 0.15) + mosque(W * 0.82) + galata(W * 0.29) + galata(W * 0.69) + P(`M0 ${n(sea)}H${W}V${B}H0Z`, '#102a56') + [0, 1, 2].map(j => L(wave(W, sea + 2 + j * 4, 1.4, H * (0.7 + j * 0.3), j), '#5fc8ff', 1, 'class="sk-flow" stroke-dasharray="' + (14 + j * 8) + ' ' + (52 - j * 8) + '"')).join('') + at(W * 0.42, sea + 2, H / 70, ferry) + each(W, H * 2.2, (x, i) => gull(x - 30, B - H * (0.8 + rnd(i) * 0.4), i));
        },
        blackhole(W, H, B, c, k) {
            const y = B - H * 0.58, R = H * 0.3;
            const hole = x => { const ring = (rx, ry, col, w, dash, d) => `<ellipse class="sk-run" cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${dash}" style="animation-delay:-${d}s"/>`;
                const disk = k.glow(ring(R * 3.3, R * 0.62, '#7b3dff', 1.5, '26 14', 0.2) + ring(R * 2.6, R * 0.48, '#ff5a1f', 4, '30 10', 0.7) + ring(R * 1.9, R * 0.34, '#ffd36b', 3, '22 8', 1.1));
                return C(x, y, R * 2.1, '#ff7a1a', 'opacity=".12"') + disk + A('pulse', k.glow(C(x, y, R * 1.12, 'none', 'stroke="#ffb347" stroke-width="3"'))) + C(x, y, R, '#000') + k.glow(L(`M${n(x - R * 2.4)} ${n(y)}Q${n(x)} ${n(y + R * 0.95)} ${n(x + R * 2.4)} ${n(y)}`, '#ffe9b0', 2.4)); };
            return each(W, H * 0.16, (x, i) => A('tw', C(x, B - H * rnd(i) * 1.2, 0.4 + rnd(i + 8), ['#fff', '#b9a5ff', '#ffd9a0'][i % 3]), i)) + each(W, H * 0.9, (x, i) => A('comet', L(`M${n(x)} ${n(B - H * (0.6 + rnd(i) * 0.5))}l18 5`, '#cbb6ff', 1.4), rnd(i) * 7)) + [0.2, 0.5, 0.8].map(f => hole(W * f)).join('');
        },
        dragon(W, H, B, c, k) {
            const u = H / 64, id = 'dr' + (++uid), len = Math.min(W * 0.62, H * 13), x0 = (W - len) / 2;
            const grad = (g, a) => `<linearGradient id="${id}${g}" x1="0" y1="0" x2="0" y2="1">${a.map((q, i) => `<stop offset="${i / (a.length - 1)}" stop-color="${q}"/>`).join('')}</linearGradient>`;
            const defs = '<defs>' + grad('s', ['#fff3a8', '#ffc21f', '#d96a00', '#7a2400']) + grad('f', ['#ffdf5a', '#ff4a1c', '#a8001c']) + grad('c', ['#f4ecff', '#7d6bb8']) +
                `<pattern id="${id}p" width="${n(7 * u)}" height="${n(6 * u)}" patternUnits="userSpaceOnUse"><path d="M0 0Q${n(6 * u)} ${n(3 * u)} 0 ${n(6 * u)}" fill="none" stroke="#8a3200" stroke-width="${n(0.9 * u)}" opacity=".75"/></pattern></defs>`;
            const S = 90, pts = Array.from({ length: S + 1 }, (_, i) => { const t = i / S; return [x0 + len * t, B - H * 0.5 - Math.sin(t * 9.6) * H * 0.2, H * (0.012 + 0.15 * Math.min(1, t * 1.7))]; });
            const line = (f, rev) => (rev ? pts.slice().reverse() : pts).map(p => n(p[0]) + ' ' + n(p[1] + p[2] * f)).join('L');
            const d = 'M' + line(-1) + 'L' + line(1, true) + 'Z';
            const fins = pts.filter((p, i) => i % 4 === 2 && i < S - 4).map(([x, y, r]) => P(`M${n(x - r * 0.9)} ${n(y - r * 0.8)}Q${n(x - r * 0.9)} ${n(y - r * 1.9)} ${n(x - r * 2)} ${n(y - r * 2.3)}Q${n(x + r * 0.2)} ${n(y - r * 2)} ${n(x + r * 0.9)} ${n(y - r * 0.8)}Z`, `url(#${id}f)`)).join('');
            const leg = i => { const [x, y] = pts[i]; return at(x, y + H * 0.08, u, L('M0 0Q10 10 2 17', '#d97a00', 6) + L('M2 17l10 1M2 17l8 6M2 17l1 8M2 17l-6 4', '#fff0b0', 2) + P('M-3 2L-18 9L-6 9L-13 17L4 7Z', `url(#${id}f)`)); };
            const body = fins + leg(34) + leg(68) + P(d, `url(#${id}s)`, 'stroke="#5c1a00" stroke-width="1"') + P(d, `url(#${id}p)`) + L('M' + line(0.55), '#ffe9a8', H * 0.05) + L('M' + line(-0.6), '#fffbe0', 1.2, 'opacity=".8"');
            const [hx, hy] = pts[S];
            const head = at(hx, hy, u * 1.15,
                P('M2 -10Q-14 -24 -34 -18Q-20 -16 -18 -10Q-30 -12 -38 -2Q-22 -5 -16 0Q-28 5 -30 15Q-14 6 4 10Z', `url(#${id}f)`) +
                L('M4 -11Q-2 -26 -20 -27M-6 -23Q-8 -29 -15 -33M12 -12Q10 -27 -2 -35', '#fff1c4', 3.4) +
                P('M-4 -9Q6 -18 16 -12Q22 -16 27 -9L40 -8Q48 -6 45 1Q36 4 24 2L18 4Q28 7 39 8Q30 18 14 14Q2 14 -4 8Q-10 0 -4 -9Z', `url(#${id}s)`, 'stroke="#5c1a00" stroke-width="1.1"') +
                P('M24 2L18 4Q28 7 39 8Q34 3 24 2Z', '#8f0018') + P('M27 2l2 4 2-3.5zM34 2l2 4 2-4z', '#fff') +
                P('M8 -10Q16 -15 22 -8Q14 -4 8 -10Z', '#fff') + C(16, -8.6, 2.5, '#c4001a') + C(16.6, -9.2, 0.8, '#fff') + L('M5 -12Q15 -19 25 -11', '#7a2400', 2.4) + C(42, -4, 1.3, '#5c1a00') +
                A('wig', L('M40 -6Q56 -14 50 -28Q48 -34 56 -36M38 4Q52 14 40 22Q30 28 34 32', '#ffe27a', 1.8), 0));
            const px = Math.min(W - H * 0.5, hx + H * 1.6), py = B - H * 0.6;
            const pearl = A('pulse', C(px, py, H * 0.34, '#7fe9ff', 'opacity=".22"')) + k.glow(C(px, py, H * 0.14, '#dffcff') + L(`M${n(px - H * 0.2)} ${n(py + H * 0.04)}q${n(-H * 0.06)} ${n(-H * 0.3)} ${n(H * 0.24)} ${n(-H * 0.24)}`, '#ff8a2a', 1.6)) + C(px - H * 0.04, py - H * 0.05, H * 0.04, '#fff');
            const cloud = (x, i) => at(x, B, u * (0.75 + rnd(i) * 0.45), A('sway', P('M-44 0Q-46 -12 -32 -11Q-34 -26 -17 -24Q-10 -38 6 -28Q22 -32 22 -17Q40 -19 44 0Z', `url(#${id}c)`, 'opacity=".55"') + L('M-30 -5q-2 -12 10 -11q9 1 6 9q-5 5 -8 0M2 -12q-1 -13 12 -12q10 2 6 11q-6 5 -9 -1', '#fff', 1.6, 'opacity=".85"'), i));
            return defs + each(W, H * 2.3, cloud) + A('bob', body + head) + pearl + each(W, H * 3.7, (x, i) => cloud(x + H, i + 9));
        },
        cappadocia(W, H, B, c, k) {
            const u = H / 64, id = 'cp' + (++uid);
            const grad = (g, a, x2) => `<linearGradient id="${id}${g}" x1="0" y1="0" x2="${x2 || 0}" y2="${x2 ? 0 : 1}">${a.map((q, i) => `<stop offset="${i / (a.length - 1)}" stop-color="${q[0]}" stop-opacity="${q[1] === undefined ? 1 : q[1]}"/>`).join('')}</linearGradient>`;
            const defs = '<defs>' + grad('sky', [['#5b2a86', 0], ['#d9577a', 0.55], ['#ffb26b', 0.9]]) + grad('far', [['#a4507a'], ['#5d2c58']]) + grad('rock', [['#f7c08a'], ['#c47a55'], ['#6d3b3c']], 1) +
                grad('shade', [['#fff', 0.35], ['#fff', 0], ['#1a0626', 0.6]], 1) + '</defs>';
            const ridge = (h, step, fill, seed) => { let d = `M0 ${B}L0 ${n(B - h)}`; for (let x = 0; x < W; x += step) d += `Q${n(x + step * 0.3)} ${n(B - h * (1.3 + rnd(x + seed)))} ${n(Math.min(W, x + step))} ${n(B - h * (0.6 + rnd(x + seed + 1) * 0.6))}`; return P(d + `L${W} ${B}Z`, fill); };
            const chimney = (x, i) => at(x, B, u * (0.65 + rnd(i) * 0.5),
                P('M-17 0Q-9 -9 -8 -32Q0 -36 8 -32Q9 -9 17 0Z', `url(#${id}rock)`) + P('M-11 -30Q-8 -46 0 -52Q8 -46 11 -30Q0 -35 -11 -30Z', '#7b4248') + P('M-9 -32Q-7 -45 0 -51Q-4 -42 -3 -33Z', '#c9806a') +
                L('M-9 -20q8 3 17 0M-12 -9q11 4 24 0', '#8e4d45', 0.9) + A('tw', k.glow(P('M-4 -15v-4q2.5 -4 5 0v4zM4 -5v-3q2 -3 4 0v3z', '#ffe08a')), i));
            const cols = [['#e63946', '#ffd166'], ['#118ab2', '#f1faee'], ['#7b2cbf', '#ffca3a'], ['#f3722c', '#fdf0d5'], ['#2a9d8f', '#e9c46a']];
            const env = 'M-5 8C-9 2 -22 -7 -22 -21C-22 -34 -12 -41 0 -41C12 -41 22 -34 22 -21C22 -7 9 2 5 8Z';
            const balloon = (x, i) => { const q = cols[i % 5], s = [1, 0.55, 0.8, 0.42, 0.68][i % 5]; return at(x, B - H * (0.62 + rnd(i + 2) * 0.3), u * s * 1.05, A('swim',
                P(env, q[0]) + P('M-3 8C-8 -2 -14 -12 -14 -24C-14 -34 -8 -40 0 -41C8 -40 14 -34 14 -24C14 -12 8 -2 3 8Z', q[1]) + P('M-1.5 8C-4 -2 -7 -12 -7 -24C-7 -35 -3 -40 0 -41C3 -40 7 -35 7 -24C7 -12 4 -2 1.5 8Z', q[0]) +
                P(env, `url(#${id}shade)`) + L('M-21 -19Q0 -12 21 -19', '#fff', 1.6, 'opacity=".55"') + L('M-5 8L-4 15M5 8L4 15', '#f4e4c8', 0.8) + P('M-5 15H5L4 22H-4Z', '#9a6236', 'stroke="#4a2a14" stroke-width=".8"') +
                A('pulse', k.glow(P('M-2 13Q-3 9 0 5Q3 9 2 13Z', '#ffb000'))), i * 1.3)); };
            const sx = W * 0.5;
            return defs + P(`M0 ${n(B - H * 0.95)}H${W}V${B}H0Z`, `url(#${id}sky)`, 'opacity=".6"') + P(`M${n(sx - H * 0.55)} ${B}A${n(H * 0.55)} ${n(H * 0.55)} 0 0 1 ${n(sx + H * 0.55)} ${B}Z`, '#ffe0a3') +
                ridge(H * 0.2, H * 1.6, `url(#${id}far)`, 3) + each(W, H * 1.25, balloon) + each(W, H * 1.35, (x, i) => chimney(x + rnd(i + 8) * H * 0.4, i) + chimney(x + H * 0.45, i + 40).replace('scale(', 'scale(')) + ridge(H * 0.07, H * 0.8, '#3d1c3a', 9);
        },
        koi(W, H, B, c, k) {
            const u = H / 64, id = 'ko' + (++uid), top = B - H * 0.72;
            const grad = (g, a) => `<linearGradient id="${id}${g}" x1="0" y1="0" x2="0" y2="1">${a.map((q, i) => `<stop offset="${i / (a.length - 1)}" stop-color="${q[0]}" stop-opacity="${q[1] === undefined ? 1 : q[1]}"/>`).join('')}</linearGradient>`;
            const defs = '<defs>' + grad('w', [['#3fd0d4', 0.55], ['#11708a', 0.9], ['#062b45']]) + grad('v', [['#fff', 0.55], ['#fff', 0], ['#300', 0.45]]) + '</defs>';
            const water = P(wave(W, top, 1.6, H * 0.5, 0) + `V${B}H0Z`, `url(#${id}w)`) + L(wave(W, top, 1.6, H * 0.5, 0), '#c8fbff', 1.2) +
                [0.25, 0.55].map((f, j) => L(wave(W, top + H * 0.72 * f, 1.4, H * 0.7, j * 2), '#b9f6ff', 1, `class="sk-flow" stroke-dasharray="14 52" opacity=".45"`)).join('');
            const skin = [['#ff6a13', '#fff6ec'], ['#fff6ec', '#e8301c'], ['#ffb627', '#fff0b8'], ['#fff6ec', '#ff6a13'], ['#23242c', '#ff5a1f']];
            const shape = 'M26 0C24 -8 13 -12 2 -10C-9 -8 -17 -4 -24 -1.5L-24 1.5C-17 4 -9 8 2 10C13 12 24 8 26 0Z';
            const fish = (x, i) => { const [a, b] = skin[i % 5]; return at(x, B - H * (0.2 + rnd(i) * 0.26), u * (0.9 + rnd(i + 4) * 0.3), `<g transform="scale(${i % 2 ? -1 : 1} 1)">` + A('sail',
                A('wig', A('wig', P('M-22 0C-30 -3 -34 -13 -44 -12Q-37 -4 -38 0Q-37 4 -44 12C-34 13 -30 3 -22 0Z', a, 'opacity=".8"'), i + 0.6) +
                P('M6 -9Q-1 -19 -11 -16Q-5 -12 -4 -8ZM8 9Q2 20 -9 18Q-3 13 -2 8Z', b, 'opacity=".7"') + P(shape, a) +
                P('M14 -10C6 -8 4 -1 10 1C16 2 21 -4 19 -8ZM-2 -9C-12 -5 -9 6 -1 4C5 2 5 -6 -2 -9ZM-11 3Q-18 0 -20 2Q-15 5 -10 6Z', b) + P(shape, `url(#${id}v)`) +
                L('M3 -6q4 6 0 12M-4 -5q3 5 0 10M-11 -3q2 3 0 6', '#000', 0.6, 'opacity=".25"') + C(19, -3.5, 2.2, '#fff') + C(19.6, -3.5, 1.4, '#111') + L('M25 2q6 1 6 6M24 4q3 3 2 6', a, 1), i), i * 2.6) + '</g>'); };
            const pad = (x, i) => at(x, top + 1, u * (0.8 + rnd(i) * 0.4), A('bob', P('M0 0L22 -3C18 -8 -20 -8 -22 0C-20 7 18 7 22 3Z', '#1f7a4a', 'stroke="#7fe0a0" stroke-width=".9"') + L('M0 0L-18 -1M0 0L-10 4M0 0L-9 -4M0 0L10 4', '#7fe0a0', 0.6) +
                (i % 2 ? '' : [[-62, '#ff5c9d', 1], [62, '#ff5c9d', 1], [-34, '#ff8fbe', 1.1], [34, '#ff8fbe', 1.1], [0, '#ffc4dc', 1.2]].map(([r, f, s]) => `<path d="M0 -1C-8 -7 -6 -15 0 -22C6 -15 8 -7 0 -1Z" fill="${f}" stroke="#fff" stroke-width=".6" transform="rotate(${r}) scale(${s})"/>`).join('') + C(0, -6, 3, '#ffd23f')), i));
            const reed = (x, i) => A('sway', L(`M${n(x)} ${B}q${n(-4 * u)} ${n(-30 * u)} ${n(3 * u)} ${n(-58 * u)}M${n(x + 7 * u)} ${B}q${n(6 * u)} ${n(-24 * u)} ${n(2 * u)} ${n(-44 * u)}M${n(x - 6 * u)} ${B}q${n(-7 * u)} ${n(-18 * u)} ${n(-12 * u)} ${n(-32 * u)}`, '#3f9d5a', 2.2 * u) + L(`M${n(x + 3 * u)} ${n(B - 58 * u)}v${n(11 * u)}`, '#8a4b24', 5 * u), i);
            const ring = (x, i) => A('pulse', `<ellipse cx="${n(x)}" cy="${n(top + H * 0.16)}" rx="${n(H * 0.28)}" ry="${n(H * 0.05)}" fill="none" stroke="#dffcff" stroke-width=".9" opacity=".7"/>`, i);
            return defs + each(W, H * 4.2, reed) + water + each(W, H * 2.9, (x, i) => ring(x + H, i)) + each(W, H * 1.7, fish) + each(W, H * 1.6, pad);
        }
    };
    Object.keys(scenes).forEach(key => { const draw = scenes[key]; scenes[key] = (W, H, B, c) => { const k = kit(W, H, c); return k.defs + draw(W, H, B, c, k); }; });
    const names = {
        tr: { dragon: 'Altın Ejderha', cappadocia: 'Kapadokya', koi: 'Koi Bahçesi', city: 'Neon Şehir', ocean: 'Balina Denizi', sakura: 'Sakura Dalı', circuit: 'Devre Kartı', aurora: 'Kutup Işığı', space: 'Uzay', cats: 'Kediler', crystal: 'Kristal Mağara', jelly: 'Denizanası', phoenix: 'Anka Ateşi', retro: 'Retro Gün Batımı', fireflies: 'Ateşböceği Ormanı', istanbul: 'İstanbul Boğazı', blackhole: 'Kara Delik' },
        en: { dragon: 'Golden Dragon', cappadocia: 'Cappadocia', koi: 'Koi Pond', city: 'Neon City', ocean: 'Whale Sea', sakura: 'Sakura Branch', circuit: 'Circuit Board', aurora: 'Aurora', space: 'Space', cats: 'Cats', crystal: 'Crystal Cave', jelly: 'Jellyfish', phoenix: 'Phoenix Fire', retro: 'Retro Sunset', fireflies: 'Firefly Forest', istanbul: 'Bosphorus', blackhole: 'Black Hole' },
        de: { dragon: 'Goldener Drache', cappadocia: 'Kappadokien', koi: 'Koi-Teich', city: 'Neonstadt', ocean: 'Walmeer', sakura: 'Sakura-Zweig', circuit: 'Platine', aurora: 'Polarlicht', space: 'Weltraum', cats: 'Katzen', crystal: 'Kristallhöhle', jelly: 'Quallen', phoenix: 'Phönixfeuer', retro: 'Retro-Sonnenuntergang', fireflies: 'Glühwürmchenwald', istanbul: 'Bosporus', blackhole: 'Schwarzes Loch' },
        fr: { dragon: 'Dragon doré', cappadocia: 'Cappadoce', koi: 'Bassin aux koïs', city: 'Ville néon', ocean: 'Mer aux baleines', sakura: 'Branche de sakura', circuit: 'Circuit imprimé', aurora: 'Aurore boréale', space: 'Espace', cats: 'Chats', crystal: 'Grotte de cristal', jelly: 'Méduses', phoenix: 'Feu du phénix', retro: 'Coucher rétro', fireflies: 'Forêt des lucioles', istanbul: 'Bosphore', blackhole: 'Trou noir' }
    };
    return { scenes, names };
})();
