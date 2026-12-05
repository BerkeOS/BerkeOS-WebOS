(function () {
    'use strict';

    const KEY = 'berkeos_notif_fx';
    const DEFAULTS = { on: false, variant: 'border', color: 'type', custom: '#00d4ff', width: 2, glow: 50, radius: 16, pack: 'auto', badge: true, life: true, anim: 'slide', pos: 'br' };
    const VARIANTS = ['border', 'bar', 'neon', 'gradient', 'tint', 'rainbow'];
    const ANIMS = ['slide', 'pop', 'drop', 'fade', 'bounce'];
    const POS = ['br', 'tr', 'bl', 'tl'];
    const PACKS = ['auto', 'lucide', 'tabler'];
    const TYPES = {
        success: { c: '#2ecc71', icon: 'check' },
        error:   { c: '#ff5a5a', icon: 'x' },
        warning: { c: '#ffb84d', icon: 'alert' },
        info:    { c: '#4da3ff', icon: 'info' },
        default: { c: '#00d4ff', icon: 'bell' }
    };
    const T = (k, fb) => (typeof t === 'function' ? t(k, fb) : fb);
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    function load() {
        let raw = {};
        try { raw = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { raw = {}; }
        const c = Object.assign({}, DEFAULTS, raw);
        c.on = c.on === true;
        if (VARIANTS.indexOf(c.variant) < 0) c.variant = DEFAULTS.variant;
        if (ANIMS.indexOf(c.anim) < 0) c.anim = DEFAULTS.anim;
        if (POS.indexOf(c.pos) < 0) c.pos = DEFAULTS.pos;
        if (PACKS.indexOf(c.pack) < 0) c.pack = DEFAULTS.pack;
        if (c.color !== 'custom') c.color = 'type';
        if (!/^#[0-9a-fA-F]{6}$/.test(String(c.custom))) c.custom = DEFAULTS.custom;
        c.width = Math.max(1, Math.min(6, +c.width || DEFAULTS.width));
        c.glow = Math.max(0, Math.min(100, isNaN(+c.glow) ? DEFAULTS.glow : +c.glow));
        c.radius = Math.max(0, Math.min(32, isNaN(+c.radius) ? DEFAULTS.radius : +c.radius));
        c.badge = c.badge !== false; c.life = c.life !== false;
        return c;
    }
    function save(c) { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {  } }

    function typeOf(entry) {
        if (entry && entry.critical) return 'error';
        const ic = String((entry && entry.icon) || '').replace(/\uFE0F/g, '');
        if (/✅|✔|✓|🎉|🏆/.test(ic)) return 'success';
        if (/❌|⛔|🚫|✖/.test(ic)) return 'error';
        if (/⚠|❗|‼/.test(ic)) return 'warning';
        if (/ℹ|💡/.test(ic)) return 'info';
        return 'default';
    }
    function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }

    function iconHtml(name, size, pack) {
        try {
            if (typeof IconSettings === 'undefined') return '';
            let p = pack;
            if (p === 'auto') { const g = IconSettings.get().pack; p = (g === 'tabler') ? 'tabler' : 'lucide'; }
            return IconSettings.render(name, { size, pack: p });
        } catch (e) { return ''; }
    }

    const NotifFx = {
        get: load,
        set(partial) { const c = Object.assign(load(), partial); save(c); this.applyContainer(); return c; },
        reset() { try { localStorage.removeItem(KEY); } catch (e) {  } this.applyContainer(); },

        applyContainer() {
            const box = document.getElementById('notification-container'); if (!box) return;
            POS.forEach(p => box.classList.remove('ns-pos-' + p));
            const c = load();
            if (c.on && c.pos !== 'br') box.classList.add('ns-pos-' + c.pos);
        },

        decorate(el, entry, lifetime) {
            const c = load(); if (!c.on || !el) return;
            const type = typeOf(entry), ty = TYPES[type];
            const color = c.color === 'custom' ? c.custom : ty.c;
            const [r, g, b] = hexToRgb(color);
            el.classList.add('ns-on', 'ns-v-' + c.variant, 'ns-a-' + c.anim, 'ns-t-' + type);
            el.style.setProperty('--ns-c', color);
            el.style.setProperty('--ns-rgb', r + ',' + g + ',' + b);
            el.style.setProperty('--ns-w', c.width + 'px');
            el.style.setProperty('--ns-glow', (c.glow / 100).toFixed(2));
            el.style.setProperty('--notif-radius', c.radius + 'px');

            if (c.pack !== 'auto' && window.NOTIF_EMOJI_ICON) {
                const raw = String((entry && entry.icon) || '').trim();
                const nm = window.NOTIF_EMOJI_ICON[raw] || window.NOTIF_EMOJI_ICON[raw.replace(/\uFE0F/g, '')];
                const holder = el.querySelector('.icon');
                if (nm && holder) { const h = iconHtml(nm, 22, c.pack); if (h) holder.innerHTML = h; }
            }
            if (c.badge) {
                const h = iconHtml(ty.icon, 14, c.pack);
                if (h) { const bd = document.createElement('span'); bd.className = 'ns-badge'; bd.setAttribute('aria-hidden', 'true'); bd.innerHTML = h; el.appendChild(bd); }
            }
            if (c.life && lifetime > 0) {
                const bar = document.createElement('span'); bar.className = 'ns-life';
                bar.style.animationDuration = lifetime + 'ms';
                el.appendChild(bar);
                el.addEventListener('mouseenter', () => { bar.style.animation = 'none'; bar.style.transform = 'scaleX(1)'; });
                el.addEventListener('mouseleave', () => { bar.style.transform = ''; bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = 'nsLife 2500ms linear forwards'; });
            }
        },

        test() {
            if (typeof showNotification !== 'function') return;
            const k = [['✅', 'ok'], ['❌', 'err'], ['⚠️', 'warn'], ['ℹ️', 'info']];
            k.forEach(([ic, id], i) => setTimeout(() => showNotification(T('nstyle.test_' + id + '_t', id), T('nstyle.test_msg', 'Bildirim stili önizlemesi'), ic, false, { urgent: true }), i * 450));
        },

        renderSettings() {
            const c = load();
            const opt = (list, cur, prefix) => list.map(v => `<option value="${v}" ${cur === v ? 'selected' : ''}>${esc(T('nstyle.' + prefix + v, v))}</option>`).join('');
            const sel = 'padding:6px 10px;border-radius:8px;background:rgba(255,255,255,.06);color:#fff;border:1px solid rgba(255,255,255,.1);';
            const row = (label, ctl) => `<label class="ns-row" style="display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:13px;color:#ccc;margin-top:10px;"><span>${esc(label)}</span>${ctl}</label>`;
            const dis = c.on ? '' : 'opacity:.45;pointer-events:none;';
            return `
                <div class="settings-section" id="ns-section">
                    <h4>${IconSettings.render('bell', { size: 16 })} ${esc(T('nstyle.h', 'Bildirim Stili'))}</h4>
                    <div style="color:#888;font-size:11.5px;margin-bottom:10px;">${esc(T('nstyle.desc', 'Bildirimlere renkli kenar, farklı varyantlar, tür rozeti ve animasyon ekler. Varsayılan olarak kapalıdır.'))}</div>
                    <label style="display:flex;align-items:center;justify-content:space-between;background:rgba(255,255,255,.05);padding:10px;border-radius:8px;font-size:13px;color:#ddd;">
                        <span>${esc(T('nstyle.enable', 'Bildirim stilini etkinleştir'))}</span>
                        <input type="checkbox" id="ns-on" ${c.on ? 'checked' : ''}>
                    </label>
                    <div id="ns-body" style="${dis}">
                        ${row(T('nstyle.variant', 'Varyant'), `<select id="ns-variant" style="${sel}">${opt(VARIANTS, c.variant, 'v_')}</select>`)}
                        ${row(T('nstyle.color', 'Renk'), `<select id="ns-color" style="${sel}">${opt(['type', 'custom'], c.color, 'c_')}</select>`)}
                        ${row(T('nstyle.custom_color', 'Özel renk'), `<input type="color" id="ns-custom" value="${esc(c.custom)}" ${c.color === 'custom' ? '' : 'disabled'} style="width:48px;height:28px;border:0;background:none;">`)}
                        ${row(T('nstyle.width', 'Kenar kalınlığı') + ' ', `<span style="display:flex;align-items:center;gap:8px;"><input type="range" id="ns-width" min="1" max="6" value="${c.width}"><b id="ns-width-v" style="min-width:26px;text-align:right;">${c.width}px</b></span>`)}
                        ${row(T('nstyle.glow', 'Parlama'), `<span style="display:flex;align-items:center;gap:8px;"><input type="range" id="ns-glow" min="0" max="100" value="${c.glow}"><b id="ns-glow-v" style="min-width:34px;text-align:right;">${c.glow}%</b></span>`)}
                        ${row(T('nstyle.radius', 'Köşe yuvarlaklığı'), `<span style="display:flex;align-items:center;gap:8px;"><input type="range" id="ns-radius" min="0" max="32" value="${c.radius}"><b id="ns-radius-v" style="min-width:34px;text-align:right;">${c.radius}px</b></span>`)}
                        ${row(T('nstyle.pack', 'İkon paketi'), `<select id="ns-pack" style="${sel}">${opt(PACKS, c.pack, 'p_')}</select>`)}
                        ${row(T('nstyle.badge', 'Tür rozeti göster'), `<input type="checkbox" id="ns-badge" ${c.badge ? 'checked' : ''}>`)}
                        ${row(T('nstyle.life', 'Kalan süre çubuğu'), `<input type="checkbox" id="ns-life" ${c.life ? 'checked' : ''}>`)}
                        ${row(T('nstyle.anim', 'Giriş animasyonu'), `<select id="ns-anim" style="${sel}">${opt(ANIMS, c.anim, 'a_')}</select>`)}
                        ${row(T('nstyle.pos', 'Ekran köşesi'), `<select id="ns-pos" style="${sel}">${opt(POS, c.pos, 'pos_')}</select>`)}
                        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;">
                            <button class="btn-secondary" id="ns-test" style="padding:7px 16px;font-size:12.5px;">${IconSettings.render('play', { size: 14 })} ${esc(T('nstyle.test', 'Önizle'))}</button>
                            <button class="btn-secondary" id="ns-reset" style="padding:7px 16px;font-size:12.5px;">${IconSettings.render('refresh', { size: 14 })} ${esc(T('nstyle.reset', 'Varsayılana dön'))}</button>
                        </div>
                    </div>
                </div>`;
        },
        wireSettings() {
            const $ = (id) => document.getElementById(id); if (!$('ns-on')) return;
            const body = $('ns-body');
            const upd = (p) => this.set(p);
            $('ns-on').addEventListener('change', e => { upd({ on: e.target.checked }); if (body) { body.style.opacity = e.target.checked ? '' : '.45'; body.style.pointerEvents = e.target.checked ? '' : 'none'; } if (e.target.checked) this.test(); });
            const bind = (id, key, num) => $(id)?.addEventListener('change', e => upd({ [key]: num ? +e.target.value : e.target.value }));
            bind('ns-variant', 'variant'); bind('ns-pack', 'pack'); bind('ns-anim', 'anim'); bind('ns-pos', 'pos');
            $('ns-color')?.addEventListener('change', e => { upd({ color: e.target.value }); if ($('ns-custom')) $('ns-custom').disabled = e.target.value !== 'custom'; });
            $('ns-custom')?.addEventListener('input', e => upd({ custom: e.target.value }));
            [['ns-width', 'width', 'px'], ['ns-glow', 'glow', '%'], ['ns-radius', 'radius', 'px']].forEach(([id, key, u]) => $(id)?.addEventListener('input', e => { $(id + '-v').textContent = e.target.value + u; upd({ [key]: +e.target.value }); }));
            $('ns-badge')?.addEventListener('change', e => upd({ badge: e.target.checked }));
            $('ns-life')?.addEventListener('change', e => upd({ life: e.target.checked }));
            $('ns-test')?.addEventListener('click', () => this.test());
            $('ns-reset')?.addEventListener('click', () => { this.reset(); if (typeof switchSettingsTab === 'function') switchSettingsTab('advanced'); });
        }
    };

    window.NotifFx = NotifFx;
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => NotifFx.applyContainer());
    else NotifFx.applyContainer();
})();
