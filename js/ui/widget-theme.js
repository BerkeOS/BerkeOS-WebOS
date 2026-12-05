(function () {
    'use strict';
    const KEY = 'berkeos_widget_theme';
    const NIGHT = { c: ['#5b6cff', '#8b3dff', '#1d6fb8', '#12304f'], op: 82, blur: 26, r: 24 };
    const DEF = { mode: 'custom', c: ['#000000', '#000000', '#000000', '#000000'], op: 20, blur: 41, r: 40 };
    const hex = (v, d) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)) ? v : d;
    const clamp = (v, a, b, d) => { v = parseInt(v, 10); return isFinite(v) ? Math.max(a, Math.min(b, v)) : d; };
    const sk = () => (typeof SystemUsers !== 'undefined' && SystemUsers.key) ? SystemUsers.key(KEY) : KEY;

    const WT = {
        get() {
            let o = null; try { o = JSON.parse(localStorage.getItem(sk()) || 'null'); } catch (e) {}
            o = (o && typeof o === 'object') ? o : {};
            return {
                mode: ['default', 'night', 'custom'].indexOf(o.mode) >= 0 ? o.mode : DEF.mode,
                c: [0, 1, 2, 3].map(i => hex(o.c && o.c[i], DEF.c[i])),
                op: clamp(o.op, 20, 100, DEF.op), blur: clamp(o.blur, 0, 60, DEF.blur), r: clamp(o.r, 0, 40, DEF.r)
            };
        },
        set(patch) { const s = Object.assign(this.get(), patch); try { localStorage.setItem(sk(), JSON.stringify(s)); } catch (e) {} this.apply(); return s; },
        reset() { try { localStorage.removeItem(sk()); } catch (e) {} this.apply(); },
        values(s) { return s.mode === 'night' ? NIGHT : s; },
        apply() {
            const s = this.get(), h = document.documentElement, st = h.style;
            if (s.mode === 'default') {
                h.removeAttribute('data-wt');
                ['--wt-c1', '--wt-c2', '--wt-c3', '--wt-c4', '--wt-op', '--wt-blur', '--wt-r'].forEach(p => st.removeProperty(p));
                return;
            }
            const v = this.values(s);
            h.setAttribute('data-wt', s.mode);
            v.c.forEach((c, i) => st.setProperty('--wt-c' + (i + 1), c));
            st.setProperty('--wt-op', v.op + '%'); st.setProperty('--wt-blur', v.blur + 'px'); st.setProperty('--wt-r', v.r + 'px');
        },
        section() {
            const s = this.get(), v = this.values(s), on = (m) => s.mode === m ? ' on' : '';
            const cl = [tl('l.widget_theme.top_left'), tl('l.widget_theme.top_right'), tl('l.widget_theme.bottom_right'), tl('l.widget_theme.bottom_left')];
            return '<div class="settings-section" id="wt-section"><h4>🧩 ' + tl('l.widget_theme.widget_customization') + '</h4>' +
                '<div style="color:#888;font-size:11.5px;margin-bottom:10px;">' + tl('l.widget_theme.set_the_colour_of_the_weather_music_cloc') + '</div>' +
                '<div class="wt-modes">' +
                '<button class="wt-card' + on('default') + '" data-wt-mode="default"><div class="wt-sw s0"></div>' + tl('l.widget_theme.fixed_1') + '<small>' + tl('l.widget_theme.current_colours') + '</small></button>' +
                '<button class="wt-card' + on('night') + '" data-wt-mode="night"><div class="wt-sw s1"></div>' + tl('l.widget_theme.fixed_2') + '<small>' + tl('l.widget_theme.night_glass') + '</small></button>' +
                '<button class="wt-card' + on('custom') + '" data-wt-mode="custom"><div class="wt-sw" id="wt-sw-c" style="background:' + this.grad(s.c) + '"></div>🎨 ' + tl('l.widget_theme.customize_colours') + '<small>' + tl('l.widget_theme.4_colours_blur_opacity') + '</small></button></div>' +
                '<div class="wt-custom" id="wt-custom"' + (s.mode === 'custom' ? '' : ' hidden') + '>' +
                '<div class="wt-cols">' + cl.map((n, i) => '<label>' + n + '<input type="color" data-wt-c="' + i + '" value="' + s.c[i] + '"></label>').join('') + '</div>' +
                '<div class="wt-prev" id="wt-prev" style="background:' + this.grad(s.c, s.op) + ';backdrop-filter:blur(' + s.blur + 'px);border-radius:' + s.r + 'px">' + tl('l.widget_theme.preview') + '</div>' +
                '<div class="appearance-row"><label>🌫️ Blur <span id="wt-blur-v">' + s.blur + 'px</span></label><input type="range" data-wt-r="blur" min="0" max="60" step="1" value="' + s.blur + '"></div>' +
                '<div class="appearance-row"><label>💧 ' + tl('l.widget_theme.opacity') + ' <span id="wt-op-v">' + s.op + '%</span></label><input type="range" data-wt-r="op" min="20" max="100" step="1" value="' + s.op + '"></div>' +
                '<div class="appearance-row"><label>🔲 ' + tl('l.widget_theme.corner_radius') + ' <span id="wt-r-v">' + s.r + 'px</span></label><input type="range" data-wt-r="r" min="0" max="40" step="1" value="' + s.r + '"></div>' +
                '</div></div>';
        },
        grad(c, op) { const a = (op == null ? 100 : op) / 100, rgba = (h) => 'rgba(' + parseInt(h.slice(1, 3), 16) + ',' + parseInt(h.slice(3, 5), 16) + ',' + parseInt(h.slice(5, 7), 16) + ',' + a + ')'; return 'linear-gradient(135deg,' + rgba(c[0]) + ',' + rgba(c[1]) + ' 35%,' + rgba(c[2]) + ' 70%,' + rgba(c[3]) + ')'; },
        wire() {
            const root = document.getElementById('wt-section'); if (!root || root._w) return; root._w = 1;
            const refresh = () => {
                const s = this.get(), p = document.getElementById('wt-prev'), sw = document.getElementById('wt-sw-c');
                if (p) { p.style.background = this.grad(s.c, s.op); p.style.backdropFilter = 'blur(' + s.blur + 'px)'; p.style.borderRadius = s.r + 'px'; }
                if (sw) sw.style.background = this.grad(s.c);
            };
            root.addEventListener('click', (e) => {
                const b = e.target.closest('[data-wt-mode]'); if (!b) return;
                const m = b.dataset.wtMode; this.set({ mode: m });
                root.querySelectorAll('[data-wt-mode]').forEach(x => x.classList.toggle('on', x === b));
                const cu = document.getElementById('wt-custom'); if (cu) cu.hidden = m !== 'custom'; refresh();
            });
            root.addEventListener('input', (e) => {
                const t = e.target;
                if (t.dataset.wtC !== undefined) { const c = this.get().c.slice(); c[+t.dataset.wtC] = t.value; this.set({ mode: 'custom', c: c }); refresh(); }
                else if (t.dataset.wtR) {
                    const k = t.dataset.wtR; this.set({ mode: 'custom', [k]: +t.value });
                    const lab = document.getElementById('wt-' + (k === 'blur' ? 'blur' : k === 'op' ? 'op' : 'r') + '-v'); if (lab) lab.textContent = t.value + (k === 'op' ? '%' : 'px'); refresh();
                }
            });
        }
    };
    window.WidgetTheme = WT;
    WT.apply();
    window.addEventListener('storage', (e) => { if (e.key && e.key.indexOf(KEY) >= 0) WT.apply(); });
})();
