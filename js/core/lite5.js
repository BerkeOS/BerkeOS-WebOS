(function () {
    'use strict';

    const T = (k, fb) => (typeof t === 'function' ? t(k, fb) : fb);
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const ls = {
        get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
        set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {  } }
    };
    const toast = (title, msg, icon, quiet) => { try { if (quiet) Sound._skip = Date.now() + 500; if (typeof showNotification === 'function') showNotification(title, msg, icon || '✨'); } catch (e) {  } };
    const activeApp = () => {
        const w = document.querySelector('#window-container .window.active') || document.querySelector('#window-container .window:last-child');
        return (w && w.dataset && w.dataset.app) || 'system';
    };

    const SND_KEY = 'lite5_sound';
    const THEMES = {
        off:   { label: 'Kapalı', ev: {} },
        berke: { label: 'BerkeOS (yumuşak çan)', wave: 'sine', ev: {
            login:   [[523, 0, .18], [659, .12, .18], [784, .24, .2], [1047, .36, .45]],
            open:    [[660, 0, .07], [880, .06, .1]],
            close:   [[880, 0, .06], [587, .06, .1]],
            notify:  [[988, 0, .12], [1319, .1, .22]],
            error:   [[220, 0, .16, 'sawtooth', .5], [196, .18, .22, 'sawtooth', .5]],
            levelup: [[523, 0, .12], [659, .1, .12], [784, .2, .12], [1047, .3, .12], [1319, .4, .5]]
        } },
        retro: { label: 'Retro (8-bit)', wave: 'square', ev: {
            login:   [[262, 0, .1], [330, .1, .1], [392, .2, .1], [523, .3, .1], [659, .4, .25]],
            open:    [[440, 0, .05], [660, .05, .06]],
            close:   [[660, 0, .05], [330, .05, .07]],
            notify:  [[880, 0, .08], [880, .12, .08]],
            error:   [[150, 0, .12], [110, .14, .2]],
            levelup: [[392, 0, .08], [494, .08, .08], [587, .16, .08], [784, .24, .08], [988, .32, .3]]
        } },
        soft:  { label: 'Sakin (düşük tonlar)', wave: 'triangle', ev: {
            login:   [[262, 0, .3], [330, .2, .3], [392, .4, .6]],
            open:    [[330, 0, .12]],
            close:   [[262, 0, .12]],
            notify:  [[440, 0, .2], [523, .15, .3]],
            error:   [[185, 0, .3]],
            levelup: [[330, 0, .2], [392, .15, .2], [494, .3, .2], [659, .45, .6]]
        } },
        glass: { label: 'Cam (ince "ding")', wave: 'sine', ev: {
            login:   [[1319, 0, .5], [1760, .15, .7]],
            open:    [[1568, 0, .15]],
            close:   [[1175, 0, .15]],
            notify:  [[1760, 0, .5]],
            error:   [[392, 0, .25, 'triangle', .6], [330, .12, .35, 'triangle', .6]],
            levelup: [[1319, 0, .3], [1568, .12, .3], [2093, .24, .7]]
        } }
    };
    const EVENTS = [['login', 'Giriş'], ['open', 'Pencere aç'], ['close', 'Pencere kapat'], ['notify', 'Bildirim'], ['error', 'Hata'], ['levelup', 'Seviye atlama']];

    const Sound = {
        ctx: null, last: {},
        cfg() { return Object.assign({ theme: 'off', vol: 60, ev: {} }, ls.get(SND_KEY, {})); },
        save(c) { ls.set(SND_KEY, c); },
        active() { return this.cfg().theme !== 'off'; },
        _ctx() {
            if (this.ctx) return this.ctx;
            try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.ctx = null; }
            return this.ctx;
        },
        play(ev, force) {
            const c = this.cfg();
            if (!force) {
                if (c.theme === 'off' || c.ev[ev] === false) return;
                if (localStorage.getItem('berkeos_disk_sound') === 'off') return;
            }
            const th = THEMES[c.theme] || THEMES.berke;
            const notes = th.ev[ev]; if (!notes) return;
            const now = Date.now(); if (now - (this.last[ev] || 0) < 70) return; this.last[ev] = now;
            const ctx = this._ctx(); if (!ctx) return;
            try {
                if (ctx.state === 'suspended') ctx.resume();
                const master = ctx.createGain();
                master.gain.value = 0.18 * (Math.max(0, Math.min(100, c.vol)) / 100);
                master.connect(ctx.destination);
                notes.forEach(([f, off, dur, wave, g]) => {
                    const o = ctx.createOscillator(), gn = ctx.createGain(), t0 = ctx.currentTime + off;
                    o.type = wave || th.wave; o.frequency.value = f;
                    gn.gain.setValueAtTime(0.0001, t0);
                    gn.gain.exponentialRampToValueAtTime(g || 1, t0 + 0.012);
                    gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
                    o.connect(gn); gn.connect(master);
                    o.start(t0); o.stop(t0 + dur + 0.02);
                });
            } catch (e) {  }
        },
        hook() {
            if (window.__lite5SoundHooked) return; window.__lite5SoundHooked = true;
            const wrap = (name, fn) => { const orig = window[name]; if (typeof orig !== 'function') return; window[name] = function () { const r = orig.apply(this, arguments); try { fn.apply(null, arguments); } catch (e) {  } return r; }; };
            wrap('showNotification', (title, msg, icon, silent) => { if (!silent && Date.now() > (Sound._skip || 0)) Sound.play(String(icon || '').indexOf('❌') >= 0 ? 'error' : 'notify'); });
            const count = () => document.querySelectorAll('#window-container .window').length;
            const origOpen = window.openApp;
            if (typeof origOpen === 'function') {
                window.openApp = function () {
                    const before = count(); const r = origOpen.apply(this, arguments);
                    setTimeout(() => { if (count() > before) Sound.play('open'); }, 90);
                    return r;
                };
            }
            wrap('closeWindow', () => Sound.play('close'));
            let tries = 0;
            const iv = setInterval(() => {
                const d = document.getElementById('desktop'); tries++;
                if (d && getComputedStyle(d).display !== 'none' && parseFloat(getComputedStyle(d).opacity) > 0.5) { clearInterval(iv); Sound.play('login'); }
                else if (tries > 240) clearInterval(iv);
            }, 500);
        }
    };

    const PLOG_KEY = 'lite5_privacy_log';
    const KIND = { camera: ['📷', 'Kamera'], mic: ['🎙️', 'Mikrofon'], screen: ['🖥️', 'Ekran paylaşımı'], location: ['📍', 'Konum'], clipboard: ['📋', 'Pano okuma'] };
    const kindName = (k) => T('l5.kind_' + k, (KIND[k] || [0, k])[1]);
    const PLog = {
        list() { return ls.get(PLOG_KEY, []); },
        add(kind, ok) {
            const l = this.list();
            l.unshift({ at: Date.now(), kind, app: activeApp(), ok: ok !== false });
            ls.set(PLOG_KEY, l.slice(0, 200));
            if (ls.get('lite5_privacy_toast', true)) toast((KIND[kind] || ['🔒'])[0] + ' ' + T('l5.pl_toast', 'Gizlilik'), kindName(kind) + ' · ' + activeApp(), '🔒', true);
        },
        clear() { ls.set(PLOG_KEY, []); },
        hook() {
            if (window.__lite5PlogHooked) return; window.__lite5PlogHooked = true;
            try {
                const md = navigator.mediaDevices;
                if (md && md.getUserMedia) {
                    const o = md.getUserMedia.bind(md);
                    md.getUserMedia = function (c) {
                        c = c || {};
                        if (c.video) PLog.add('camera'); if (c.audio) PLog.add('mic');
                        return o(c);
                    };
                }
                if (md && md.getDisplayMedia) { const o = md.getDisplayMedia.bind(md); md.getDisplayMedia = function () { PLog.add('screen'); return o.apply(null, arguments); }; }
            } catch (e) {  }
            try {
                const g = navigator.geolocation;
                if (g) ['getCurrentPosition', 'watchPosition'].forEach(n => { const o = g[n].bind(g); g[n] = function () { PLog.add('location'); return o.apply(null, arguments); }; });
            } catch (e) {  }
            try {
                const cb = navigator.clipboard;
                if (cb && cb.readText) { const o = cb.readText.bind(cb); cb.readText = function () { PLog.add('clipboard'); return o(); }; }
            } catch (e) {  }
        },
        renderHtml() {
            const l = this.list();
            const fmt = (ts) => new Date(ts).toLocaleString((typeof getCurrentLocale === 'function' ? getCurrentLocale() : 'tr-TR'), { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' });
            const sum = {}; l.forEach(e => { sum[e.kind] = (sum[e.kind] || 0) + 1; });
            const chips = Object.keys(KIND).map(k => `<span style="padding:3px 9px;border-radius:99px;background:rgba(255,255,255,.06);font-size:11.5px;">${KIND[k][0]} ${esc(kindName(k))}: <b>${sum[k] || 0}</b></span>`).join(' ');
            const rows = l.slice(0, 40).map(e => `<div style="display:flex;gap:8px;align-items:center;padding:5px 0;border-bottom:1px solid rgba(255,255,255,.05);font-size:12px;"><span>${(KIND[e.kind] || ['🔒'])[0]}</span><span style="flex:1;">${esc(kindName(e.kind))} <span style="opacity:.6;">· ${esc(e.app)}</span></span><span style="opacity:.55;">${esc(fmt(e.at))}</span></div>`).join('');
            return `
                <div class="settings-section" id="l5-privacy-log">
                    <h4>🕵️ ${esc(T('l5.pl_h', 'Gizlilik Etkinlik Günlüğü'))}</h4>
                    <div style="color:#888;font-size:11.5px;margin-bottom:10px;">${esc(T('l5.pl_desc', 'Hangi uygulama kamera, mikrofon, ekran, konum veya panoyu ne zaman kullandı? (Yalnızca BerkeOS içindeki çağrılar kaydedilir.)'))}</div>
                    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">${chips}</div>
                    <label style="display:flex;align-items:center;gap:8px;font-size:13px;color:#ccc;margin-bottom:8px;"><input type="checkbox" id="l5-pl-toast" ${ls.get('lite5_privacy_toast', true) ? 'checked' : ''}> ${esc(T('l5.pl_toast_opt', 'Kullanım olunca sessiz bildirim göster'))}</label>
                    <div id="l5-pl-rows">${rows || `<div style="color:#888;font-size:12px;padding:8px 0;">${esc(T('l5.pl_empty', 'Henüz kayıt yok.'))}</div>`}</div>
                    <button class="btn-secondary" id="l5-pl-clear" style="padding:6px 14px;font-size:12px;margin-top:10px;">🗑️ ${esc(T('l5.pl_clear', 'Günlüğü temizle'))}</button>
                </div>`;
        },
        wire() {
            document.getElementById('l5-pl-toast')?.addEventListener('change', e => ls.set('lite5_privacy_toast', e.target.checked));
            document.getElementById('l5-pl-clear')?.addEventListener('click', () => { PLog.clear(); refresh('security'); });
            Lite5.ach.unlock('privacy_guard');
        }
    };

    const MAC_KEY = 'lite5_macros';
    const Macro = {
        rec: null, playing: false, _pill: null,
        list() { return ls.get(MAC_KEY, []); },
        save(l) { ls.set(MAC_KEY, l); },
        start() {
            if (this.rec) return;
            this.rec = { steps: [], t: Date.now() };
            this._showPill();
            toast('🔴 ' + T('l5.mac_rec', 'Makro kaydı başladı'), T('l5.mac_rec_d', 'Uygulama aç/kapat işlemlerin kaydediliyor.'), '🔴');
        },
        stop(name) {
            if (!this.rec) return;
            const steps = this.rec.steps; this.rec = null; this._hidePill();
            if (!steps.length) { toast('⏹️ ' + T('l5.mac_empty', 'Makro boş'), T('l5.mac_empty_d', 'Hiç işlem kaydedilmedi.'), '⏹️'); refresh(); return; }
            const nm = (name || window.prompt(T('l5.mac_name', 'Makro adı:'), 'Makro ' + (this.list().length + 1)) || '').trim();
            if (!nm) { refresh(); return; }
            const l = this.list(); l.push({ id: 'm' + Date.now().toString(36), name: nm.slice(0, 40), steps });
            this.save(l);
            Lite5.ach.unlock('macro_maker');
            toast('✅ ' + T('l5.mac_saved', 'Makro kaydedildi'), nm + ' · ' + steps.length + ' ' + T('l5.mac_steps', 'adım'), '✅');
            refresh();
        },
        record(step) {
            if (!this.rec || this.playing) return;
            const now = Date.now(); step.dt = Math.min(3000, now - this.rec.t); this.rec.t = now;
            this.rec.steps.push(step);
        },
        async run(id) {
            const m = this.list().find(x => x.id === id); if (!m || this.playing) return;
            this.playing = true;
            toast('▶️ ' + m.name, T('l5.mac_run', 'Makro çalışıyor…'), '▶️');
            try {
                for (const s of m.steps) {
                    await new Promise(r => setTimeout(r, Math.min(s.dt || 300, 1500)));
                    if (s.a === 'open' && typeof openApp === 'function') openApp(s.id);
                    else if (s.a === 'close' && typeof closeWindow === 'function') {
                        const w = document.querySelector('#window-container .window[data-app="' + s.id + '"]'); if (w) closeWindow(w);
                    }
                }
            } finally { this.playing = false; }
            try { Lite5.xp.add(5, 'macro'); } catch (e) {  }
        },
        del(id) { this.save(this.list().filter(x => x.id !== id)); refresh(); },
        rename(id) {
            const l = this.list(), m = l.find(x => x.id === id); if (!m) return;
            const nm = (window.prompt(T('l5.mac_name', 'Makro adı:'), m.name) || '').trim(); if (!nm) return;
            m.name = nm.slice(0, 40); this.save(l); refresh();
        },
        _showPill() {
            this._hidePill();
            const p = document.createElement('div');
            p.id = 'l5-macro-pill';
            p.style.cssText = 'position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:2147483000;display:flex;align-items:center;gap:10px;padding:8px 14px;border-radius:99px;background:rgba(30,10,12,.92);border:1px solid rgba(255,70,70,.5);color:#fff;font:600 12.5px system-ui,sans-serif;box-shadow:0 8px 28px rgba(0,0,0,.45);';
            p.innerHTML = '<span style="width:9px;height:9px;border-radius:50%;background:#ff3b3b;animation:l5blink 1s infinite;"></span><span>' + esc(T('l5.mac_pill', 'Makro kaydediliyor')) + '</span><button style="border:0;border-radius:99px;padding:4px 11px;background:#ff3b3b;color:#fff;font-weight:700;cursor:pointer;">■ ' + esc(T('l5.mac_stop', 'Durdur')) + '</button>';
            if (!document.getElementById('l5-style')) { const st = document.createElement('style'); st.id = 'l5-style'; st.textContent = '@keyframes l5blink{50%{opacity:.25}}'; document.head.appendChild(st); }
            p.querySelector('button').onclick = () => Macro.stop();
            document.body.appendChild(p); this._pill = p;
        },
        _hidePill() { if (this._pill) { this._pill.remove(); this._pill = null; } },
        hook() {
            if (window.__lite5MacroHooked) return; window.__lite5MacroHooked = true;
            const oo = window.openApp;
            if (typeof oo === 'function') window.openApp = function (id) { Macro.record({ a: 'open', id }); return oo.apply(this, arguments); };
            const oc = window.closeWindow;
            if (typeof oc === 'function') window.closeWindow = function (win) { if (win && win.dataset && win.dataset.app) Macro.record({ a: 'close', id: win.dataset.app }); return oc.apply(this, arguments); };
            document.addEventListener('keydown', (e) => {
                if (!(e.ctrlKey && e.altKey) || !/^[1-9]$/.test(e.key)) return;
                const m = Macro.list()[+e.key - 1]; if (!m) return;
                e.preventDefault(); Macro.run(m.id);
            }, true);
        },
        renderHtml() {
            const l = this.list();
            const rows = l.map((m, i) => `
                <div style="display:flex;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid rgba(255,255,255,.05);">
                    <span style="flex:1;font-size:13px;color:#ddd;">${esc(m.name)} <span style="opacity:.55;font-size:11.5px;">· ${m.steps.length} ${esc(T('l5.mac_steps', 'adım'))}${i < 9 ? ' · Ctrl+Alt+' + (i + 1) : ''}</span></span>
                    <button class="btn-secondary l5-mac-run" data-id="${esc(m.id)}" style="padding:4px 10px;font-size:12px;">▶</button>
                    <button class="btn-secondary l5-mac-ren" data-id="${esc(m.id)}" style="padding:4px 10px;font-size:12px;">✏️</button>
                    <button class="btn-secondary l5-mac-del" data-id="${esc(m.id)}" style="padding:4px 10px;font-size:12px;">🗑️</button>
                </div>`).join('');
            return `
                <div class="settings-section" id="l5-macros">
                    <h4>🎬 ${esc(T('l5.mac_h', 'Makrolar'))}</h4>
                    <div style="color:#888;font-size:11.5px;margin-bottom:10px;">${esc(T('l5.mac_desc', 'Kaydı başlat, uygulamaları aç/kapat, durdur. Kaydettiğin sırayı tek tıkla, Ctrl+Alt+1..9 ile ya da Komut Paleti\'nden tekrar oynat.'))}</div>
                    <button class="btn-secondary" id="l5-mac-toggle" style="padding:7px 16px;font-size:12.5px;">${this.rec ? '■ ' + esc(T('l5.mac_stop', 'Durdur')) : '🔴 ' + esc(T('l5.mac_start', 'Kaydı başlat'))}</button>
                    <div style="margin-top:10px;">${rows || `<div style="color:#888;font-size:12px;">${esc(T('l5.mac_none', 'Henüz makro yok.'))}</div>`}</div>
                </div>`;
        },
        wire() {
            document.getElementById('l5-mac-toggle')?.addEventListener('click', () => { if (Macro.rec) Macro.stop(); else { Macro.start(); refresh(); } });
            document.querySelectorAll('.l5-mac-run').forEach(b => b.addEventListener('click', () => Macro.run(b.dataset.id)));
            document.querySelectorAll('.l5-mac-ren').forEach(b => b.addEventListener('click', () => Macro.rename(b.dataset.id)));
            document.querySelectorAll('.l5-mac-del').forEach(b => b.addEventListener('click', () => Macro.del(b.dataset.id)));
        }
    };

    const XP_KEY = 'lite5_xp';
    const TITLES = ['Çaylak', 'Kaşif', 'Meraklı', 'Güç Kullanıcısı', 'Usta', 'Efsane'];
    const XP = {
        data() { return Object.assign({ xp: 0, apps: {}, day: '', dayApps: {} }, ls.get(XP_KEY, {})); },
        level(xp) { return Math.floor(Math.sqrt(xp / 25)) + 1; },
        need(lv) { return 25 * (lv - 1) * (lv - 1); },
        title(lv) { const i = Math.min(TITLES.length - 1, Math.floor((lv - 1) / 3)); return T('l5.title_' + i, TITLES[i]); },
        add(n) {
            const d = this.data(); const before = this.level(d.xp);
            d.xp += n; ls.set(XP_KEY, d);
            const after = this.level(d.xp);
            if (after > before) {
                Sound.play('levelup');
                toast('⬆️ ' + T('l5.lvl_up', 'Seviye atladın!'), `${T('l5.level', 'Seviye')} ${after} · ${this.title(after)}`, '⬆️', true);
                if (after >= 5) Lite5.ach.unlock('level5');
            }
        },
        onOpen(id) {
            const d = this.data(); const today = new Date().toISOString().slice(0, 10);
            if (d.day !== today) { d.day = today; d.dayApps = {}; ls.set(XP_KEY, d); this.add(10); }
            const d2 = this.data();
            if (!d2.dayApps[id]) { d2.dayApps[id] = 1; d2.apps[id] = 1; ls.set(XP_KEY, d2); this.add(3); }
            if (Object.keys(this.data().apps).length >= 10) Lite5.ach.unlock('explorer10');
            const h = new Date().getHours(); if (h >= 0 && h < 5) Lite5.ach.unlock('night_owl');
        },
        hook() {
            if (window.__lite5XpHooked) return; window.__lite5XpHooked = true;
            const oo = window.openApp;
            if (typeof oo === 'function') window.openApp = function (id) { try { XP.onOpen(id); } catch (e) {  } return oo.apply(this, arguments); };
            if (window.Achievements && !Achievements.__l5) {
                Achievements.__l5 = true;
                const u = Achievements.unlock.bind(Achievements);
                Achievements.unlock = function (id) { const r = u(id); if (r) { Sound.play('levelup'); XP.add(50); } return r; };
            }
        },
        renderHtml() {
            const d = this.data(), lv = this.level(d.xp), a = this.need(lv), b = this.need(lv + 1);
            const pct = Math.max(0, Math.min(100, Math.round((d.xp - a) / (b - a) * 100)));
            const all = (window.Achievements && Achievements.DEFS) || {}, got = (window.Achievements && Achievements.all()) || {};
            const lang = (window.Achievements && Achievements._lang) ? Achievements._lang() : 'tr';
            const badges = Object.keys(all).map(id => { const df = all[id], ok = !!got[id]; return `<div title="${esc(Achievements.desc(id))}" style="display:flex;align-items:center;gap:8px;padding:6px 10px;border-radius:10px;background:rgba(255,255,255,${ok ? '.08' : '.03'});opacity:${ok ? 1 : .45};font-size:12px;"><span style="font-size:18px;${ok ? '' : 'filter:grayscale(1);'}">${esc(df.icon)}</span><span>${esc(Achievements.name(id))}<br><small style="opacity:.65;">${esc(Achievements.desc(id))}</small></span></div>`; }).join('');
            return `
                <div class="settings-section" id="l5-xp">
                    <h4>🏅 ${esc(T('l5.xp_h', 'Seviye ve Rozetler'))}</h4>
                    <div style="display:flex;align-items:baseline;gap:10px;"><span style="font-size:26px;font-weight:800;color:#00D4FF;">${esc(T('l5.level', 'Seviye'))} ${lv}</span><span style="color:#ccc;">${esc(this.title(lv))}</span><span style="margin-left:auto;color:#888;font-size:12px;">${d.xp} XP</span></div>
                    <div style="height:8px;border-radius:99px;background:rgba(255,255,255,.08);overflow:hidden;margin:8px 0 4px;"><div style="width:${pct}%;height:100%;background:linear-gradient(90deg,#00D4FF,#7a5cff);"></div></div>
                    <div style="color:#888;font-size:11.5px;margin-bottom:12px;">${esc(T('l5.xp_next', 'Sonraki seviye'))}: ${b - d.xp} XP · ${esc(T('l5.xp_how', 'Kazanma yolları: günlük ilk giriş +10, her uygulamayı günde ilk açış +3, rozet +50, makro çalıştırma +5'))}</div>
                    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px;">${badges}</div>
                </div>`;
        }
    };

    const NEW_BADGES = {
        macro_maker:   { icon: '🎬', tr: 'Makro Ustası', en: 'Macro Maker', desc_tr: 'İlk makronu kaydet', desc_en: 'Record your first macro' },
        privacy_guard: { icon: '🕵️', tr: 'Gizlilik Bekçisi', en: 'Privacy Guard', desc_tr: 'Gizlilik günlüğünü aç', desc_en: 'Open the privacy log' },
        sound_designer:{ icon: '🔔', tr: 'Ses Tasarımcısı', en: 'Sound Designer', desc_tr: 'Bir ses teması seç', desc_en: 'Pick a sound theme' },
        theme_sharer:  { icon: '🎁', tr: 'Tema Paylaşımcısı', en: 'Theme Sharer', desc_tr: 'Tema paketini dışa aktar', desc_en: 'Export a theme pack' },
        explorer10:    { icon: '🧭', tr: 'Kaşif', en: 'Explorer', desc_tr: '10 farklı uygulama aç', desc_en: 'Open 10 different apps' },
        night_owl:     { icon: '🦉', tr: 'Gece Kuşu', en: 'Night Owl', desc_tr: 'Gece 00:00-05:00 arası uygulama aç', desc_en: 'Open an app between 00:00 and 05:00' },
        first_win:     { icon: '🏁', tr: 'İlk Zafer', en: 'First Win', desc_tr: 'Bir oyunu kazan', desc_en: 'Win a game' },
        app_sharer:    { icon: '🛒', tr: 'Topluluk Geliştiricisi', en: 'Community Maker', desc_tr: 'Bir uygulamayı Topluluk\'ta paylaş', desc_en: 'Share an app to Community' },
        game_fan:      { icon: '🎮', tr: 'Oyun Kurdu', en: 'Game Fan', desc_tr: '3 farklı oyun oyna', desc_en: 'Play 3 different games' },
        level5:        { icon: '🚀', tr: 'Seviye 5', en: 'Level 5', desc_tr: '5. seviyeye ulaş', desc_en: 'Reach level 5' }
    };
    const Ach = {
        unlock(id) { try { if (window.Achievements && Achievements.DEFS[id]) return Achievements.unlock(id); } catch (e) {  } return false; }
    };

    const PACK_KEYS = ['berkeos_theme', 'berkeos_theme_custom', 'berkeos_taskbar_style', 'berkeos_taskbar_color', 'berkeos_taskbar_opacity', 'berkeos_taskbar_blur',
        'berkeos_icon_size', 'berkeos_winctl_style', 'berkeos_apple_dock_pins', 'berkeos_b2_cfg', 'berkeos_a3_cfg', 'berkeos_a3_pins', 'berkeos_b2_start_cfg', 'berkeos_startmenu_accent',
        'berkeos_clockwidget_accent', 'berkeos_musicwidget_accent', 'berkeos_selbox_accent', 'berkeos_weatherwidget_accent', 'berkeos_weatherwidget_iconsize', 'berkeos_notif_style', 'berkeos_notif_fx', 'berkeos_widget_pos', 'berkeos_widget_scale', SND_KEY];
    const Pack = {
        collect() {
            const out = {};
            PACK_KEYS.forEach(k => { const v = localStorage.getItem(k); if (v != null && v.length < 200000) out[k] = v; });
            return { berkeosThemePack: 1, name: '', created: new Date().toISOString(), keys: out };
        },
        exportPack() {
            const nm = (window.prompt(T('l5.tp_name', 'Tema paketi adı:'), 'Benim Temam') || '').trim(); if (!nm) return;
            const p = this.collect(); p.name = nm.slice(0, 60);
            const blob = new Blob([JSON.stringify(p, null, 2)], { type: 'application/json' });
            const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
            a.download = nm.replace(/[^\w\-]+/g, '_') + '.berketheme.json';
            document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
            Ach.unlock('theme_sharer');
            toast('🎁 ' + T('l5.tp_done', 'Tema paketi dışa aktarıldı'), nm, '🎁');
        },
        importPack() {
            const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
            inp.onchange = () => {
                const f = inp.files && inp.files[0]; if (!f) return;
                if (f.size > 1024 * 1024) { toast('❌ ' + T('l5.tp_err', 'Geçersiz paket'), T('l5.tp_big', 'Dosya çok büyük.'), '❌'); return; }
                const r = new FileReader();
                r.onload = () => {
                    try {
                        const p = JSON.parse(String(r.result));
                        if (!p || p.berkeosThemePack !== 1 || typeof p.keys !== 'object') throw new Error('format');
                        const ks = Object.keys(p.keys).filter(k => PACK_KEYS.indexOf(k) >= 0 && typeof p.keys[k] === 'string');
                        if (!ks.length) throw new Error('empty');
                        if (!window.confirm(T('l5.tp_confirm', 'Tema paketi uygulanacak ve sayfa yeniden yüklenecek:') + ' ' + (p.name || '') + ' (' + ks.length + ' ' + T('l5.tp_items', 'ayar') + ')')) return;
                        ks.forEach(k => localStorage.setItem(k, p.keys[k]));
                        setTimeout(() => location.reload(), 150);
                    } catch (e) { toast('❌ ' + T('l5.tp_err', 'Geçersiz paket'), T('l5.tp_err_d', 'Bu dosya bir BerkeOS tema paketi değil.'), '❌'); }
                };
                r.readAsText(f);
            };
            inp.click();
        },
        renderHtml() {
            return `
                <div class="settings-section" id="l5-pack">
                    <h4>🎁 ${esc(T('l5.tp_h', 'Tema Paketi'))}</h4>
                    <div style="color:#888;font-size:11.5px;margin-bottom:10px;">${esc(T('l5.tp_desc', 'Renk teması, alt bar, Başlat 2, dock, pencere düğmeleri, widget vurguları ve ses temasını tek dosyada dışa/içe aktar. (Duvar kağıdı dosyaları pakete girmez.)'))}</div>
                    <div style="display:flex;gap:8px;flex-wrap:wrap;">
                        <button class="btn-secondary" id="l5-tp-export" style="padding:7px 16px;font-size:12.5px;">📥 ${esc(T('l5.tp_export', 'Dışa aktar'))}</button>
                        <button class="btn-secondary" id="l5-tp-import" style="padding:7px 16px;font-size:12.5px;">📤 ${esc(T('l5.tp_import', 'İçe aktar'))}</button>
                    </div>
                </div>`;
        },
        wire() {
            document.getElementById('l5-tp-export')?.addEventListener('click', () => Pack.exportPack());
            document.getElementById('l5-tp-import')?.addEventListener('click', () => Pack.importPack());
        }
    };


    const GAMES_KEY = 'lite5_games';
    const Games = {
        _t0: {},
        data() { return ls.get(GAMES_KEY, {}); },
        save(d) { ls.set(GAMES_KEY, d); },
        gameCat() { return (typeof t === 'function') ? t('dw.cat_game', 'Oyun') : 'Oyun'; },
        NOT_GAMES: ['gamehub', 'quests', 'berkeoyun', 'gamearchive'],
        list() { try { return BerkeDW.apps.filter(a => a.category === this.gameCat() && this.NOT_GAMES.indexOf(a.id) < 0); } catch (e) { return []; } },
        isGame(id) { return this.list().some(a => a.id === id); },
        stat(id) { const d = this.data(); return Object.assign({ plays: 0, ms: 0, last: 0, best: null, low: null, wins: 0 }, d[id] || {}); },
        best(id) {
            let own = this.stat(id).best, ext = null;
            try { if (id === 'game2048' && window.LiteStore) ext = LiteStore.get('lite2_2048_best', 0) || null; } catch (e) {  }
            try { if (id === 'pinball') ext = +localStorage.getItem('lite3_pinball_best') || null; } catch (e) {  }
            return [own, ext].filter(v => v != null).reduce((m, v) => (m == null || v > m ? v : m), null);
        },
        reportScore(id, score, opts) {
            if (!this.isGame(id) || typeof score !== 'number' || !isFinite(score)) return;
            const d = this.data(); const g = d[id] || (d[id] = { plays: 0, ms: 0, last: 0, best: null });
            if (opts && opts.lower) { if (g.low == null || score < g.low) { g.low = score; this.save(d); } }
            else if (g.best == null || score > g.best) { g.best = score; this.save(d); }
        },
        reportWin(id) {
            if (!this.isGame(id)) return;
            const d = this.data(); const g = d[id] || (d[id] = { plays: 0, ms: 0, last: 0, best: null });
            g.wins = (g.wins || 0) + 1; this.save(d);
            Ach.unlock('first_win');
        },
        snapshot() {
            return this.list().map(a => { const s = this.stat(a.id); return { id: a.id, name: String(a.name), high: this.best(a.id), low: s.low, wins: s.wins || 0, plays: s.plays || 0 }; })
                .filter(x => x.high != null || x.low != null || x.wins || x.plays);
        },
        opened(id) {
            if (!this.isGame(id) || this._t0[id]) return;
            if (!document.querySelector('#window-container .window[data-app="' + id + '"]')) return;
            this._t0[id] = Date.now();
            const d = this.data(); const g = d[id] || (d[id] = { plays: 0, ms: 0, last: 0, best: null });
            g.plays = (g.plays || 0) + 1; g.last = Date.now(); this.save(d);
            if (Object.keys(d).filter(k => (d[k].plays || 0) > 0).length >= 3) Ach.unlock('game_fan');
        },
        closed(id) {
            const t0 = this._t0[id]; if (!t0) return; delete this._t0[id];
            const d = this.data(); const g = d[id] || (d[id] = { plays: 0, ms: 0, last: 0, best: null });
            g.ms = (g.ms || 0) + Math.min(6 * 3600e3, Date.now() - t0); this.save(d);
        },
        hook() {
            if (window.__lite5GamesHooked) return; window.__lite5GamesHooked = true;
            const oo = window.openApp;
            if (typeof oo === 'function') window.openApp = function (id) { const r = oo.apply(this, arguments); setTimeout(() => { try { Games.opened(id); } catch (e) {  } }, 120); return r; };
            const oc = window.closeWindow;
            if (typeof oc === 'function') window.closeWindow = function (win) { try { if (win && win.dataset && win.dataset.app) Games.closed(win.dataset.app); } catch (e) {  } return oc.apply(this, arguments); };
        }
    };


    const COMM_KEY = 'lite5_community';
    const COMM_MAX = 400 * 1024;
    const CODE_PREFIX = 'BKOSHARE1:';
    const b64Of = (buf) => { let s = '', u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
    const bufOf = (b64) => { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; };
    const Community = {
        list() { return ls.get(COMM_KEY, []); },
        save(l) { try { localStorage.setItem(COMM_KEY, JSON.stringify(l)); return true; } catch (e) { return false; } },
        author() { try { return (typeof SystemUsers !== 'undefined' && SystemUsers.getActiveUsername && SystemUsers.getActiveUsername()) || 'Berke'; } catch (e) { return 'Berke'; } },
        add(buf, meta) {
            if (buf.byteLength > COMM_MAX) return { ok: false, reason: 'big' };
            const l = this.list().filter(x => x.id !== meta.id);
            l.unshift({ id: String(meta.id), name: String(meta.name || 'App').slice(0, 60), desc: String(meta.desc || '').slice(0, 160), author: String(meta.author || this.author()).slice(0, 30), ts: Date.now(), size: buf.byteLength, b64: b64Of(buf) });
            if (!this.save(l.slice(0, 30))) return { ok: false, reason: 'quota' };
            return { ok: true };
        },
        publish(buf, meta) {
            const r = this.add(buf, meta);
            if (r.ok) { Ach.unlock('app_sharer'); toast('🛒 ' + T('comm.published', 'Topluluk sekmesine eklendi'), meta.name, '🛒'); refreshDW(); }
            else toast('❌ ' + T('comm.fail', 'Paylaşılamadı'), r.reason === 'big' ? T('comm.too_big', 'Paket çok büyük (en fazla {n} KB).').replace('{n}', Math.round(COMM_MAX / 1024)) : T('comm.quota', 'Depolama dolu.'), '❌');
            return r;
        },
        async install(id) {
            const e = this.list().find(x => x.id === id); if (!e || typeof AppPackageManager === 'undefined') return;
            if (AppPackageManager.isInstalled(e.id)) { toast('ℹ️ ' + e.name, T('comm.already', 'Zaten kurulu.'), 'ℹ️'); return; }
            try {
                const r = await AppPackageManager.installFromArrayBuffer(bufOf(e.b64));
                if (r && r.ok) toast('✅ ' + e.name, T('comm.install_ok', 'Kuruldu.'), '✅'); else if (!(r && r.cancelled)) toast('❌ ' + e.name, (r && r.errors && r.errors[0]) || '', '❌');
            } catch (x) { toast('❌ ' + e.name, String(x.message || x), '❌'); }
            refreshDW();
        },
        remove(id) { this.save(this.list().filter(x => x.id !== id)); refreshDW(); },
        download(id) {
            const e = this.list().find(x => x.id === id); if (!e) return;
            const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([bufOf(e.b64)], { type: 'application/zip' })); a.download = e.id + '.bko';
            document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
        },
        async copyCode(id) {
            const e = this.list().find(x => x.id === id); if (!e) return;
            const code = CODE_PREFIX + e.b64;
            try { await navigator.clipboard.writeText(code); toast('📋 ' + T('comm.copied', 'Paylaşım kodu kopyalandı'), e.name, '📋'); }
            catch (x) { window.prompt(T('comm.copy_fail', 'Kopyalanamadı; kodu elle kopyala:'), code); }
        },
        async importBuf(buf) {
            if (typeof AppPackageManager === 'undefined') return;
            if (buf.byteLength > COMM_MAX) { toast('❌ ' + T('comm.fail', 'Paylaşılamadı'), T('comm.too_big', 'Paket çok büyük (en fazla {n} KB).').replace('{n}', Math.round(COMM_MAX / 1024)), '❌'); return; }
            try {
                const r = await AppPackageManager.installFromArrayBuffer(buf);
                if (r && r.ok) {
                    this.add(buf, { id: r.manifest.id, name: r.manifest.name, desc: r.manifest.description, author: r.manifest.author });
                    toast('✅ ' + r.manifest.name, T('comm.install_ok', 'Kuruldu.'), '✅');
                } else if (!(r && r.cancelled)) toast('❌ ' + T('comm.bad_code', 'Geçersiz paylaşım kodu.'), (r && r.errors && r.errors[0]) || '', '❌');
            } catch (x) { toast('❌ ' + T('comm.bad_code', 'Geçersiz paylaşım kodu.'), String(x.message || x), '❌'); }
            refreshDW();
        },
        importCode() {
            const v = (window.prompt(T('comm.paste', 'Paylaşım kodunu yapıştır:'), '') || '').trim();
            if (!v) return;
            try { if (v.indexOf(CODE_PREFIX) !== 0) throw new Error('prefix'); this.importBuf(bufOf(v.slice(CODE_PREFIX.length).replace(/\s+/g, ''))); }
            catch (e) { toast('❌ ' + T('comm.bad_code', 'Geçersiz paylaşım kodu.'), '', '❌'); }
        },
        importFile() {
            const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.bko,.zip,application/zip';
            inp.onchange = () => { const f = inp.files && inp.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => this.importBuf(r.result); r.readAsArrayBuffer(f); };
            inp.click();
        },
        renderHtml() {
            const l = this.list(), loc = (typeof getCurrentLocale === 'function') ? getCurrentLocale() : undefined;
            const btn = 'padding:4px 10px;border-radius:6px;cursor:pointer;font-size:11.5px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.06);color:#ddd;';
            const cards = l.map(e => {
                const inst = (typeof AppPackageManager !== 'undefined') && AppPackageManager.isInstalled(e.id);
                return `<div style="background:rgba(255,255,255,.04);border-radius:12px;padding:14px;border:1px solid ${inst ? 'rgba(0,212,255,.25)' : 'rgba(255,255,255,.05)'};">
                    <div style="font-size:30px;">🪄</div>
                    <div style="color:#fff;font-size:14px;font-weight:600;margin:4px 0;">${esc(e.name)}</div>
                    <div style="color:#888;font-size:11.5px;min-height:30px;">${esc(e.desc)}</div>
                    <div style="color:#777;font-size:11px;margin:6px 0;">${esc(T('comm.by', 'yazan'))} ${esc(e.author)} · ${(e.size / 1024).toFixed(0)} KB · ${esc(new Date(e.ts).toLocaleDateString(loc))}</div>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;">
                        <button data-l5c="install" data-id="${esc(e.id)}" ${inst ? 'disabled' : ''} style="${btn}background:rgba(0,212,255,.15);">${esc(inst ? T('comm.installed', 'Kurulu') : T('comm.install', 'Kur'))}</button>
                        <button data-l5c="code" data-id="${esc(e.id)}" style="${btn}">📋 ${esc(T('comm.copy', 'Kodu kopyala'))}</button>
                        <button data-l5c="dl" data-id="${esc(e.id)}" style="${btn}">⬇️ .bko</button>
                        <button data-l5c="rm" data-id="${esc(e.id)}" style="${btn}">🗑️</button>
                    </div></div>`;
            }).join('');
            return `<div style="color:#888;font-size:12px;margin-bottom:10px;">${esc(T('comm.desc', 'Paylaştığın veya içe aktardığın uygulamalar. Sunucu yok: paylaşım kod ya da .bko dosyasıyla yapılır.'))}</div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;">
                    <button data-l5c="icode" style="${btn}">📋 ${esc(T('comm.import_code', 'Kodla ekle'))}</button>
                    <button data-l5c="ifile" style="${btn}">📦 ${esc(T('comm.import_file', '.bko ekle'))}</button>
                </div>
                <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px;">${cards || `<div style="grid-column:1/-1;color:#666;font-size:13px;padding:24px 0;text-align:center;">${esc(T('comm.empty', 'Henüz paylaşılan uygulama yok.'))}</div>`}</div>`;
        },
        wire(root) {
            root.querySelectorAll('[data-l5c]').forEach(b => b.addEventListener('click', () => {
                const id = b.dataset.id;
                switch (b.dataset.l5c) {
                    case 'install': this.install(id); break;
                    case 'code': this.copyCode(id); break;
                    case 'dl': this.download(id); break;
                    case 'rm': this.remove(id); break;
                    case 'icode': this.importCode(); break;
                    case 'ifile': this.importFile(); break;
                }
            }));
        }
    };
    function refreshDW() { try { if (document.querySelector('.window[data-app="dw"]') && typeof renderDwMarket === 'function') renderDwMarket(); } catch (e) {  } }

    function pinApp(id) {
        const where = [];
        try { if (window.Bar2Start && Bar2Start.pin) { Bar2Start.pin(id); where.push('start'); } } catch (e) {  }
        try { if (window.Bar2Taskbar && Bar2Taskbar.pinTaskbar && !Bar2Taskbar.getPins().includes(id)) { Bar2Taskbar.pinTaskbar(id); where.push('taskbar'); } } catch (e) {  }
        return where;
    }

    const refresh = (tab) => {
        if (typeof switchSettingsTab !== 'function') return;
        const content = document.getElementById('settings-content'); if (!content) return;
        const open = Array.from(content.querySelectorAll('.settings-section')).map((s, i) => s.classList.contains('collapsed') ? -1 : i).filter(i => i >= 0);
        const top = content.scrollTop;
        switchSettingsTab(tab || 'personalization');
        const c2 = document.getElementById('settings-content'); if (!c2) return;
        const secs = c2.querySelectorAll('.settings-section');
        open.forEach(i => { const s = secs[i]; if (s && s.classList.contains('collapsed')) { const h = s.querySelector(':scope > h4'); if (h) h.click(); } });
        c2.scrollTop = top;
    };

    function soundHtml() {
        const c = Sound.cfg();
        const opts = Object.keys(THEMES).map(k => `<option value="${k}" ${c.theme === k ? 'selected' : ''}>${esc(T('l5.th_' + k, THEMES[k].label))}</option>`).join('');
        const evs = EVENTS.map(([k, lb0]) => { const lb = T('l5.ev_' + k, lb0); return `
            <div style="display:flex;align-items:center;gap:8px;padding:4px 0;">
                <label style="flex:1;font-size:13px;color:#ccc;display:flex;align-items:center;gap:8px;"><input type="checkbox" class="l5-snd-ev" data-ev="${k}" ${c.ev[k] === false ? '' : 'checked'}> ${esc(lb)}</label>
                <button class="btn-secondary l5-snd-test" data-ev="${k}" style="padding:3px 10px;font-size:11.5px;">▶</button>
            </div>`; }).join('');
        return `
            <div class="settings-section" id="l5-sound">
                <h4>🔔 ${esc(T('l5.snd_h', 'Ses Temaları'))}</h4>
                <div style="color:#888;font-size:11.5px;margin-bottom:10px;">${esc(T('l5.snd_desc', 'Giriş, pencere aç/kapat, bildirim, hata ve seviye atlama sesleri. Ses dosyası yok, anlık üretilir.'))}</div>
                <label style="display:flex;align-items:center;justify-content:space-between;font-size:13px;color:#ccc;margin-bottom:10px;"><span>${esc(T('l5.snd_theme', 'Tema'))}</span><select id="l5-snd-theme" style="padding:5px 8px;border-radius:8px;background:rgba(255,255,255,.06);color:#fff;border:1px solid rgba(255,255,255,.1);">${opts}</select></label>
                <label style="display:flex;align-items:center;gap:10px;font-size:13px;color:#ccc;margin-bottom:8px;"><span style="min-width:60px;">${esc(T('l5.snd_vol', 'Ses'))} <b id="l5-snd-vol-v">${c.vol}</b>%</span><input type="range" id="l5-snd-vol" min="0" max="100" value="${c.vol}" style="flex:1;"></label>
                ${evs}
            </div>`;
    }
    function wireSound() {
        const upd = (fn) => { const c = Sound.cfg(); fn(c); Sound.save(c); };
        document.getElementById('l5-snd-theme')?.addEventListener('change', e => { upd(c => { c.theme = e.target.value; }); if (e.target.value !== 'off') { Sound.play('notify', true); Ach.unlock('sound_designer'); } });
        document.getElementById('l5-snd-vol')?.addEventListener('input', e => { document.getElementById('l5-snd-vol-v').textContent = e.target.value; upd(c => { c.vol = +e.target.value; }); });
        document.getElementById('l5-snd-vol')?.addEventListener('change', () => Sound.play('notify', true));
        document.querySelectorAll('.l5-snd-ev').forEach(cb => cb.addEventListener('change', () => upd(c => { c.ev[cb.dataset.ev] = cb.checked; })));
        document.querySelectorAll('.l5-snd-test').forEach(b => b.addEventListener('click', () => { const c = Sound.cfg(); const was = c.theme; if (was === 'off') { c.theme = 'berke'; Sound.save(c); } Sound.play(b.dataset.ev, true); if (was === 'off') { c.theme = 'off'; Sound.save(c); } }));
    }

    function paletteCommands(add, L) {
        add('mac_toggle', '🔴', Macro.rec ? T('l5.pal_mac_stop', 'Makro kaydını durdur') : T('l5.pal_mac_start', 'Makro kaydını başlat'), 'makro macro kayıt record', () => { if (Macro.rec) Macro.stop(); else Macro.start(); });
        Macro.list().forEach(m => add('mac_' + m.id, '🎬', T('l5.pal_macro', 'Makro: {name}').replace('{name}', m.name), 'makro macro ' + m.name, () => Macro.run(m.id)));
        ['off', 'berke', 'retro', 'soft', 'glass'].forEach(k => add('snd_' + k, '🔔', T('l5.pal_sound', 'Ses teması: {name}').replace('{name}', T('l5.th_' + k, THEMES[k].label)), 'ses tema sound theme ' + k, () => { const c = Sound.cfg(); c.theme = k; Sound.save(c); if (k !== 'off') { Sound.play('notify', true); Ach.unlock('sound_designer'); } }));
        add('privlog', '🕵️', T('l5.pal_privlog', 'Gizlilik günlüğünü aç'), 'gizlilik privacy log günlük kamera mikrofon', () => { window.__pendingTab = 'security'; if (typeof openApp === 'function') openApp('settings'); setTimeout(() => { if (typeof window.openSettingsTarget === 'function') window.openSettingsTarget('security'); }, 250); });
    }

    const Lite5 = {
        sound: Sound, plog: PLog, macro: Macro, xp: XP, ach: Ach, pack: Pack, games: Games, community: Community, pinApp,
        PACK_KEYS,
        renderSound: () => soundHtml(), renderMacro: () => Macro.renderHtml(), renderXP: () => XP.renderHtml(), renderPack: () => Pack.renderHtml(),
        renderSettings() { return soundHtml() + Macro.renderHtml() + XP.renderHtml() + Pack.renderHtml(); },
        wireSettings() { wireSound(); Macro.wire(); Pack.wire(); },
        renderPrivacy() { return PLog.renderHtml(); },
        wirePrivacy() { PLog.wire(); },
        paletteCommands
    };
    window.Lite5 = Lite5;

    function init() {
        try { if (window.Achievements && Achievements.DEFS) Object.keys(NEW_BADGES).forEach(k => { if (!Achievements.DEFS[k]) Achievements.DEFS[k] = NEW_BADGES[k]; }); } catch (e) {  }
        PLog.hook(); Sound.hook(); Macro.hook(); XP.hook(); Games.hook();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
