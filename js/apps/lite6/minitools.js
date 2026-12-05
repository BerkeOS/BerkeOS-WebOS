const MiniToolsApp = {
    host: null, tab: 'color', color: '#00d4ff', cat: 'length',

    UNITS: {
        length: { n: ['Uzunluk', 'Length', 'Länge', 'Longueur'], base: 'm', u: { mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048, yd: 0.9144, mi: 1609.344, 'nmi': 1852 } },
        mass: { n: ['Kütle', 'Mass', 'Masse', 'Masse'], base: 'kg', u: { mg: 1e-6, g: 0.001, kg: 1, t: 1000, oz: 0.028349523, lb: 0.45359237, st: 6.35029318 } },
        temp: { n: ['Sıcaklık', 'Temperature', 'Temperatur', 'Température'], special: true, u: { '°C': 1, '°F': 1, K: 1 } },
        volume: { n: ['Hacim', 'Volume', 'Volumen', 'Volume'], base: 'l', u: { ml: 0.001, l: 1, 'm³': 1000, tsp: 0.00492892, tbsp: 0.0147868, 'fl oz': 0.0295735, cup: 0.236588, pt: 0.473176, gal: 3.78541 } },
        area: { n: ['Alan', 'Area', 'Fläche', 'Surface'], base: 'm²', u: { 'cm²': 0.0001, 'm²': 1, 'km²': 1e6, 'ha': 10000, 'ft²': 0.09290304, 'ac': 4046.8564224, 'mi²': 2589988.11 } },
        speed: { n: ['Hız', 'Speed', 'Geschwindigkeit', 'Vitesse'], base: 'm/s', u: { 'm/s': 1, 'km/h': 0.277778, mph: 0.44704, kn: 0.514444, 'ft/s': 0.3048 } },
        data: { n: ['Veri', 'Data', 'Daten', 'Données'], base: 'B', u: { B: 1, KB: 1024, MB: 1048576, GB: 1073741824, TB: 1099511627776, bit: 0.125, Kbit: 128, Mbit: 131072 } },
        time: { n: ['Süre', 'Time', 'Zeit', 'Durée'], base: 's', u: { ms: 0.001, s: 1, min: 60, h: 3600, d: 86400, wk: 604800, mo: 2629800, yr: 31557600 } }
    },

    render: function (body) {
        this.host = body;
        const E = Lite6.esc;
        const tabs = [['color', '🎨', tl('l.berkestudio.color')], ['unit', '📐', tl('l.minitools.units')], ['date', '📅', tl('l.minitools.date')]];
        body.innerHTML = `<div class="l4 mt">
            <div class="l4-tabs">${tabs.map(t => `<button data-tab="${t[0]}" class="${this.tab === t[0] ? 'on' : ''}">${t[1]} ${E(t[2])}</button>`).join('')}</div>
            <div class="mt-body l4-grow" style="overflow:auto"></div></div>`;
        body.querySelector('.l4-tabs').onclick = (e) => { const b = e.target.closest('[data-tab]'); if (b) { this.tab = b.dataset.tab; this.render(body); } };
        this['draw_' + this.tab](body.querySelector('.mt-body'));
    },

    hexToRgb: (h) => { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; },
    rgbToHex: (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''),
    rgbToHsl: (r, g, b) => {
        r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2;
        if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
        return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
    },
    hslToRgb: (h, s, l) => { s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); return [f(0) * 255, f(8) * 255, f(4) * 255]; },
    lum: (r, g, b) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); },

    draw_color: function (box) {
        const E = Lite6.esc, self = this;
        const pal = Lite6.get('mt_palette', []);
        box.innerHTML = `<div style="display:flex;flex-direction:column;gap:10px">
            <div class="l4-row"><div class="mc-sw" style="width:84px;height:84px;border-radius:16px;border:1px solid rgba(255,255,255,.25);box-shadow:0 6px 20px rgba(0,0,0,.4)"></div>
                <div class="l4-grow" style="display:flex;flex-direction:column;gap:6px">
                    <div class="l4-row"><input type="color" class="mc-pick" style="width:48px;height:34px;padding:2px"><button class="mc-eye pri">🎯 ${E(tl('l.minitools.pick_from_screen'))}</button><button class="mc-save">☆ ${E(tl('l.minitools.save'))}</button></div>
                    <div class="mc-ct l4-mut"></div></div></div>
            ${['hex', 'rgb', 'hsl'].map(k => `<div class="l4-row"><b style="width:38px">${k.toUpperCase()}</b><input class="mc-${k} l4-grow" spellcheck="false"><button data-copy="${k}" title="${E(tl('l.airdrop.copy'))}">⧉</button></div>`).join('')}
            <div class="l4-mut">${E(tl('l.minitools.palette'))}</div>
            <div class="mc-pal l4-row">${pal.length ? pal.map(c => `<span data-c="${c}" title="${c}" style="width:30px;height:30px;border-radius:8px;background:${c};cursor:pointer;border:1px solid rgba(255,255,255,.25)"></span>`).join('') : `<span class="l4-mut">${E(tl('l.minitools.no_colors_yet'))}</span>`}</div></div>`;
        const q = s => box.querySelector(s);
        const set = (hex, from) => {
            if (!/^#[0-9a-f]{6}$/i.test(hex)) return;
            self.color = hex.toLowerCase();
            const [r, g, b] = self.hexToRgb(hex), [h, s, l] = self.rgbToHsl(r, g, b);
            q('.mc-sw').style.background = hex; q('.mc-pick').value = hex;
            if (from !== 'hex') q('.mc-hex').value = hex.toLowerCase();
            if (from !== 'rgb') q('.mc-rgb').value = `rgb(${r}, ${g}, ${b})`;
            if (from !== 'hsl') q('.mc-hsl').value = `hsl(${h}, ${s}%, ${l}%)`;
            const L1 = self.lum(r, g, b), cw = (1.05) / (L1 + .05), cb = (L1 + .05) / .05;
            const grade = (c) => c >= 7 ? 'AAA' : c >= 4.5 ? 'AA' : c >= 3 ? 'AA Large' : '✕';
            q('.mc-ct').innerHTML = `${E(tl('l.berkestudio.contrast'))}: ⬜ ${cw.toFixed(2)} (${grade(cw)}) · ⬛ ${cb.toFixed(2)} (${grade(cb)})`;
        };
        set(this.color);
        q('.mc-pick').oninput = (e) => set(e.target.value);
        q('.mc-hex').oninput = (e) => { let v = e.target.value.trim(); if (/^#?[0-9a-f]{3}$/i.test(v)) v = '#' + v.replace('#', '').split('').map(c => c + c).join(''); if (/^#?[0-9a-f]{6}$/i.test(v)) set(v.startsWith('#') ? v : '#' + v, 'hex'); };
        q('.mc-rgb').oninput = (e) => { const m = /(\d+)\D+(\d+)\D+(\d+)/.exec(e.target.value); if (m) set(self.rgbToHex(+m[1], +m[2], +m[3]), 'rgb'); };
        q('.mc-hsl').oninput = (e) => { const m = /(\d+)\D+(\d+)\D+(\d+)/.exec(e.target.value); if (m) { const c = self.hslToRgb(+m[1], +m[2], +m[3]); set(self.rgbToHex(c[0], c[1], c[2]), 'hsl'); } };
        q('.mc-eye').onclick = async () => { const h = await Lite6.pickColor(); if (h) set(h); };
        q('.mc-save').onclick = () => { const p = Lite6.get('mt_palette', []).filter(c => c !== self.color); p.unshift(self.color); Lite6.set('mt_palette', p.slice(0, 18)); self.draw_color(box); };
        box.onclick = (e) => {
            const cp = e.target.closest('[data-copy]');
            if (cp) { const v = q('.mc-' + cp.dataset.copy).value; try { navigator.clipboard.writeText(v); cp.textContent = '✓'; setTimeout(() => cp.textContent = '⧉', 900); } catch (er) {} return; }
            const c = e.target.closest('[data-c]'); if (c) set(c.dataset.c);
        };
    },

    convert: function (cat, v, from, to) {
        const c = this.UNITS[cat];
        if (c.special) {
            let k;
            if (from === '°C') k = v + 273.15; else if (from === '°F') k = (v - 32) * 5 / 9 + 273.15; else k = v;
            if (to === '°C') return k - 273.15; if (to === '°F') return (k - 273.15) * 9 / 5 + 32; return k;
        }
        return v * c.u[from] / c.u[to];
    },
    fmtNum: (n) => { if (!isFinite(n)) return '—'; const a = Math.abs(n); if (a !== 0 && (a >= 1e12 || a < 1e-6)) return n.toExponential(6); return String(+n.toPrecision(10)); },
    draw_unit: function (box) {
        const E = Lite6.esc, self = this, idx = Object.keys(this.UNITS).indexOf(this.cat);
        const cat = this.UNITS[this.cat], keys = Object.keys(cat.u);
        box.innerHTML = `<div style="display:flex;flex-direction:column;gap:10px">
            <select class="mu-cat">${Object.keys(this.UNITS).map(k => `<option value="${k}"${k === this.cat ? ' selected' : ''}>${E(L.apply(null, this.UNITS[k].n))}</option>`).join('')}</select>
            <div class="l4-row"><input class="mu-v l4-grow" type="number" value="1" step="any"><select class="mu-f">${keys.map((k, i) => `<option${i === (this.cat === 'temp' ? 0 : Math.min(2, keys.length - 1)) ? ' selected' : ''}>${k}</option>`).join('')}</select></div>
            <div class="l4-row"><button class="mu-sw" title="${E(tl('l.minitools.swap'))}">⇅</button><span class="l4-grow"></span></div>
            <div class="l4-row"><input class="mu-r l4-grow" readonly><select class="mu-t">${keys.map((k, i) => `<option${i === (this.cat === 'temp' ? 1 : Math.min(3, keys.length - 1)) ? ' selected' : ''}>${k}</option>`).join('')}</select><button class="mu-cp" title="${E(tl('l.airdrop.copy'))}">⧉</button></div>
            <div class="mu-tbl l4-card" style="font-size:12px"></div></div>`;
        const q = s => box.querySelector(s);
        const calc = () => {
            const v = parseFloat(q('.mu-v').value), f = q('.mu-f').value, t = q('.mu-t').value;
            q('.mu-r').value = isNaN(v) ? '' : self.fmtNum(self.convert(self.cat, v, f, t));
            q('.mu-tbl').innerHTML = isNaN(v) ? '' : keys.filter(k => k !== f).map(k => `<div class="l4-row" style="justify-content:space-between"><span class="l4-mut">${E(k)}</span><span>${E(self.fmtNum(self.convert(self.cat, v, f, k)))}</span></div>`).join('');
        };
        q('.mu-cat').onchange = (e) => { self.cat = e.target.value; self.draw_unit(box); };
        ['.mu-v', '.mu-f', '.mu-t'].forEach(s => q(s).oninput = q(s).onchange = calc);
        q('.mu-sw').onclick = () => { const f = q('.mu-f'), t = q('.mu-t'), a = f.value; f.value = t.value; t.value = a; calc(); };
        q('.mu-cp').onclick = () => { try { navigator.clipboard.writeText(q('.mu-r').value); } catch (e) {} };
        calc();
    },

    draw_date: function (box) {
        const E = Lite6.esc, today = new Date().toISOString().slice(0, 10);
        box.innerHTML = `<div style="display:flex;flex-direction:column;gap:12px">
            <div class="l4-card"><b>${E(tl('l.minitools.between_two_dates'))}</b>
                <div class="l4-row" style="margin-top:8px"><input type="date" class="md-a" value="${today}"><span>→</span><input type="date" class="md-b" value="${today}"></div>
                <div class="md-r" style="margin-top:8px;font-size:15px"></div></div>
            <div class="l4-card"><b>${E(tl('l.minitools.add_subtract_days'))}</b>
                <div class="l4-row" style="margin-top:8px"><input type="date" class="md-c" value="${today}"><input type="number" class="md-n" value="30" style="width:90px"><span class="l4-mut">${E(tl('l.minitools.days'))}</span></div>
                <div class="md-r2" style="margin-top:8px;font-size:15px"></div></div></div>`;
        const q = s => box.querySelector(s), loc = typeof getCurrentLocale === 'function' ? getCurrentLocale() : undefined;
        const calc = () => {
            const a = new Date(q('.md-a').value + 'T00:00:00'), b = new Date(q('.md-b').value + 'T00:00:00');
            if (!isNaN(a) && !isNaN(b)) {
                const days = Math.round((b - a) / 86400000); const x = days < 0 ? b : a, y = days < 0 ? a : b;
                let mo = (y.getFullYear() - x.getFullYear()) * 12 + y.getMonth() - x.getMonth(), t = new Date(x); t.setMonth(t.getMonth() + mo); if (t > y) { mo--; t = new Date(x); t.setMonth(t.getMonth() + mo); }
                const rest = Math.round((y - t) / 86400000);
                q('.md-r').innerHTML = `<b>${Math.abs(days)}</b> ${E(tl('l.minitools.days'))} · ${Math.floor(Math.abs(days) / 7)} ${E(tl('l.minitools.weeks'))} · ${Math.floor(mo / 12)} ${E(tl('l.minitools.yr'))} ${mo % 12} ${E(tl('l.minitools.mo'))} ${rest} ${E(tl('l.minitools.days'))}`;
            } else q('.md-r').textContent = '';
            const c = new Date(q('.md-c').value + 'T00:00:00'), n = parseInt(q('.md-n').value);
            if (!isNaN(c) && !isNaN(n)) { c.setDate(c.getDate() + n); q('.md-r2').innerHTML = `<b>${E(c.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</b>`; } else q('.md-r2').textContent = '';
        };
        box.querySelectorAll('input').forEach(i => i.oninput = calc); calc();
    },
    teardown: function () { this.host = null; }
};
LiteApps.register('minitools', { setup: (win, body) => MiniToolsApp.render(body), teardown: () => MiniToolsApp.teardown() });
