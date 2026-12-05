(function () {
    'use strict';
    if (typeof window === 'undefined' || window.ScreenTime) return;

    const KEY = 'berkeos_screentime_v1', TICK = 5, IDLE_MS = 120000, KEEP_DAYS = 30;
    const T = (typeof window !== 'undefined' && window.WowT) || ((tr, en) => tr);
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const dayKey = d => { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

    let data = {}, lastInput = Date.now(), dirty = false;
    function load() { try { data = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { data = {}; } }
    function save() {
        if (!dirty) return; dirty = false;
        const keys = Object.keys(data).sort(); while (keys.length > KEEP_DAYS) delete data[keys.shift()];
        try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { }
    }
    function appName(id) { try { const a = BerkeDW.apps.find(x => x.id === id); return a ? a.name : id; } catch (e) { return id; } }

    function sample() {
        if (document.hidden || Date.now() - lastInput > IDLE_MS) return;
        const w = document.querySelector('#window-container .window.active');
        const id = w && w.dataset.app; if (!id) return;
        const k = dayKey(); (data[k] = data[k] || {}); data[k][id] = (data[k][id] || 0) + TICK; dirty = true;
    }
    ['mousemove', 'keydown', 'mousedown', 'touchstart'].forEach(ev => document.addEventListener(ev, () => { lastInput = Date.now(); }, { passive: true, capture: true }));
    load();
    setInterval(sample, TICK * 1000);
    setInterval(save, 30000);
    window.addEventListener('beforeunload', save);
    document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

    function totals(days) {
        const out = {}, now = new Date();
        for (let i = 0; i < days; i++) { const d = new Date(now); d.setDate(now.getDate() - i); const e = data[dayKey(d)]; if (e) for (const a in e) out[a] = (out[a] || 0) + e[a]; }
        return out;
    }
    const mins = s => Math.round(s / 60);
    const fmt = s => { const m = mins(s); return m >= 60 ? Math.floor(m / 60) + T(' sa ', 'h ') + (m % 60) + T(' dk', 'm') : m + T(' dk', 'm'); };

    function render(body) {
        const today = totals(1), week = totals(7);
        const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
        const bars = (o, n) => {
            const arr = Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n), top = arr.length ? arr[0][1] : 1;
            return arr.length ? arr.map(([id, s]) => `<div class="st-r"><span class="st-n">${esc(appName(id))}</span><span class="st-b"><i style="width:${Math.max(3, Math.round(s / top * 100))}%"></i></span><span class="st-v">${esc(fmt(s))}</span></div>`).join('') : `<div class="st-e">${esc(T('Henüz veri yok. Birkaç dakika uygulama kullan.', 'No data yet. Use some apps for a few minutes.'))}</div>`;
        };
        const days = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); const e = data[dayKey(d)] || {}; return { l: d.toLocaleDateString(window.appLocale(), { weekday: 'short' }), s: sum(e) }; });
        const mx = Math.max(60, ...days.map(d => d.s));
        body.innerHTML = `<style>
.st{height:100%;overflow:auto;background:#10131c;color:#e8ecff;padding:18px;font-size:13px}
.st h3{margin:0 0 8px;font-size:14px;opacity:.85}.st .big{font-size:30px;font-weight:800;margin-bottom:12px}
.st-r{display:flex;align-items:center;gap:10px;margin:6px 0}.st-n{flex:0 0 130px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.st-b{flex:1;height:8px;border-radius:4px;background:rgba(255,255,255,.09);overflow:hidden}.st-b i{display:block;height:100%;background:var(--accent-color,#00D4FF)}
.st-v{flex:0 0 78px;text-align:right;opacity:.7}.st-e{opacity:.55;padding:10px 0}
.st-w{display:flex;gap:8px;align-items:flex-end;height:90px;margin:8px 0 18px}.st-w div{flex:1;text-align:center;font-size:11px;opacity:.9}.st-w b{display:block;background:rgba(0,212,255,.55);border-radius:5px 5px 0 0;min-height:2px;margin-bottom:4px}
.st button{background:rgba(255,255,255,.09);color:inherit;border:1px solid rgba(255,255,255,.15);border-radius:9px;padding:6px 12px;cursor:pointer;font:inherit;margin-right:8px}
.st button:hover{background:rgba(255,255,255,.18)}#st-ai{margin-top:12px;line-height:1.6;white-space:pre-wrap;opacity:.9}
</style><div class="st">
<h3>${esc(T('Bugün', 'Today'))}</h3><div class="big">${esc(fmt(sum(today)))}</div>${bars(today, 6)}
<h3 style="margin-top:20px">${esc(T('Son 7 gün', 'Last 7 days'))}</h3>
<div class="st-w">${days.map(d => `<div><b style="height:${Math.round(d.s / mx * 70)}px"></b>${esc(d.l)}</div>`).join('')}</div>
${bars(week, 8)}
<div style="margin-top:18px"><button id="st-sum">✨ ${esc(T('AI haftalık özet', 'AI weekly summary'))}</button><button id="st-clr">🧹 ${esc(T('Verileri temizle', 'Clear data'))}</button><button id="st-ref">↻</button></div>
<div id="st-ai"></div><div class="st-e" style="margin-top:14px">${esc(T('Veriler yalnızca bu cihazda tutulur. 2 dk işlem yoksa süre sayılmaz.', 'Data stays on this device. Idle time (2 min) is not counted.'))}</div></div>`;
        body.querySelector('#st-ref').onclick = () => { sample(); render(body); };
        body.querySelector('#st-clr').onclick = () => { data = {}; dirty = true; try { localStorage.removeItem(KEY); } catch (e) { } render(body); };
        body.querySelector('#st-sum').onclick = async () => {
            const out = body.querySelector('#st-ai'); const w = totals(7);
            if (!Object.keys(w).length) { out.textContent = T('Özetlenecek veri yok.', 'Nothing to summarize.'); return; }
            if (typeof BerkeAI === 'undefined' || !BerkeAI.ask) { out.textContent = 'BerkeAI yok'; return; }
            out.textContent = '⏳ …';
            const list = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([id, s]) => appName(id) + ': ' + mins(s) + ' dk').join('\n');
            try {
                const r = await BerkeAI.ask('Aşağıda son 7 günde BerkeOS uygulama kullanım dakikaları var. 4 kısa cümleyle Türkçe, samimi bir özet ve 1 pratik öneri yaz. Veri uydurma.\n' + list, {}, null, null, { noTools: true, maxTokens: 300, temperature: 0.4 });
                out.textContent = r && r.success && r.reply ? r.reply : '❌ ' + ((r && (r.message || r.error)) || 'AI');
            } catch (e) { out.textContent = '❌ ' + (e.message || e); }
        };
    }

    window.ScreenTime = { render, totals, sample, _data: () => data };

    let tries = 0;
    (function reg() {
        if (typeof BerkeDW === 'undefined' || typeof LiteApps === 'undefined') { if (tries++ < 60) setTimeout(reg, 400); return; }
        if (BerkeDW.apps.some(a => a.id === 'screentime')) return;
        BerkeDW.apps.push({ id: 'screentime', name: T('Ekran Süresi', 'Screen Time'), icon: '⏱️', category: 'Sistem', installed: true });
        LiteApps.register('screentime', { setup: (win, body) => render(body), teardown: () => { save(); } });
    })();
    let pt = 0;
    (function hook() {
        if (typeof CommandPalette === 'undefined') { if (pt++ < 40) setTimeout(hook, 500); return; }
        if (CommandPalette._st) return; CommandPalette._st = true;
        const oc = CommandPalette.commands.bind(CommandPalette);
        CommandPalette.commands = function () { const c = oc(); c.push({ id: 'cmd:screentime', group: 'commands', icon: '⏱️', title: T('Ekran Süresi', 'Screen Time'), keys: 'ekran süresi screen time kullanım istatistik odak', run: () => openApp('screentime'), sub: T('Uygulama kullanım paneli', 'App usage dashboard') }); return c; };
    })();
})();
