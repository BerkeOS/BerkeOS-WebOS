(function () {
    'use strict';
    const FLAG = 'berkeos_widget_defaults_v3';
    const MUSIC = 'vinyl', WEATHER = 'glance';
    const enabled = () => { try { return localStorage.getItem('berkeos_widgets_enabled') !== 'false'; } catch (e) { return true; } };
    const done = () => { try { return localStorage.getItem(FLAG) === '1'; } catch (e) { return false; } };
    const mark = () => { try { localStorage.setItem(FLAG, '1'); } catch (e) {} };

    function layout() {
        const mw = window.MusicWidgets && MusicWidgets.live.get(MUSIC);
        const ww = window.WeatherWidgets && WeatherWidgets.live.get(WEATHER);
        if (!mw || !ww || !window.WidgetDnD) return false;
        const W = innerWidth, H = innerHeight, GAP = 24, SIDE = 12;
        const mb = Math.max(42, (typeof getMenubarHeight === 'function') ? (getMenubarHeight() || 0) : 0);
        const ins = (typeof getSideInsets === 'function') ? getSideInsets() : { left: 0, right: 0 };
        const reserved = (typeof getBottomReserved === 'function') ? getBottomReserved() : 82;
        const top0 = mb + 20, availH = H - top0 - reserved - 12;
        const mwW = mw.v.w, wwW = ww.v.w, mh = mw.v.h, wh = ww.v.h;
        const BASE = 0.78;
        const fit = Math.min(BASE, availH / (mh + GAP + wh), (W - ins.right - SIDE * 2) / Math.max(mwW, wwW));
        const sc = Math.max(0.55, fit);
        const right = W - ins.right - SIDE;
        WidgetDnD.setScale('mw-' + MUSIC, sc);
        WidgetDnD.setScale('ww-' + WEATHER, sc);
        WidgetDnD.setPos('mw-' + MUSIC, Math.max(ins.left, right - mwW * sc) / W, top0 / H);
        WidgetDnD.setPos('ww-' + WEATHER, Math.max(ins.left, right - wwW * sc) / W, (top0 + mh * sc + GAP * sc) / H);
        return true;
    }

    function apply(force) {
        if (!force && (done() || !enabled())) return;
        if (!window.MusicWidgets || !window.WeatherWidgets || !window.WidgetDnD || !document.getElementById('desktop-widgets')) return false;
        if (!MusicWidgets.live.has(MUSIC)) MusicWidgets.add(MUSIC);
        if (!WeatherWidgets.live.has(WEATHER)) WeatherWidgets.add(WEATHER);
        setTimeout(() => { if (layout()) mark(); }, 500);
        setTimeout(layout, 2500);
        return true;
    }

    function boot(tries) {
        if (done() || !enabled()) return;
        let installed = true; try { installed = localStorage.getItem('berkeos_installed') === 'true'; } catch (e) {}
        if (!installed) return;
        if (apply() === false && tries < 40) setTimeout(() => boot(tries + 1), 500);
    }

    window.BerkeWidgetDefaults = { apply: () => apply(false), layout: layout };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(() => boot(0), 1800));
    else setTimeout(() => boot(0), 1800);
})();
