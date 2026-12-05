const BarOptions = (function () {
    'use strict';
    const LS = 'berkeos_bar_opts';
    const DEFAULTS = { autohide: false, tray: true, trayAuto: false, hide: { wifi: false, brightness: false, volume: false, battery: false, clock: false } };
    const TRAY_ITEMS = ['wifi', 'brightness', 'volume', 'battery', 'clock'];
    const O = { cfg: Object.assign({}, DEFAULTS), hidden: false, hideT: null, wired: false, handle: null };
    const $ = (id) => document.getElementById(id);
    const tr = (k, f) => (typeof t === 'function') ? t(k, f) : f;
    const esc = (s) => (typeof Security !== 'undefined' && Security.escapeHtml) ? Security.escapeHtml(String(s)) : String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    function load() {
        try {
            const c = JSON.parse(localStorage.getItem(LS) || 'null');
            if (c && typeof c === 'object') {
                O.cfg = Object.assign({}, DEFAULTS, c);
                O.cfg.hide = Object.assign({}, DEFAULTS.hide, (c.hide && typeof c.hide === 'object') ? c.hide : {});
            }
        } catch (e) {}
    }
    function save() { try { localStorage.setItem(LS, JSON.stringify(O.cfg)); } catch (e) {} }
    const style = () => { try { const v = localStorage.getItem('berkeos_taskbar_style'); return (v === 'apple' || v === 'win11' || v === 'bar2' || v === 'aurora') ? v : 'berke'; } catch (e) { return 'berke'; } };
    const bar = () => $('taskbar');

    function menuOpen() {
        return !!document.querySelector('#start-menu.active, #w11-start.open, #tray-overflow-panel.active, #w11-ctx.open, #b2-grid.on, #b2-start2.on, #b2-addmenu.on, .vd-flyout.active');
    }
    function setHidden(v) {
        const b = bar();
        if (!b || O.hidden === v) return;
        O.hidden = v;
        b.classList.toggle('bar-hidden', v);
    }
    function onMove(e) {
        if (!O.cfg.autohide || style() === 'apple') return;
        const b = bar(); if (!b) return;
        const r = b.getBoundingClientRect();
        const atEdge = e.clientY >= window.innerHeight - 6;
        const over = !O.hidden && e.clientY >= r.top - 8;
        if (atEdge || over || menuOpen()) { clearTimeout(O.hideT); O.hideT = null; setHidden(false); }
        else if (!O.hidden && !O.hideT) {
            O.hideT = setTimeout(() => { O.hideT = null; if (!menuOpen()) setHidden(true); }, 450);
        }
    }
    function wire() {
        if (O.wired) return; O.wired = true;
        document.addEventListener('mousemove', onMove, { passive: true });
        document.documentElement.addEventListener('pointerleave', () => {
            if (O.cfg.autohide && style() !== 'apple' && !menuOpen()) { clearTimeout(O.hideT); O.hideT = setTimeout(() => { O.hideT = null; setHidden(true); }, 450); }
        });
    }

    function ensureHandle() {
        if (O.handle) return O.handle;
        const h = document.createElement('div');
        h.id = 'bar-tray-handle';
        h.textContent = '◂';
        h.title = tr('bar.tray_show', 'Sistem tepsisini göster');
        h.onclick = () => setCfg({ tray: true });
        document.body.appendChild(h);
        O.handle = h;
        return h;
    }
    function ensureHideBtn() {
        const tray = document.querySelector('#taskbar .taskbar-tray');
        if (!tray || tray.querySelector('.bar-tray-hide')) return;
        const b = document.createElement('span');
        b.className = 'bar-tray-hide';
        b.textContent = '▸';
        b.title = tr('bar.tray_hide', 'Sistem tepsisini gizle');
        b.onclick = (e) => { e.stopPropagation(); setCfg({ tray: false }); };
        tray.insertBefore(b, tray.firstChild);
    }

    let trayWired = false, trayT = null;
    function wireTrayAuto() {
        if (trayWired) return; trayWired = true;
        document.addEventListener('mousemove', (e) => {
            if (!document.body.classList.contains('apple-tray-auto')) return;
            const b = bar(); if (!b) return;
            const r = b.getBoundingClientRect();
            const near = e.clientX >= window.innerWidth - 300 && e.clientY >= window.innerHeight - 70;
            const over = !b.classList.contains('tray-collapsed') && e.clientX >= r.left - 12 && e.clientY >= r.top - 12;
            if (near || over || menuOpen()) { clearTimeout(trayT); trayT = null; b.classList.remove('tray-collapsed'); }
            else if (!b.classList.contains('tray-collapsed') && !trayT) { trayT = setTimeout(() => { trayT = null; if (!menuOpen()) b.classList.add('tray-collapsed'); }, 500); }
        }, { passive: true });
    }

    function apply() {
        load();
        const st = style(), b = bar();
        const auto = !!O.cfg.autohide && st !== 'apple';
        document.body.classList.toggle('bar-autohide', auto);
        if (b && !auto) { b.classList.remove('bar-hidden'); O.hidden = false; }
        if (b && document.body.classList.contains('apple-tray-auto') === false) b.classList.remove('tray-collapsed');
        if (auto) {
            wire();
            document.documentElement.style.setProperty('--bottom-reserved', '8px');
            if (b && !O.hidden) { clearTimeout(O.hideT); O.hideT = setTimeout(() => { O.hideT = null; if (!menuOpen()) setHidden(true); }, 1200); }
        } else if (typeof AppleDock !== 'undefined' && st !== 'apple') {
            AppleDock.applyScale();
        }
        TRAY_ITEMS.forEach(k => document.body.classList.toggle('tray-hide-' + k, !!O.cfg.hide[k]));
        const trayAuto = (st === 'apple') && O.cfg.tray && O.cfg.trayAuto;
        document.body.classList.toggle('apple-tray-auto', trayAuto);
        if (trayAuto) wireTrayAuto(); else if (b) b.classList.remove('tray-collapsed');
        const trayOff = (st === 'apple') && !O.cfg.tray;
        document.body.classList.toggle('apple-tray-off', trayOff);
        if (st === 'apple') { ensureHandle(); ensureHideBtn(); }
        if (typeof AppleDock !== 'undefined' && st === 'apple') { try { AppleDock.relayout(); } catch (e) {} }
        prunePinned();
        if (typeof window.relayoutWindows === 'function') { try { window.relayoutWindows(); } catch (e) {} }
    }

    const PINS_KEY = 'berkeos_tb_pins';
    const DEFAULT_TB_PINS = ['explorer', 'browser', 'music', 'settings'];
    let pinSig = '';
    function getPins() {
        try { const p = JSON.parse(localStorage.getItem(PINS_KEY) || 'null'); if (Array.isArray(p)) return p.filter(x => typeof x === 'string'); } catch (e) {}
        return DEFAULT_TB_PINS.slice();
    }
    function savePins(p) { try { localStorage.setItem(PINS_KEY, JSON.stringify(p)); } catch (e) {} }
    const appOf = (id) => (typeof BerkeDW !== 'undefined') ? BerkeDW.apps.find(a => a.id === id) : null;
    const usable = (a) => !!(a && a.installed);

    function renderPins(force) {
        const box = document.querySelector('#taskbar .taskbar-pinned');
        if (!box || typeof BerkeDW === 'undefined') return;
        const ids = getPins().filter(id => usable(appOf(id)));
        const sig = ids.join(',') + '|' + (typeof getCurrentLang === 'function' ? getCurrentLang() : '');
        if (!force && sig === pinSig) return;
        pinSig = sig;
        box.innerHTML = '';
        ids.forEach(id => {
            const a = appOf(id);
            const d = document.createElement('div');
            d.className = 'pin-icon'; d.dataset.app = id; d.title = a.name;
            d.innerHTML = (typeof appIconHtml === 'function') ? appIconHtml(id, a.icon, 24) : esc(a.icon);
            d.onclick = () => { if (id === 'recyclebin') { if (typeof openRecycleBin === 'function') openRecycleBin(); return; } openApp(id); };
            d.draggable = true;
            d.addEventListener('dragstart', (e) => { d.classList.add('pin-dragging'); try { e.dataTransfer.setData('text/plain', id); e.dataTransfer.effectAllowed = 'move'; } catch (er) {} });
            d.addEventListener('dragend', () => { d.classList.remove('pin-dragging'); box.querySelectorAll('.pin-over').forEach(x => x.classList.remove('pin-over')); });
            d.addEventListener('dragover', (e) => { e.preventDefault(); d.classList.add('pin-over'); });
            d.addEventListener('dragleave', () => d.classList.remove('pin-over'));
            d.addEventListener('drop', (e) => {
                e.preventDefault(); d.classList.remove('pin-over');
                let from = ''; try { from = e.dataTransfer.getData('text/plain'); } catch (er) {}
                if (from && from !== id) reorderPin(from, id);
            });
            box.appendChild(d);
        });
        if (typeof window.updateDock === 'function' && !renderPins._busy) { renderPins._busy = true; try { window.updateDock(); } finally { renderPins._busy = false; } }
    }
    function reorderPin(fromId, toId) {
        const p = getPins().filter(x => x !== fromId);
        const i = p.indexOf(toId);
        if (i < 0) return;
        p.splice(i, 0, fromId);
        savePins(p); renderPins(true);
    }
    function prunePinned() { renderPins(false); }
    function pinBar(id) { const p = getPins(); if (!p.includes(id) && appOf(id)) { p.push(id); savePins(p); renderPins(true); } }
    function unpinBar(id) { savePins(getPins().filter(x => x !== id)); renderPins(true); }

    let ctxEl = null;
    function closeCtx() { if (ctxEl) { ctxEl.remove(); ctxEl = null; } }
    function openCtx(x, y, label, fn) {
        closeCtx();
        const m = document.createElement('div');
        m.id = 'bar-ctx';
        m.textContent = label;
        m.onclick = () => { closeCtx(); fn(); if (typeof switchSettingsTab === 'function' && document.getElementById('settings-content')) switchSettingsTab('personalization'); };
        document.body.appendChild(m);
        m.style.left = Math.max(4, Math.min(x, window.innerWidth - 200)) + 'px';
        m.style.top = Math.max(4, y - 44) + 'px';
        ctxEl = m;
    }
    document.addEventListener('click', closeCtx);
    document.addEventListener('contextmenu', (e) => {
        const pin = e.target.closest && e.target.closest('#taskbar .taskbar-pinned .pin-icon');
        const run = e.target.closest && e.target.closest('#taskbar #taskbar-apps .taskbar-app');
        if (pin) { e.preventDefault(); e.stopPropagation(); const id = pin.dataset.app; openCtx(e.clientX, e.clientY, t('baropt.unpin_from_taskbar', 'Alt bardan kaldır'), () => unpinBar(id)); }
        else if (run && !getPins().includes(run.dataset.app) && appOf(run.dataset.app)) { e.preventDefault(); e.stopPropagation(); const id = run.dataset.app; openCtx(e.clientX, e.clientY, t('baropt.pin_to_taskbar', 'Alt bara sabitle'), () => pinBar(id)); }
    }, true);

    function renderPinSettings() {
        const pinned = getPins().map(appOf).filter(usable);
        const addable = (typeof BerkeDW !== 'undefined' ? BerkeDW.apps : []).filter(a => usable(a) && !getPins().includes(a.id));
        return `
            <div style="margin-top:12px;padding:14px;background:rgba(255,255,255,0.03);border-radius:12px;">
                <div style="font-size:13px;font-weight:600;color:#fff;margin-bottom:4px;">📌 ${esc(t('baropt.pinned_taskbar_apps', 'Alt Bardaki Sabit Uygulamalar'))}</div>
                <div style="color:#888;font-size:11.5px;margin-bottom:10px;">${esc(t('baropt.pin_or_unpin_any_app', 'İstediğin uygulamayı sabitle ya da kaldır. Simgeye sağ tıklayarak da kaldırabilirsin.'))}</div>
                <div style="display:flex;flex-wrap:wrap;gap:6px;">
                    ${pinned.map(a => `<span style="display:inline-flex;align-items:center;gap:6px;padding:5px 6px 5px 10px;border-radius:8px;background:rgba(255,255,255,0.06);font-size:12px;color:#ddd;">${esc(a.name)}<span onclick="BarOptions.unpinFromSettings('${esc(a.id)}')" style="cursor:pointer;width:16px;height:16px;line-height:16px;text-align:center;border-radius:50%;background:rgba(255,255,255,0.1);font-size:10px;">✕</span></span>`).join('') || `<span style="color:#666;font-size:12px;">${esc(t('baropt.no_pinned_apps', 'Alt barda sabit uygulama yok.'))}</span>`}
                </div>
                <div style="display:flex;gap:8px;margin-top:12px;align-items:center;flex-wrap:wrap;">
                    <select id="bar-pin-select" style="padding:8px 12px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.06);border-radius:8px;color:#fff;font-size:12.5px;outline:none;max-width:240px;">
                        ${addable.map(a => `<option value="${esc(a.id)}" style="color:#000;">${esc(a.name)}</option>`).join('') || '<option value="" style="color:#000;">—</option>'}
                    </select>
                    <button class="btn-secondary" style="padding:8px 16px;font-size:12px;" onclick="BarOptions.addFromSettings()" ${addable.length ? '' : 'disabled'}>＋ ${esc(t('baropt.pin', 'Sabitle'))}</button>
                </div>
            </div>`;
    }

    function setCfg(patch) { Object.assign(O.cfg, patch); save(); apply(); }

    function start2Card() {
        if (typeof Bar2Taskbar === 'undefined' || !Bar2Taskbar.getCfg) return '';
        const on = !!Bar2Taskbar.getCfg().start2;
        return `
            <div style="margin-top:12px;padding:14px;background:rgba(255,255,255,0.03);border-radius:12px;">
                <div style="font-size:13px;font-weight:600;color:#fff;margin-bottom:2px;">🪟 ${esc(t('baropt.start2_title', 'Başlat Menüsü'))}</div>
                <label style="display:flex;align-items:center;gap:8px;color:#ccc;font-size:13px;cursor:pointer;margin-top:10px;">
                    <input type="checkbox" id="b2-opt-start2" ${on ? 'checked' : ''}> ${esc(t('b2.opt_start2', 'Yeni Başlat menüsünü (Başlat 2) kullan'))}
                </label>
            </div>${(on && typeof Bar2Start !== 'undefined' && Bar2Start.renderSettings) ? Bar2Start.renderSettings() : ''}`;
    }

    function renderSettings(st) {
        load();
        const chk = (id, label, desc, on) => `
            <label style="display:flex;align-items:flex-start;gap:8px;color:#ccc;font-size:13px;cursor:pointer;margin-top:8px;">
                <input type="checkbox" id="${id}" ${on ? 'checked' : ''} style="margin-top:3px;">
                <span>${esc(label)}<br><span style="color:#888;font-size:11.5px;">${esc(desc)}</span></span>
            </label>`;
        let body;
        const pinCard = (st === 'berke') ? (start2Card() + renderPinSettings()) : '';
        if (st === 'apple') {
            body = chk('bar-opt-tray', tr('bar.tray_opt', 'Sağ alttaki sistem tepsisini göster'), tr('bar.tray_opt_d', 'Şarj, saat, ses ve ağ simgeleri. Kapatınca sağ altta küçük bir ok kalır; ona basınca tepsi geri gelir.'), O.cfg.tray)
                + chk('bar-opt-trayauto', t('baropt.autohide_the_tray', 'Tepsiyi otomatik gizle'), t('baropt.slides_out_when_you_move', 'Fareyi sağ alt köşeye götürünce kayarak açılır.'), O.cfg.trayAuto);
        } else {
            body = chk('bar-opt-autohide', tr('bar.autohide_opt', 'Alt barı otomatik gizle'), tr('bar.autohide_opt_d', 'Kullanmazken gizlenir; fareyi ekranın alt kenarına götürünce açılır.'), O.cfg.autohide);
        }
        return `
            <div style="margin-top:12px;padding:14px;background:rgba(255,255,255,0.03);border-radius:12px;">
                <div style="font-size:13px;font-weight:600;color:#fff;margin-bottom:2px;">🧭 ${esc(tr('bar.opts_title', 'Alt Bar Seçenekleri'))}</div>
                ${body}
            </div>${pinCard}${trayItemsCard()}`;
    }
    function trayItemsCard() {
        const names = { wifi: t('baropt.network_wifi', 'Ağ (Wi-Fi)'), brightness: t('baropt.brightness', 'Parlaklık'), volume: t('baropt.volume', 'Ses'), battery: t('baropt.battery', 'Şarj / Pil'), clock: t('baropt.clock_and_date', 'Saat ve tarih') };
        const row = (k) => `<label style="display:flex;align-items:center;gap:8px;color:#ccc;font-size:13px;cursor:pointer;margin-top:8px;"><input type="checkbox" data-tray-item="${k}" ${O.cfg.hide[k] ? '' : 'checked'}> ${esc(names[k])}</label>`;
        return `
            <div style="margin-top:12px;padding:14px;background:rgba(255,255,255,0.03);border-radius:12px;">
                <div style="font-size:13px;font-weight:600;color:#fff;margin-bottom:2px;">🔋 ${esc(t('baropt.system_tray_items', 'Sistem Tepsisi Öğeleri'))}</div>
                <div style="color:#888;font-size:11.5px;">${esc(t('baropt.tick_the_ones_you_want', 'Görmek istediklerini işaretle.'))}</div>
                ${TRAY_ITEMS.map(row).join('')}
            </div>`;
    }
    function wireSettings() {
        document.querySelectorAll('[data-tray-item]').forEach(el => el.addEventListener('change', () => {
            const h = Object.assign({}, O.cfg.hide); h[el.dataset.trayItem] = !el.checked; setCfg({ hide: h });
        }));
        const ta = $('bar-opt-trayauto'); if (ta) ta.addEventListener('change', () => setCfg({ trayAuto: ta.checked }));
        const a = $('bar-opt-autohide'); if (a) a.addEventListener('change', () => setCfg({ autohide: a.checked }));
        const tt = $('bar-opt-tray'); if (tt) tt.addEventListener('change', () => setCfg({ tray: tt.checked }));
    }

    function init() {
        load();
        const start = () => { apply(); };
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
        setTimeout(prunePinned, 1500);
        setTimeout(prunePinned, 4000);
        setInterval(() => { if (!document.hidden) prunePinned(); }, 3000);
    }
    init();

    return { apply, setCfg, renderSettings, wireSettings, prunePinned, renderPins, pinBar, unpinBar, getPins,
        unpinFromSettings(id) { unpinBar(id); if (typeof switchSettingsTab === 'function') switchSettingsTab('personalization'); },
        addFromSettings() { const s = $('bar-pin-select'); if (s && s.value) { pinBar(s.value); if (typeof switchSettingsTab === 'function') switchSettingsTab('personalization'); } }, getCfg: () => Object.assign({}, O.cfg) };
})();

(function () {
    if (typeof window.updateDock !== 'function' || window.updateDock._barHooked) return;
    const orig = window.updateDock;
    window.updateDock = function () { const r = orig.apply(this, arguments); try { BarOptions.prunePinned(); } catch (e) {} return r; };
    window.updateDock._barHooked = true;
})();
