const CustomTheme = (function () {
    'use strict';
    const KEY_BASE = 'berkeos_custom_theme_def';
    const pre = (u) => (typeof SystemUsers !== 'undefined') ? (u === undefined ? SystemUsers.prefix() : (u === 'Berke' ? '' : 'up_' + u + '_')) : '';
    const KEY = () => pre() + KEY_BASE;
    const PRESETS = {
        dracula: ['Dracula', { bg1: '#282a36', bg2: '#44475a', taskbar: '#21222c', win: '#282a36', accent: '#bd93f9' }],
        nord: ['Nord', { bg1: '#2e3440', bg2: '#4c566a', taskbar: '#2e3440', win: '#3b4252', accent: '#88c0d0' }],
        sunset: ['Sunset', { bg1: '#2b1055', bg2: '#d4506b', taskbar: '#1d0b3a', win: '#2b1055', accent: '#ffb86b' }],
        mint: ['Mint', { bg1: '#0b3d2e', bg2: '#1f7a5c', taskbar: '#0b2a20', win: '#12382c', accent: '#5eead4' }],
        rose: ['Rose', { bg1: '#3b0a24', bg2: '#8a2c55', taskbar: '#2a0718', win: '#3b0a24', accent: '#fb7185' }],
        mono: ['Mono', { bg1: '#111111', bg2: '#333333', taskbar: '#0d0d0d', win: '#1a1a1a', accent: '#e5e5e5' }],
        daylight: ['Daylight', { bg1: '#eef2f7', bg2: '#cfd8e3', taskbar: '#f5f7fa', win: '#ffffff', accent: '#2563eb' }]
    };
    const NAME = 'BerkeCustom';
    const DEFAULTS = { bg1: '#0a0a1a', bg2: '#2d1b4e', useBg: true, taskbar: '#0a0a1a', taskbarA: 85, win: '#141428', winA: 92, accent: '#00d4ff' };
    let def = Object.assign({}, DEFAULTS), mo = null;
    const esc = (s) => (typeof Security !== 'undefined' && Security.escapeHtml) ? Security.escapeHtml(String(s)) : String(s);
    const isHex = (v) => /^#[0-9a-fA-F]{6}$/.test(String(v));

    function sanitize(d) {
        if (!d || typeof d !== 'object') return null;
        const o = Object.assign({}, DEFAULTS);
        ['bg1', 'bg2', 'taskbar', 'win', 'accent'].forEach(k => { if (isHex(d[k])) o[k] = d[k]; });
        if (typeof d.useBg === 'boolean') o.useBg = d.useBg;
        ['taskbarA', 'winA'].forEach(k => { const n = +d[k]; if (!isNaN(n)) o[k] = Math.max(10, Math.min(100, Math.round(n))); });
        return o;
    }
    function load() {
        try {
            const d = JSON.parse(localStorage.getItem(KEY()) || 'null');
            if (d && typeof d === 'object') {
                const o = Object.assign({}, DEFAULTS);
                ['bg1', 'bg2', 'taskbar', 'win', 'accent'].forEach(k => { if (isHex(d[k])) o[k] = d[k]; });
                if (typeof d.useBg === 'boolean') o.useBg = d.useBg;
                ['taskbarA', 'winA'].forEach(k => { const n = +d[k]; if (!isNaN(n)) o[k] = Math.max(10, Math.min(100, Math.round(n))); });
                def = o;
            }
        } catch (e) {}
    }
    function save() { try { localStorage.setItem(KEY(), JSON.stringify(def)); } catch (e) {} }
    function rgba(hex, a) {
        const n = parseInt(hex.slice(1), 16);
        return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${(a / 100).toFixed(2)})`;
    }
    function rebuild() {
        if (typeof Themes === 'undefined') return;
        Themes[NAME] = {
            background: `linear-gradient(135deg, ${def.bg1}, ${def.bg2})`,
            taskbar: rgba(def.taskbar, def.taskbarA),
            window: rgba(def.win, def.winA),
            accent: def.accent
        };
    }

    const isCurrent = () => (typeof BerkeOS !== 'undefined' && BerkeOS.store && BerkeOS.store.theme === NAME);

    function paintWindow(w) { if (w && w.classList && w.classList.contains('window') && Themes[NAME]) w.style.background = Themes[NAME].window; }
    function observe() {
        if (mo) return;
        const c = document.getElementById('window-container');
        if (!c) return;
        mo = new MutationObserver(list => list.forEach(m => m.addedNodes.forEach(paintWindow)));
        mo.observe(c, { childList: true });
    }
    function stopObserve() { if (mo) { mo.disconnect(); mo = null; } }

    function afterApply(userPicked) {
        document.documentElement.style.setProperty('--accent-color', def.accent);
        observe();
        try {
            const key = (typeof wpKey === 'function') ? wpKey : (n) => 'berkeos_' + n;
            const bg = document.getElementById('bg-container');
            if (def.useBg) {
            } else if (bg) {
                const url = localStorage.getItem(key('wallpaper_url'));
                const solid = localStorage.getItem(key('wallpaper_solid'));
                if (url && Security.isSafeWallpaperSource(url)) { bg.style.background = 'none'; bg.style.backgroundImage = `url("${url}")`; if (typeof applyWallpaperFit === 'function') applyWallpaperFit(localStorage.getItem(key('wallpaper_fit')) || 'cover', false); }
                else if (solid) { bg.style.backgroundImage = 'none'; bg.style.background = solid; }
            }
        } catch (e) {}
    }

    function set(patch, live) {
        Object.assign(def, patch); save(); rebuild();
        if (live !== false && isCurrent()) applyTheme(NAME);
    }
    function reset() { def = Object.assign({}, DEFAULTS); save(); rebuild(); if (isCurrent()) applyTheme(NAME); }
    function preset(id) { const p = PRESETS[id]; if (!p) return; set(Object.assign({}, p[1], { useBg: true }), false); applyTheme(NAME, true); refresh(); }
    function exportTheme() {
        const blob = new Blob([JSON.stringify({ app: 'BerkeOS', type: 'custom-theme', version: 1, theme: def }, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = 'berkeos-theme.json';
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1500);
    }
    function importTheme() {
        const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/json,.json'; inp.style.display = 'none';
        document.body.appendChild(inp);
        inp.addEventListener('change', () => {
            const f = inp.files && inp.files[0]; inp.remove(); if (!f || f.size > 100000) return;
            const r = new FileReader();
            r.onload = () => {
                try {
                    const o = JSON.parse(r.result);
                    const d = sanitize(o && o.type === 'custom-theme' ? o.theme : o);
                    if (!d) throw new Error('bad');
                    set(d, false); applyTheme(NAME, true); refresh();
                } catch (e) { if (typeof showNotification === 'function') showNotification('🎨', t('ctheme.invalid_theme_file', 'Geçersiz tema dosyası.'), '⚠️'); }
            };
            r.readAsText(f);
        });
        inp.click();
    }
    function gradientFor(username) {
        try {
            const p = pre(username);
            const sel = localStorage.getItem(p + 'berkeos_user_theme') || (p === '' ? localStorage.getItem('berkeos_theme') : '');
            if (sel !== NAME) return '';
            const d = sanitize(JSON.parse(localStorage.getItem(p + KEY_BASE) || 'null')) || DEFAULTS;
            return `linear-gradient(135deg, ${d.bg1}, ${d.bg2})`;
        } catch (e) { return ''; }
    }
    const refresh = () => { if (typeof switchSettingsTab === 'function') switchSettingsTab('personalization'); };

    function renderSettings() {
        const row = (label, inner) => `<div style="display:flex;align-items:center;gap:10px;margin-top:10px;"><span style="flex:0 0 150px;color:#ccc;font-size:12.5px;">${esc(label)}</span>${inner}</div>`;
        const col = (id, v) => `<input type="color" id="${id}" value="${v}" style="width:46px;height:30px;border:none;background:none;padding:0;cursor:pointer;">`;
        const rng = (id, v) => `<input type="range" id="${id}" min="10" max="100" step="1" value="${v}" style="flex:1;"><span id="${id}-v" style="width:38px;color:#888;font-size:12px;">${v}%</span>`;
        const on = isCurrent();
        return `
            <div class="settings-section">
                <h4>${IconSettings.render('palette', { size: 16 })} ${esc(t('ctheme.custom_theme', 'Özel Tema'))}</h4>
                <p style="color:#888;font-size:12px;margin:6px 0 0;">${esc(t('ctheme.a_readymade_theme_like_berkedark', 'BerkeDark gibi hazır bir tema; ama renkleri sen belirlersin. Değişiklikler kaydedilir ve tema seçiliyken anında uygulanır.'))}</p>
                ${row(t('ctheme.background_color_1', 'Arka plan rengi 1'), col('ct-bg1', def.bg1))}
                ${row(t('ctheme.background_color_2', 'Arka plan rengi 2'), col('ct-bg2', def.bg2))}
                ${row(t('ctheme.use_this_background_instead_of', 'Duvar kağıdı yerine bu arka planı kullan'), `<input type="checkbox" id="ct-usebg" ${def.useBg ? 'checked' : ''}>`)}
                ${row(t('ctheme.taskbar_color', 'Alt bar rengi'), col('ct-tb', def.taskbar))}
                ${row(t('ctheme.taskbar_opacity', 'Alt bar opaklığı'), rng('ct-tba', def.taskbarA))}
                ${row(t('ctheme.window_color', 'Pencere rengi'), col('ct-win', def.win))}
                ${row(t('ctheme.window_opacity', 'Pencere opaklığı'), rng('ct-wina', def.winA))}
                ${row(t('ctheme.accent_color', 'Vurgu rengi'), col('ct-acc', def.accent))}
                <div style="display:flex;gap:6px;margin-top:12px;flex-wrap:wrap;align-items:center;">
                    <span style="color:#888;font-size:12px;">${esc(t('ctheme.presets', 'Hazır paletler:'))}</span>
                    ${Object.keys(PRESETS).map(id => `<button class="btn-secondary" style="padding:4px 10px;font-size:12px;" onclick="CustomTheme.preset('${id}')"><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${PRESETS[id][1].accent};margin-right:5px;"></span>${esc(PRESETS[id][0])}</button>`).join('')}
                </div>
                <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap;">
                    <button class="btn-primary" onclick="applyTheme('BerkeCustom', true)" style="padding:8px 16px;">${on ? '✅ ' : ''}${esc(t('ctheme.apply_custom_theme', 'Özel Temayı Uygula'))}</button>
                    <button class="btn-secondary" onclick="CustomTheme.reset(); CustomTheme.refresh();" style="padding:8px 16px;">↺ ${esc(t('ctheme.reset', 'Sıfırla'))}</button>
                    <button class="btn-secondary" onclick="CustomTheme.exportTheme()" style="padding:8px 16px;">📥 ${esc(t('ctheme.export', 'Dışa Aktar'))}</button>
                    <button class="btn-secondary" onclick="CustomTheme.importTheme()" style="padding:8px 16px;">📤 ${esc(t('ctheme.import', 'İçe Aktar'))}</button>
                </div>
            </div>`;
    }
    function wireSettings() {
        const g = (id) => document.getElementById(id);
        const bindC = (id, k) => { const el = g(id); if (el) el.addEventListener('input', () => set({ [k]: el.value })); };
        bindC('ct-bg1', 'bg1'); bindC('ct-bg2', 'bg2'); bindC('ct-tb', 'taskbar'); bindC('ct-win', 'win'); bindC('ct-acc', 'accent');
        const bindR = (id, k) => { const el = g(id); if (el) el.addEventListener('input', () => { g(id + '-v').textContent = el.value + '%'; set({ [k]: +el.value }); }); };
        bindR('ct-tba', 'taskbarA'); bindR('ct-wina', 'winA');
        const u = g('ct-usebg'); if (u) u.addEventListener('change', () => set({ useBg: u.checked }));
    }

    function hook() {
        if (typeof window.applyTheme !== 'function' || window.applyTheme._ctHooked) return;
        const orig = window.applyTheme;
        window.applyTheme = function (name, userPicked) {
            if (name === NAME) rebuild();
            const r = orig.apply(this, arguments);
            if (name === NAME && Themes[NAME]) afterApply(!!userPicked); else stopObserve();
            try { if (Themes[name]) localStorage.setItem(pre() + 'berkeos_user_theme', name); } catch (e) {}
            return r;
        };
        window.applyTheme._ctHooked = true;
    }

    function init() {
        load(); rebuild(); hook();
        const restore = () => {
            try {
                const sel = localStorage.getItem(pre() + 'berkeos_user_theme') || (pre() === '' ? localStorage.getItem('berkeos_theme') : '');
                if (sel === NAME && document.getElementById('taskbar')) applyTheme(NAME);
            } catch (e) {}
        };
        const go = () => { setTimeout(restore, 1800); setTimeout(restore, 4500); };
        if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
    }
    init();
    return { get: () => Object.assign({}, def), set, reset, refresh, preset, exportTheme, importTheme, gradientFor, renderSettings, wireSettings, rebuild };
})();
window.CustomTheme = CustomTheme;
