(function () {
    'use strict';
    if (typeof window === 'undefined' || window.BerkeWrapped) return;

    const KEY = 'berkeos_wrapped_v1';
    const T = (typeof window.WowT === 'function') ? window.WowT : (tr) => tr;
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const pad = n => String(n).padStart(2, '0');
    const dayKey = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    const key = () => ((typeof SystemUsers !== 'undefined' && SystemUsers.prefix) ? SystemUsers.prefix() : '') + KEY;
    const loc = () => (typeof window.appLocale === 'function' ? window.appLocale() : 'tr-TR');

    let data = {};
    function load() {
        try {
            const d = JSON.parse(localStorage.getItem(key()) || '{}');
            data = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
        } catch (e) { data = {}; }
    }
    function bucket(y) {
        if (!data[y] || typeof data[y] !== 'object') data[y] = {};
        const b = data[y];
        if (!b.apps || typeof b.apps !== 'object') b.apps = {};
        if (!b.opens || typeof b.opens !== 'object') b.opens = {};
        if (!b.days || typeof b.days !== 'object') b.days = {};
        if (!Array.isArray(b.hours) || b.hours.length !== 24) b.hours = Array(24).fill(0);
        return b;
    }
    load();

    function appName(id) { try { const a = BerkeDW.apps.find(x => x.id === id); return a ? a.name : id; } catch (e) { return id; } }
    function appIcon(id) { try { const a = BerkeDW.apps.find(x => x.id === id); return a && a.icon ? a.icon : '🧩'; } catch (e) { return '🧩'; } }

    function stats(year) {
        const b = bucket(year);
        const apps = Object.assign({}, b.apps), days = Object.assign({}, b.days), hours = b.hours.slice();
        try {
            const st = window.ScreenTime && window.ScreenTime._data ? window.ScreenTime._data() : null;
            if (st) Object.keys(st).forEach(dk => {
                if (dk.slice(0, 4) !== String(year) || days[dk]) return;
                Object.keys(st[dk]).forEach(id => { const s = +st[dk][id] || 0; apps[id] = (apps[id] || 0) + s; days[dk] = (days[dk] || 0) + s; });
            });
        } catch (e) { }
        const total = Object.values(apps).reduce((a, n) => a + n, 0);
        const top = Object.entries(apps).sort((a, b2) => b2[1] - a[1]);
        const dayList = Object.entries(days).sort((a, b2) => b2[1] - a[1]);
        const hMax = hours.reduce((bi, v, i) => v > hours[bi] ? i : bi, 0);
        const keys = Object.keys(days).sort();
        let streak = 0, best = 0, prev = null;
        keys.forEach(k => {
            const d = new Date(k + 'T00:00:00');
            if (prev && Math.round((d - prev) / 864e5) === 1) streak++; else streak = 1;
            if (streak > best) best = streak;
            prev = d;
        });
        const opens = Object.values(b.opens).reduce((a, n) => a + n, 0);
        let coin = 0; try { coin = window.BerkeCoin ? BerkeCoin.get() : 0; } catch (e) { }
        return { year, total, top, apps, activeDays: keys.length, busiestDay: dayList[0] || null, hour: hours[hMax] > 0 ? hMax : null, streak: best, opens, coin, hours };
    }
    const fmt = s => { const m = Math.round(s / 60); return m >= 60 ? Math.floor(m / 60) + T(' sa ', 'h ') + (m % 60) + T(' dk', 'm') : m + T(' dk', 'm'); };
    const part = h => h === null ? '' : h < 5 ? T('gece kuşu', 'night owl') : h < 12 ? T('sabah insanı', 'early bird') : h < 18 ? T('öğleden sonra insanı', 'afternoon person') : T('akşam insanı', 'evening person');

    const PAL = {
        intro: ['#7c3aed', '#ec4899', '#22d3ee'],
        total: ['#0ea5e9', '#6366f1', '#a855f7'],
        top: ['#f59e0b', '#ef4444', '#ec4899'],
        list: ['#10b981', '#06b6d4', '#3b82f6'],
        hour: ['#6366f1', '#8b5cf6', '#0ea5e9'],
        day: ['#14b8a6', '#22c55e', '#84cc16'],
        streak: ['#f97316', '#e11d48', '#f59e0b'],
        opens: ['#a855f7', '#6366f1', '#ec4899'],
        coin: ['#eab308', '#f97316', '#fde047'],
        end: ['#7c3aed', '#ec4899', '#f59e0b']
    };
    const FLAME = '<svg viewBox="0 0 24 24" width="120" height="120" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>';

    function iconHtml(id, size) {
        let src = null;
        try { src = window.AppIcons && AppIcons.src ? AppIcons.src(id) : null; } catch (e) { src = null; }
        if (src) return `<img src="${esc(src)}" width="${size}" height="${size}" alt="" draggable="false">`;
        return `<span style="font-size:${Math.round(size * .8)}px;line-height:1">${esc(appIcon(id))}</span>`;
    }
    function timeParts(sec) {
        const m = Math.round(sec / 60);
        if (m >= 60) return { n: Math.floor(m / 60), unit: T('saat', 'hours'), rest: (m % 60) + T(' dk', ' min') };
        return { n: m, unit: T('dakika', 'minutes'), rest: '' };
    }

    function slides(s) {
        const out = [];
        out.push({ p: 'intro', type: 'intro', k: 'Berke Wrapped', big: String(s.year), sub: T('BerkeOS\'ta geçen yılın', 'Your year in BerkeOS') });
        if (!s.total) { out.push({ p: 'total', type: 'empty', k: T('Henüz veri yok', 'No data yet'), big: '🌱', sub: T('BerkeOS\'u kullandıkça burası dolacak.', 'This fills up as you use BerkeOS.') }); return out; }
        const tp = timeParts(s.total);
        out.push({ p: 'total', type: 'total', k: T('Bu yıl BerkeOS\'ta', 'This year in BerkeOS'), n: tp.n, unit: tp.unit, rest: tp.rest, ring: Math.min(1, s.activeDays / 365), sub: s.activeDays + T(' farklı günde aktif oldun', ' active days') });
        const t1 = s.top[0];
        out.push({ p: 'top', type: 'top', k: T('Numara bir', 'Number one'), id: t1[0], name: appName(t1[0]), sub: fmt(t1[1]), pct: Math.round(t1[1] / s.total * 100) });
        const list = s.top.slice(0, 5), mx = list[0][1] || 1;
        out.push({ p: 'list', type: 'list', k: T('En çok kullandıkların', 'Your top 5'), rows: list.map(([id, v]) => ({ id, name: appName(id), v: fmt(v), w: Math.max(6, Math.round(v / mx * 100)) })) });
        if (s.hour !== null) out.push({ p: 'hour', type: 'hour', k: T('En aktif saatin', 'Your peak hour'), big: pad(s.hour) + ':00', sub: part(s.hour), hours: s.hours, peak: s.hour });
        if (s.busiestDay) { const d = new Date(s.busiestDay[0] + 'T00:00:00'); out.push({ p: 'day', type: 'day', k: T('En yoğun günün', 'Your busiest day'), month: d.toLocaleDateString(loc(), { month: 'long' }), day: d.getDate(), wd: d.toLocaleDateString(loc(), { weekday: 'long' }), sub: fmt(s.busiestDay[1]) }); }
        if (s.streak > 1) out.push({ p: 'streak', type: 'streak', k: T('En uzun serin', 'Longest streak'), n: s.streak, unit: T('gün üst üste', 'days in a row'), dots: Math.min(s.streak, 14) });
        if (s.opens) out.push({ p: 'opens', type: 'big', k: T('Uygulama geçişi', 'App switches'), n: s.opens, sub: T('kez uygulama değiştirdin', 'times you switched apps'), icon: '🔀' });
        if (s.coin) out.push({ p: 'coin', type: 'big', k: 'BerkeCoin', n: s.coin, sub: T('cüzdanında', 'in your wallet'), icon: '🪙' });
        out.push({ p: 'end', type: 'end', k: T('Özet', 'Recap'), total: tp, top: s.top.slice(0, 3).map(([id]) => id), streak: s.streak, hour: s.hour, share: true });
        return out;
    }

    function rr(x, a, b, w, h, r) {
        x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath();
    }
    function shareImage(s) {
        const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
        const x = c.getContext('2d');
        x.fillStyle = '#0b0d17'; x.fillRect(0, 0, W, H);
        [[160, 180, 620, '#7c3aed'], [980, 420, 560, '#ec4899'], [300, 1200, 640, '#0ea5e9']].forEach(([cx, cy, r, col]) => {
            const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
            g.addColorStop(0, col + 'aa'); g.addColorStop(1, col + '00');
            x.fillStyle = g; x.fillRect(0, 0, W, H);
        });
        x.textAlign = 'left'; x.fillStyle = '#fff';
        x.font = '600 38px system-ui,sans-serif'; x.globalAlpha = .75; x.fillText('BERKE WRAPPED', 90, 120); x.globalAlpha = 1;
        const gr = x.createLinearGradient(90, 0, 700, 0); gr.addColorStop(0, '#c4b5fd'); gr.addColorStop(1, '#f9a8d4');
        x.fillStyle = gr; x.font = '800 190px system-ui,sans-serif'; x.fillText(String(s.year), 80, 300);
        const tp = timeParts(s.total);
        x.fillStyle = '#fff'; x.font = '800 150px system-ui,sans-serif'; x.fillText(String(tp.n), 90, 520);
        const nw = x.measureText(String(tp.n)).width;
        x.font = '600 54px system-ui,sans-serif'; x.globalAlpha = .8; x.fillText(tp.unit + (tp.rest && !/^0 /.test(tp.rest) ? ' ' + tp.rest : ''), 90 + nw + 26, 520); x.globalAlpha = 1;
        x.font = '500 38px system-ui,sans-serif'; x.globalAlpha = .65; x.fillText(T('BerkeOS\'ta geçirdin', 'spent in BerkeOS'), 90, 580); x.globalAlpha = 1;
        const list = s.top.slice(0, 5), mx = list.length ? list[0][1] : 1;
        list.forEach(([id, v], i) => {
            const y = 680 + i * 112;
            x.fillStyle = 'rgba(255,255,255,.08)'; rr(x, 90, y, 900, 92, 26); x.fill();
            const w = Math.max(80, 900 * (v / mx));
            const bg = x.createLinearGradient(90, 0, 90 + w, 0); bg.addColorStop(0, 'rgba(124,58,237,.75)'); bg.addColorStop(1, 'rgba(236,72,153,.75)');
            x.fillStyle = bg; rr(x, 90, y, w, 92, 26); x.fill();
            x.fillStyle = '#fff'; x.textAlign = 'left'; x.font = '700 40px system-ui,sans-serif'; x.fillText((i + 1) + '  ' + appName(id), 122, y + 60);
            x.textAlign = 'right'; x.font = '600 36px system-ui,sans-serif'; x.fillText(fmt(v), 960, y + 60);
        });
        x.textAlign = 'left'; x.fillStyle = '#fff'; x.font = '500 36px system-ui,sans-serif'; x.globalAlpha = .75;
        const bits = [];
        if (s.hour !== null) bits.push('⏰ ' + pad(s.hour) + ':00');
        if (s.streak > 1) bits.push('🔥 ' + s.streak + T(' gün', ' days'));
        bits.push('📅 ' + s.activeDays + T(' gün', ' days'));
        x.fillText(bits.join('     '), 90, 1292); x.globalAlpha = 1;
        x.textAlign = 'right'; x.font = '700 38px system-ui,sans-serif'; x.fillText('BerkeOS', 990, 1292);
        c.toBlob(b => {
            if (!b) return;
            const url = URL.createObjectURL(b), a = document.createElement('a');
            a.href = url; a.download = 'berke-wrapped-' + s.year + '.png';
            document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1500);
        }, 'image/png');
    }

    const CSS = `<style>
.bw{position:relative;height:100%;overflow:hidden;background:#0b0d17;color:#fff;display:flex;flex-direction:column;user-select:none;font-family:inherit}
.bw-bl{position:absolute;border-radius:50%;filter:blur(70px);opacity:.55;transition:background-color 1.2s ease;will-change:transform}
.bw-b1{width:60%;height:60%;left:-12%;top:-14%;animation:bwd1 16s ease-in-out infinite alternate}
.bw-b2{width:52%;height:52%;right:-12%;top:18%;animation:bwd2 19s ease-in-out infinite alternate}
.bw-b3{width:58%;height:58%;left:18%;bottom:-24%;animation:bwd3 22s ease-in-out infinite alternate}
@keyframes bwd1{to{transform:translate(18%,14%) scale(1.15)}}@keyframes bwd2{to{transform:translate(-16%,10%) scale(.9)}}@keyframes bwd3{to{transform:translate(12%,-16%) scale(1.2)}}
.bw-gr{position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.07) 1px,transparent 1px);background-size:26px 26px;opacity:.5;pointer-events:none;mask-image:radial-gradient(ellipse at center,#000 30%,transparent 80%);-webkit-mask-image:radial-gradient(ellipse at center,#000 30%,transparent 80%)}
.bw-pg{position:relative;z-index:2;display:flex;gap:5px;padding:14px 16px 0}
.bw-pg i{flex:1;height:4px;border-radius:3px;background:rgba(255,255,255,.22);overflow:hidden;position:relative}
.bw-pg i::after{content:"";position:absolute;inset:0;background:#fff;transform-origin:left;transform:scaleX(0)}
.bw-pg i.d::after{transform:scaleX(1)}.bw-pg i.a::after{animation:bwf 6.5s linear forwards}.bw.pz .bw-pg i.a::after{animation-play-state:paused}.bw.na .bw-pg i.a::after{animation:none;transform:scaleX(1)}
@keyframes bwf{to{transform:scaleX(1)}}
.bw-st{position:relative;z-index:2;flex:1;display:flex;align-items:center;justify-content:center;padding:10px 28px;cursor:pointer;min-height:0}
.bw-s{width:100%;max-width:560px;display:flex;flex-direction:column;align-items:center;text-align:center;gap:10px}
.bw-s>*{opacity:0;transform:translateY(18px);animation:bwu .7s cubic-bezier(.2,.8,.2,1) forwards}
.bw-s>*:nth-child(2){animation-delay:.12s}.bw-s>*:nth-child(3){animation-delay:.26s}.bw-s>*:nth-child(4){animation-delay:.4s}.bw-s>*:nth-child(5){animation-delay:.54s}
@keyframes bwu{to{opacity:1;transform:none}}
.bw-k{font-size:13px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;opacity:.8}
.bw-mega{font-size:clamp(64px,17vh,150px);font-weight:900;line-height:1;letter-spacing:-.03em;background:linear-gradient(135deg,#fff 20%,rgba(255,255,255,.65));-webkit-background-clip:text;background-clip:text;color:transparent;text-shadow:0 10px 60px rgba(255,255,255,.18)}
.bw-yr{background:linear-gradient(135deg,#c4b5fd,#f9a8d4 55%,#fde68a);-webkit-background-clip:text;background-clip:text;color:transparent}
.bw-sub{font-size:clamp(15px,2.4vh,20px);opacity:.85;line-height:1.4}.bw-un{font-size:clamp(20px,3.6vh,32px);font-weight:700;opacity:.92}
.bw-ring{position:relative;width:min(300px,36vh);height:min(300px,36vh);display:flex;align-items:center;justify-content:center;flex-direction:column}
.bw-ring svg{position:absolute;inset:0;transform:rotate(-90deg)}.bw-ring circle{fill:none;stroke-width:9;stroke-linecap:round}
.bw-ring .r0{stroke:rgba(255,255,255,.14)}.bw-ring .r1{stroke:#fff;stroke-dasharray:var(--len);stroke-dashoffset:var(--len);animation:bwr 1.6s .3s cubic-bezier(.2,.8,.2,1) forwards;filter:drop-shadow(0 0 8px rgba(255,255,255,.6))}
@keyframes bwr{to{stroke-dashoffset:var(--off)}}
.bw-ic{width:clamp(96px,22vh,168px);height:clamp(96px,22vh,168px);border-radius:28%;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.25);backdrop-filter:blur(14px);box-shadow:0 20px 70px rgba(0,0,0,.35),0 0 90px var(--gl,rgba(255,255,255,.3));animation:bwu .7s forwards,bwfl 4s 1s ease-in-out infinite!important}
.bw-ic img{width:78%;height:78%;object-fit:contain;filter:drop-shadow(0 6px 14px rgba(0,0,0,.35))}
@keyframes bwfl{50%{transform:translateY(-8px) rotate(-2deg)}}
.bw-nm{font-size:clamp(28px,6vh,52px);font-weight:800;letter-spacing:-.02em}
.bw-pill{display:inline-block;padding:6px 14px;border-radius:999px;background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.25);font-size:14px;font-weight:600}
.bw-rows{width:100%;display:flex;flex-direction:column;gap:9px}
.bw-row{position:relative;display:flex;align-items:center;gap:12px;height:clamp(44px,8vh,60px);padding:0 14px;border-radius:16px;background:rgba(255,255,255,.09);overflow:hidden;text-align:left;opacity:0;animation:bwu .6s forwards}
.bw-row i{position:absolute;left:0;top:0;bottom:0;width:0;background:linear-gradient(90deg,rgba(255,255,255,.3),rgba(255,255,255,.12));border-radius:16px;animation:bww 1.1s cubic-bezier(.2,.8,.2,1) forwards;animation-delay:inherit}
@keyframes bww{to{width:var(--w)}}
.bw-row>*:not(i){position:relative}.bw-rn{font-weight:800;opacity:.7;width:16px}.bw-row img{width:30px;height:30px;object-fit:contain}.bw-row .n{flex:1;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.bw-row .v{opacity:.85;font-size:14px;font-variant-numeric:tabular-nums}
.bw-hc{display:flex;align-items:flex-end;gap:4px;height:clamp(90px,18vh,150px);width:100%;padding:0 4px}
.bw-hc b{flex:1;border-radius:5px 5px 2px 2px;background:rgba(255,255,255,.25);height:0;animation:bwh .9s cubic-bezier(.2,.8,.2,1) forwards;animation-delay:calc(var(--i)*35ms + .3s)}
.bw-hc b.pk{background:#fff;box-shadow:0 0 24px rgba(255,255,255,.7)}@keyframes bwh{to{height:var(--h)}}
.bw-hl{display:flex;justify-content:space-between;width:100%;padding:0 4px;font-size:11px;opacity:.6}
.bw-cal{width:min(250px,70%);border-radius:26px;overflow:hidden;background:rgba(255,255,255,.95);color:#111827;box-shadow:0 24px 70px rgba(0,0,0,.4);transform:rotate(-3deg)}
.bw-cal div:first-child{background:#ef4444;color:#fff;font-weight:800;letter-spacing:.14em;text-transform:uppercase;font-size:13px;padding:9px}
.bw-cal .d{font-size:clamp(70px,16vh,120px);font-weight:900;line-height:1.05;padding-top:6px}.bw-cal .w{padding-bottom:16px;font-weight:600;opacity:.6}
.bw-fl{filter:drop-shadow(0 0 28px rgba(251,191,36,.85));animation:bwu .7s forwards,bwfk 1.6s .8s ease-in-out infinite alternate!important}
@keyframes bwfk{to{transform:scale(1.08) rotate(2deg)}}
.bw-dots{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;max-width:300px}.bw-dots b{width:12px;height:12px;border-radius:50%;background:#fff;opacity:0;animation:bwp .4s forwards;animation-delay:calc(var(--i)*55ms + .6s)}
@keyframes bwp{from{transform:scale(0)}to{opacity:.9;transform:scale(1)}}
.bw-card{width:100%;border-radius:24px;padding:18px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.22);backdrop-filter:blur(16px);display:flex;flex-direction:column;gap:12px}
.bw-ti{display:flex;justify-content:center;gap:14px}.bw-ti .bw-ic2{width:64px;height:64px;border-radius:18px;background:rgba(255,255,255,.14);display:flex;align-items:center;justify-content:center}.bw-ti img{width:46px;height:46px;object-fit:contain}
.bw-ch{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
.bw-bt{position:relative;z-index:2;display:flex;gap:8px;padding:10px 16px 14px;justify-content:space-between;align-items:center}
.bw-bt>span{display:flex;gap:6px}
.bw button,.bw select{background:rgba(255,255,255,.13);color:#fff;border:1px solid rgba(255,255,255,.22);border-radius:12px;padding:7px 13px;cursor:pointer;font:inherit;backdrop-filter:blur(8px);transition:background .2s,transform .15s}
.bw button:hover,.bw select:hover{background:rgba(255,255,255,.26)}.bw button:active{transform:scale(.94)}.bw select option{color:#000}
.bw button.pr{background:#fff;color:#111827;font-weight:700;border-color:transparent}.bw button.pr:hover{background:#f3f4f6}
@media (prefers-reduced-motion:reduce){.bw *,.bw *::after{animation-duration:.01s!important;animation-delay:0s!important}}
</style>`;

    function slideHtml(c) {
        const k = `<div class="bw-k">${esc(c.k)}</div>`;
        if (c.type === 'intro') return `${k}<div class="bw-mega bw-yr" style="font-size:clamp(80px,24vh,200px)">${esc(c.big)}</div><div class="bw-sub">${esc(c.sub)}</div><div class="bw-pill">${esc(T('Dokun ve başla', 'Tap to begin'))} →</div>`;
        if (c.type === 'empty') return `${k}<div class="bw-mega">${esc(c.big)}</div><div class="bw-sub">${esc(c.sub)}</div>`;
        if (c.type === 'total') {
            const R = 46, L = 2 * Math.PI * R;
            return `${k}<div class="bw-ring"><svg viewBox="0 0 100 100"><circle class="r0" cx="50" cy="50" r="${R}"/><circle class="r1" cx="50" cy="50" r="${R}" style="--len:${L.toFixed(1)};--off:${(L * (1 - Math.max(.02, c.ring))).toFixed(1)}"/></svg><div class="bw-mega" data-n="${c.n}" style="font-size:clamp(54px,12vh,110px)">0</div><div class="bw-un">${esc(c.unit)}</div></div>${c.rest && !/^0 /.test(c.rest) ? `<div class="bw-sub">+ ${esc(c.rest)}</div>` : ''}<div class="bw-pill">${esc(c.sub)}</div>`;
        }
        if (c.type === 'top') return `${k}<div class="bw-ic">${iconHtml(c.id, 96)}</div><div class="bw-nm">${esc(c.name)}</div><div class="bw-sub">${esc(c.sub)}</div><div class="bw-pill">%${c.pct} ${esc(T('zamanının', 'of your time'))}</div>`;
        if (c.type === 'list') return `${k}<div class="bw-rows">${c.rows.map((r, i) => `<div class="bw-row" style="animation-delay:${(i * 110 + 200)}ms"><i style="--w:${r.w}%"></i><span class="bw-rn">${i + 1}</span>${iconHtml(r.id, 30)}<span class="n">${esc(r.name)}</span><span class="v">${esc(r.v)}</span></div>`).join('')}</div>`;
        if (c.type === 'hour') {
            const mx = Math.max(1, ...c.hours);
            return `${k}<div class="bw-mega" style="font-size:clamp(60px,14vh,120px)">${esc(c.big)}</div><div class="bw-hc">${c.hours.map((v, i) => `<b class="${i === c.peak ? 'pk' : ''}" style="--i:${i};--h:${Math.max(4, Math.round(v / mx * 100))}%"></b>`).join('')}</div><div class="bw-hl"><span>00</span><span>06</span><span>12</span><span>18</span><span>23</span></div><div class="bw-pill">${esc(c.sub)}</div>`;
        }
        if (c.type === 'day') return `${k}<div class="bw-cal"><div>${esc(c.month)}</div><div class="d">${c.day}</div><div class="w">${esc(c.wd)}</div></div><div class="bw-pill">${esc(c.sub)}</div>`;
        if (c.type === 'streak') return `${k}<div class="bw-fl">${FLAME}</div><div class="bw-mega" data-n="${c.n}" style="font-size:clamp(60px,14vh,120px)">0</div><div class="bw-un">${esc(c.unit)}</div><div class="bw-dots">${Array.from({ length: c.dots }, (_, i) => `<b style="--i:${i}"></b>`).join('')}</div>`;
        if (c.type === 'big') return `${k}<div style="font-size:clamp(48px,10vh,84px)">${c.icon}</div><div class="bw-mega" data-n="${c.n}">0</div><div class="bw-sub">${esc(c.sub)}</div>`;
        if (c.type === 'end') return `${k}<div class="bw-card"><div class="bw-ti">${c.top.map(id => `<div class="bw-ic2">${iconHtml(id, 46)}</div>`).join('')}</div><div class="bw-mega" style="font-size:clamp(46px,10vh,84px)">${c.total.n}<span class="bw-un" style="-webkit-text-fill-color:#fff"> ${esc(c.total.unit)}</span></div><div class="bw-ch">${c.hour !== null ? `<span class="bw-pill">⏰ ${pad(c.hour)}:00</span>` : ''}${c.streak > 1 ? `<span class="bw-pill">🔥 ${c.streak}</span>` : ''}</div></div><div class="bw-sub">${esc(T('Gelecek yıl görüşürüz 👋', 'See you next year 👋'))}</div>`;
        return k;
    }

    function renderLocked(body) {
        const now = new Date();
        const left = Math.max(1, Math.ceil((new Date(now.getFullYear(), 11, 1) - now) / 864e5));
        body.innerHTML = CSS + `<div class="bw"><div class="bw-bl bw-b1" style="background-color:#6366f1"></div><div class="bw-bl bw-b2" style="background-color:#a855f7"></div><div class="bw-bl bw-b3" style="background-color:#0ea5e9"></div><div class="bw-gr"></div><div class="bw-st" style="cursor:default"><div class="bw-s"><div class="bw-k">Berke Wrapped</div><div style="font-size:clamp(56px,12vh,96px)">🔒</div><div class="bw-nm">${esc(T('Aralık\'ta açılır', 'Opens in December'))}</div><div class="bw-sub">${esc(T('Yıllık özetin yalnızca Aralık ayında görüntülenebilir.', 'Your yearly recap can only be viewed in December.'))}</div><div class="bw-pill">⏳ ${left} ${esc(T('gün kaldı', left === 1 ? 'day left' : 'days left'))}</div></div></div></div>`;
        if (typeof showNotification === 'function') showNotification('🔒 Berke Wrapped', T('Berke Wrapped yalnızca Aralık ayında açılır. ' + left + ' gün kaldı.', 'Berke Wrapped only opens in December. ' + left + (left === 1 ? ' day left.' : ' days left.')), '🔒');
    }

    function render(body) {
        if (new Date().getMonth() !== 11) { renderLocked(body); return; }
        if (typeof window.BerkeWrappedFlush === 'function') window.BerkeWrappedFlush();
        load();
        const nowY = new Date().getFullYear();
        const years = Object.keys(data).map(Number).filter(n => n > 2000);
        if (years.indexOf(nowY) < 0) years.push(nowY);
        years.sort((a, b) => b - a);
        let year = nowY, i = 0, s = stats(year), sl = slides(s), paused = false, raf = 0;
        body.innerHTML = CSS + `<div class="bw"><div class="bw-bl bw-b1"></div><div class="bw-bl bw-b2"></div><div class="bw-bl bw-b3"></div><div class="bw-gr"></div><div class="bw-pg"></div><div class="bw-st" data-a="stage"><div class="bw-s"></div></div><div class="bw-bt"><select data-a="year"></select><span><button data-a="pp" title="${esc(T('Duraklat / oynat', 'Pause / play'))}">⏸</button><button data-a="prev">‹</button><button data-a="next">›</button><button class="pr" data-a="img" style="display:none">⬇ PNG</button></span></div></div>`;
        const root = body.querySelector('.bw'), pg = root.querySelector('.bw-pg'), st = root.querySelector('.bw-s'), blobs = root.querySelectorAll('.bw-bl'), yr = root.querySelector('select'), pp = root.querySelector('[data-a="pp"]'), img = root.querySelector('[data-a="img"]');
        yr.innerHTML = years.map(y => `<option value="${y}">${y}</option>`).join('');
        function countUp() {
            cancelAnimationFrame(raf);
            const els = [...st.querySelectorAll('[data-n]')];
            if (!els.length) return;
            const t0 = performance.now(), D = 1400;
            const step = now => {
                if (!root.isConnected) return;
                const p = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - p, 3);
                els.forEach(el => { el.textContent = Math.round((+el.dataset.n) * e).toLocaleString(loc()); });
                if (p < 1) raf = requestAnimationFrame(step);
            };
            raf = requestAnimationFrame(step);
        }
        function draw() {
            const c = sl[i], pal = PAL[c.p] || PAL.intro, last = i === sl.length - 1;
            blobs.forEach((b, n) => { b.style.backgroundColor = pal[n]; });
            root.style.setProperty('--gl', pal[0] + '99');
            pg.innerHTML = sl.map((_, n) => `<i class="${n < i ? 'd' : n === i ? 'a' : ''}"></i>`).join('');
            root.classList.toggle('na', last);
            st.innerHTML = slideHtml(c);
            img.style.display = c.share ? '' : 'none';
            yr.value = String(year);
            pp.textContent = paused ? '▶' : '⏸';
            root.classList.toggle('pz', paused);
            countUp();
            const a = pg.querySelector('i.a');
            if (a && !last) a.addEventListener('animationend', () => { if (!paused && root.isConnected) go(1); }, { once: true });
        }
        function go(d) {
            const n = i + d;
            if (n < 0 || n >= sl.length) return;
            i = n; draw();
        }
        root.addEventListener('click', e => {
            const b = e.target.closest('[data-a]'); if (!b) return;
            const a = b.dataset.a;
            if (a === 'stage') { const r = b.getBoundingClientRect(); if (e.clientX - r.left < r.width * .3) go(-1); else if (i < sl.length - 1) go(1); else { i = 0; draw(); } }
            else if (a === 'next') { if (i < sl.length - 1) go(1); else { i = 0; draw(); } }
            else if (a === 'prev') go(-1);
            else if (a === 'pp') { paused = !paused; root.classList.toggle('pz', paused); pp.textContent = paused ? '▶' : '⏸'; if (!paused) draw(); }
            else if (a === 'img') shareImage(s);
        });
        root.addEventListener('change', e => {
            if (e.target === yr) { year = +yr.value; s = stats(year); sl = slides(s); i = 0; draw(); }
        });
        draw();
    }

    window.BerkeWrapped = { stats, render };

    (function reg() {
        if (typeof BerkeDW === 'undefined' || typeof LiteApps === 'undefined') { setTimeout(reg, 300); return; }
        if (!BerkeDW.apps.some(a => a.id === 'berkewrapped')) BerkeDW.apps.push({ id: 'berkewrapped', name: 'Berke Wrapped', icon: '🎁', category: 'Sistem', installed: true });
        LiteApps.register('berkewrapped', { setup: (win, body) => render(body), teardown: () => { } });
    })();
})();
