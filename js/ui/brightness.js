(function () {
    'use strict';
    const MIN = 25, MAX = 100, STEP = 5;
    const clamp = (v) => Math.max(MIN, Math.min(MAX, Math.round(Number(v) || MAX)));
    const cur = () => (typeof LiteSys !== 'undefined' ? LiteSys.state.brightness : 100);

    const SUN = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';

    const Brightness = {
        MIN: MIN, MAX: MAX,
        get: cur,
        set: function (v) {
            if (typeof LiteSys === 'undefined') return cur();
            LiteSys.set('brightness', clamp(v));
            this._osd();
            return cur();
        },
        step: function (dir) { return this.set(cur() + dir * STEP); },

        ensureTrayIcon: function () {
            let ic = document.getElementById('brightness-icon');
            if (!ic) {
                const vol = document.getElementById('volume-icon');
                if (!vol || !vol.parentNode) return null;
                ic = document.createElement('span');
                ic.className = 'tray-item icon-svg';
                ic.id = 'brightness-icon';
                ic.innerHTML = SUN;
                vol.parentNode.insertBefore(ic, vol);
            }
            if (!ic._brWired) {
                ic._brWired = true;
                ic.addEventListener('click', (e) => { e.stopPropagation(); Brightness.togglePopup(); });
                ic.addEventListener('wheel', (e) => { e.preventDefault(); Brightness.step(e.deltaY < 0 ? 1 : -1); }, { passive: false });
            }
            this._syncIcon();
            return ic;
        },
        _syncIcon: function () {
            const ic = document.getElementById('brightness-icon');
            if (ic) ic.title = tl('l.brightness.brightness') + ': ' + cur() + '%';
        },

        togglePopup: function () {
            const ex = document.getElementById('brightness-popup');
            if (ex) { ex.remove(); return; }
            const s = (typeof LiteSys !== 'undefined') ? LiteSys.state : { brightness: 100, night: false, nightLevel: 50 };
            const pop = document.createElement('div');
            pop.id = 'brightness-popup';
            pop.className = 'volume-slider';
            pop.style.right = '90px';
            pop.innerHTML = `
                <div style="color:#fff;font-size:14px;margin-bottom:8px;">☀️ ${tl('l.brightness.brightness')}</div>
                <input type="range" id="br-pop-range" min="${MIN}" max="${MAX}" step="1" value="${s.brightness}">
                <div style="display:flex;justify-content:space-between;margin-top:4px;">
                    <span style="color:#666;font-size:11px;">🌑</span>
                    <span id="br-pop-label" style="color:#fff;font-size:13px;">${s.brightness}%</span>
                    <span style="color:#666;font-size:11px;">☀️</span>
                </div>
                <label style="display:flex;align-items:center;gap:8px;margin-top:10px;color:#ccc;font-size:12.5px;cursor:pointer;">
                    <input type="checkbox" id="br-pop-night" ${s.night ? 'checked' : ''}> 🌆 ${tl('l.brightness.night_mode')}
                </label>`;
            document.body.appendChild(pop);
            const range = pop.querySelector('#br-pop-range');
            if (window.ppRangeFill) window.ppRangeFill(range);
            range.addEventListener('input', () => { Brightness.set(range.value); if (window.ppRangeFill) window.ppRangeFill(range); });
            pop.querySelector('#br-pop-night').addEventListener('change', (e) => { if (typeof LiteSys !== 'undefined') LiteSys.set('night', e.target.checked); });
            pop.addEventListener('wheel', (e) => { e.preventDefault(); Brightness.step(e.deltaY < 0 ? 1 : -1); }, { passive: false });
            setTimeout(() => {
                document.addEventListener('click', function closeBr(e) {
                    if (!pop.isConnected) { document.removeEventListener('click', closeBr); return; }
                    if (!pop.contains(e.target) && !e.target.closest('#brightness-icon')) {
                        pop.remove();
                        document.removeEventListener('click', closeBr);
                    }
                });
            }, 10);
        },

        _osd: function () {
            if (document.getElementById('brightness-popup') || document.getElementById('br-set-range')) return;
            let o = document.getElementById('brightness-osd');
            if (!o) {
                o = document.createElement('div');
                o.id = 'brightness-osd';
                o.style.cssText = 'position:fixed;top:28px;left:50%;transform:translateX(-50%);z-index:2147483100;padding:10px 18px;border-radius:14px;background:rgba(10,10,26,.9);color:#fff;font:600 14px system-ui,sans-serif;border:1px solid rgba(255,255,255,.1);box-shadow:0 8px 32px rgba(0,0,0,.4);pointer-events:none;transition:opacity .2s;';
                document.body.appendChild(o);
            }
            o.style.opacity = '1';
            const v = cur();
            o.innerHTML = `☀️ ${v}% <span style="display:inline-block;vertical-align:middle;margin-left:8px;width:90px;height:5px;border-radius:3px;background:rgba(255,255,255,.18);overflow:hidden"><i style="display:block;height:100%;width:${Math.round((v - MIN) / (MAX - MIN) * 100)}%;background:#00D4FF"></i></span>`;
            clearTimeout(this._osdT);
            this._osdT = setTimeout(() => { o.style.opacity = '0'; }, 1200);
        },

        settingsHtml: function () {
            const s = (typeof LiteSys !== 'undefined') ? LiteSys.state : { brightness: 100, night: false, nightLevel: 50 };
            return `
                <div class="settings-section">
                    <h4>☀️ ${tl('l.brightness.screen_brightness')}</h4>
                    <div style="color:#888;font-size:11.5px;margin-top:6px;">${tl('l.brightness.overlays_a_soft_dimming_layer_does_not_c')}</div>
                    <div style="display:flex;align-items:center;gap:12px;margin-top:12px;">
                        <span>🌑</span>
                        <input type="range" id="br-set-range" min="${MIN}" max="${MAX}" step="1" value="${s.brightness}" style="flex:1;accent-color:#00D4FF;">
                        <span>☀️</span>
                        <b id="br-set-val" style="min-width:42px;text-align:right;color:#00D4FF;">${s.brightness}%</b>
                    </div>
                    <div style="display:flex;align-items:center;gap:12px;margin-top:14px;flex-wrap:wrap;">
                        <label style="display:flex;align-items:center;gap:8px;color:#ccc;font-size:13px;cursor:pointer;"><input type="checkbox" id="br-set-night" ${s.night ? 'checked' : ''}> 🌆 ${tl('l.brightness.night_mode_warm_tint')}</label>
                        <input type="range" id="br-set-nightlvl" min="0" max="100" step="1" value="${s.nightLevel}" style="flex:1;min-width:120px;accent-color:#ffb347;" ${s.night ? '' : 'disabled'}>
                        <b id="br-set-nightval" style="min-width:42px;text-align:right;color:#ffb347;">${s.nightLevel}%</b>
                    </div>
                    <button id="br-set-reset" class="btn-secondary" style="margin-top:12px;padding:7px 14px;font-size:12.5px;">↺ ${tl('l.brightness.reset_brightness_100')}</button>
                </div>`;
        },
        wireSettings: function () {
            const $ = (id) => document.getElementById(id);
            const r = $('br-set-range'); if (!r || r._wired) return;
            r._wired = true;
            r.addEventListener('input', () => { Brightness.set(r.value); $('br-set-val').textContent = cur() + '%'; });
            const n = $('br-set-night'), nl = $('br-set-nightlvl');
            n.addEventListener('change', () => { LiteSys.set('night', n.checked); nl.disabled = !n.checked; });
            nl.addEventListener('input', () => { LiteSys.set('nightLevel', nl.value); $('br-set-nightval').textContent = nl.value + '%'; });
            $('br-set-reset').addEventListener('click', () => { Brightness.set(100); r.value = 100; $('br-set-val').textContent = '100%'; });
            const sync = () => {
                if (!r.isConnected) { document.removeEventListener('lite-sys-change', sync); return; }
                r.value = cur(); $('br-set-val').textContent = cur() + '%';
                n.checked = !!LiteSys.state.night; nl.disabled = !n.checked;
            };
            document.addEventListener('lite-sys-change', sync);
        },

        init: function () {
            this.ensureTrayIcon();
            document.addEventListener('lite-sys-change', (e) => {
                this._syncIcon();
                const d = e && e.detail;
                if (d && d.key === 'brightness') {
                    const rg = document.getElementById('br-pop-range'), lb = document.getElementById('br-pop-label');
                    if (rg && Number(rg.value) !== cur()) rg.value = cur();
                    if (rg && window.ppRangeFill) window.ppRangeFill(rg);
                    if (lb) lb.textContent = cur() + '%';
                }
            });
            document.addEventListener('keydown', (e) => {
                if (!e.altKey || e.ctrlKey || e.metaKey) return;
                if (e.key !== 'PageUp' && e.key !== 'PageDown') return;
                const d = document.getElementById('desktop');
                if (!d || !d.classList.contains('active')) return;
                if (!e.shiftKey && window.ShortcutManager && ShortcutManager.isRebound(e.key === 'PageUp' ? 'brightup' : 'brightdown')) return;
                e.preventDefault();
                if (e.shiftKey) { Brightness.set(e.key === 'PageUp' ? MAX : MIN); return; }
                Brightness.step(e.key === 'PageUp' ? 1 : -1);
            });
        }
    };
    window.Brightness = Brightness;

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => Brightness.init());
    else Brightness.init();
})();
