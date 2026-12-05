const AK = (function () {
    const lang = () => { try { return typeof getCurrentLang === 'function' ? getCurrentLang() : 'tr'; } catch (e) { return 'tr'; } };
    const L = (tr, en, de, fr) => { const l = lang(); return l === 'tr' ? tr : l === 'de' ? (de || en) : l === 'fr' ? (fr || en) : en; };
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    const P = {
        play: '<polygon points="6 3 20 12 6 21 6 3"/>',
        pause: '<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/>',
        rotateCw: '<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>',
        rotateCcw: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
        left: '<path d="m15 18-6-6 6-6"/>', right: '<path d="m9 18 6-6-6-6"/>',
        down: '<path d="m6 9 6 6 6-6"/>', up: '<path d="m18 15-6-6-6 6"/>',
        chevronsDown: '<path d="m7 6 5 5 5-5"/><path d="m7 13 5 5 5-5"/>',
        refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
        volume: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>',
        volumeX: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" x2="16" y1="9" y2="15"/><line x1="16" x2="22" y1="9" y2="15"/>',
        trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-1.97 1.52C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98 1.97 1.52 1.18.57 2.03 2.06 2.03 3.48"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
        bulb: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
        eraser: '<path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/>',
        pencil: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/>',
        undo: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>',
        redo: '<path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3l3 2.7"/>',
        archive: '<rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>',
        timer: '<line x1="10" x2="14" y1="2" y2="2"/><line x1="12" x2="15" y1="14" y2="11"/><circle cx="12" cy="14" r="8"/>',
        heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
        check: '<path d="M20 6 9 17l-5-5"/>',
        calendar: '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
        flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
        grid: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/><path d="M9 3v18"/><path d="M15 3v18"/>',
        layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
        zap: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
        gauge: '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
        x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
        shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
        sparkles: '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>'
    };
    const ico = (n, s) => `<svg viewBox="0 0 24 24" width="${s || 16}" height="${s || 16}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:none;vertical-align:middle">${P[n] || ''}</svg>`;

    const SND_KEY = 'berkeos_arcade_sound';
    let ac = null;
    const sound = {
        on: (function () { try { return localStorage.getItem(SND_KEY) !== '0'; } catch (e) { return true; } })(),
        toggle() { this.on = !this.on; try { localStorage.setItem(SND_KEY, this.on ? '1' : '0'); } catch (e) {  } return this.on; },
        _ctx() {
            try { if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (C) ac = new C(); } if (ac && ac.state === 'suspended') ac.resume(); } catch (e) { ac = null; }
            return ac;
        },
        tone(f, d, type, vol, t0, slide) {
            const c = this._ctx(); if (!c) return;
            const t = c.currentTime + (t0 || 0), o = c.createOscillator(), g = c.createGain();
            o.type = type || 'square'; o.frequency.setValueAtTime(f, t);
            if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, slide), t + d);
            g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.05, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
            o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + 0.02);
        },
        play(n) {
            if (!this.on) return;
            const T = (f, d, ty, v, t0, sl) => this.tone(f, d, ty, v, t0, sl);
            switch (n) {
                case 'move': T(330, 0.03, 'square', 0.025); break;
                case 'rotate': T(520, 0.05, 'square', 0.03); break;
                case 'hold': T(400, 0.07, 'triangle', 0.05, 0, 600); break;
                case 'drop': T(160, 0.09, 'triangle', 0.09, 0, 70); break;
                case 'lock': T(210, 0.05, 'square', 0.04); break;
                case 'clear1': T(520, 0.09, 'triangle', 0.07); T(780, 0.12, 'triangle', 0.07, 0.07); break;
                case 'clear2': T(520, 0.08, 'triangle', 0.07); T(660, 0.08, 'triangle', 0.07, 0.07); T(880, 0.14, 'triangle', 0.07, 0.14); break;
                case 'clear3': [523, 659, 784, 1046].forEach((f, i) => T(f, 0.1, 'triangle', 0.07, i * 0.07)); break;
                case 'clear4': [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => T(f, 0.12, 'sawtooth', 0.05, i * 0.06)); break;
                case 'level': [440, 554, 659, 880].forEach((f, i) => T(f, 0.1, 'square', 0.04, i * 0.08)); break;
                case 'over': [392, 330, 262, 196].forEach((f, i) => T(f, 0.2, 'sawtooth', 0.05, i * 0.17, f * 0.8)); break;
                case 'eat': T(620, 0.06, 'square', 0.04); T(930, 0.08, 'square', 0.04, 0.05); break;
                case 'gold': [784, 988, 1175, 1568].forEach((f, i) => T(f, 0.08, 'triangle', 0.06, i * 0.05)); break;
                case 'die': T(300, 0.35, 'sawtooth', 0.07, 0, 60); break;
                case 'place': T(600, 0.05, 'triangle', 0.05); break;
                case 'note': T(760, 0.03, 'square', 0.025); break;
                case 'error': T(160, 0.18, 'sawtooth', 0.06, 0, 110); break;
                case 'win': [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => T(f, 0.14, 'triangle', 0.07, i * 0.09)); break;
                case 'click': T(450, 0.03, 'triangle', 0.04); break;
                case 'unit': T(880, 0.09, 'triangle', 0.05); T(1175, 0.1, 'triangle', 0.05, 0.07); break;
            }
        }
    };

    const bestKey = (id) => 'berkeos_arcade_best_' + id;
    const best = (id) => { try { const v = parseFloat(localStorage.getItem(bestKey(id))); return isFinite(v) ? v : null; } catch (e) { return null; } };
    const setBest = (id, v, lower) => {
        const cur = best(id);
        if (cur == null || (lower ? v < cur : v > cur)) { try { localStorage.setItem(bestKey(id), String(v)); } catch (e) {  } return true; }
        return false;
    };
    const report = (id, score, lower) => { try { if (window.Lite5 && Lite5.games) Lite5.games.reportScore(id, score, lower ? { lower: true } : undefined); } catch (e) {  } };
    const reportWin = (id) => { try { if (window.Lite5 && Lite5.games) Lite5.games.reportWin(id); } catch (e) {  } };

    const isActive = (host) => { const w = host && host.closest && host.closest('.window'); return !w || w.classList.contains('active'); };
    const fmtTime = (s) => { s = Math.max(0, Math.floor(s)); const m = Math.floor(s / 60), r = s % 60; return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r; };
    const nf = (n) => Number(n).toLocaleString(lang() === 'tr' ? 'tr-TR' : lang() === 'de' ? 'de-DE' : lang() === 'fr' ? 'fr-FR' : 'en-US');

    const CSS = `
.ak-root{position:relative;width:100%;height:100%;display:flex;flex-direction:column;overflow:hidden;color:#e8f1ff;font:13px/1.4 system-ui,-apple-system,'Segoe UI',sans-serif;user-select:none;-webkit-user-select:none;--a:#22d3ee;--b:#8b5cf6;background:radial-gradient(900px 520px at 50% -10%,color-mix(in srgb,var(--b) 28%,transparent),transparent 70%),linear-gradient(180deg,#0b1020,#070a14);container-type:size}
.ak-root *{box-sizing:border-box}
.ak-stage{position:relative;flex:1;min-height:0;display:flex;align-items:center;justify-content:center}
.ak-stage canvas{display:block;touch-action:none;border-radius:14px}
.ak-tools{position:absolute;top:8px;right:8px;display:flex;gap:6px;z-index:3}
.ak-ib{width:32px;height:32px;border-radius:10px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.07);color:#dfeaff;display:flex;align-items:center;justify-content:center;cursor:pointer;transition:background .15s,transform .1s}
.ak-ib:hover{background:rgba(255,255,255,.16)}.ak-ib:active{transform:scale(.92)}
.ak-touch{display:none;gap:8px;justify-content:center;padding:6px 10px 10px;flex-wrap:wrap}
@media (pointer:coarse){.ak-touch{display:flex}}
.ak-tb{min-width:54px;height:46px;padding:0 14px;border-radius:14px;border:1px solid rgba(255,255,255,.14);background:linear-gradient(180deg,rgba(255,255,255,.14),rgba(255,255,255,.05));color:#fff;display:flex;align-items:center;justify-content:center;touch-action:none}
.ak-tb:active{background:color-mix(in srgb,var(--a) 40%,transparent)}
.ak-ov{position:absolute;inset:0;z-index:5;display:flex;align-items:center;justify-content:center;padding:14px;background:rgba(5,8,18,.72);backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px);animation:akFade .22s ease;overflow:auto}
.ak-card{width:min(420px,100%);max-height:100%;overflow:auto;padding:22px 22px 18px;border-radius:22px;text-align:center;background:linear-gradient(180deg,rgba(255,255,255,.1),rgba(255,255,255,.04));border:1px solid rgba(255,255,255,.16);box-shadow:0 24px 70px rgba(0,0,0,.55),0 0 60px color-mix(in srgb,var(--a) 22%,transparent);animation:akPop .28s cubic-bezier(.2,1.3,.4,1)}
.ak-logo{width:64px;height:64px;margin:0 auto 10px;border-radius:19px;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,var(--a),var(--b));box-shadow:0 8px 26px color-mix(in srgb,var(--a) 45%,transparent);color:#fff}
.ak-logo svg{width:36px;height:36px}
.ak-title{font-size:28px;font-weight:900;letter-spacing:.02em;background:linear-gradient(90deg,#fff,var(--a));-webkit-background-clip:text;background-clip:text;color:transparent;line-height:1.1}
.ak-sub{margin:6px 0 12px;opacity:.78;font-size:13px}
.ak-badge{display:inline-flex;align-items:center;gap:6px;padding:4px 12px;border-radius:99px;font-weight:800;font-size:12px;margin:0 0 10px;background:linear-gradient(90deg,#f59e0b,#ef4444);color:#fff;box-shadow:0 4px 18px rgba(245,158,11,.4);animation:akPulse 1.2s ease infinite}
.ak-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(88px,1fr));gap:8px;margin:0 0 14px}
.ak-stat{padding:8px 6px;border-radius:12px;background:rgba(0,0,0,.28);border:1px solid rgba(255,255,255,.07)}
.ak-stat b{display:block;font-size:19px;font-weight:800;color:#fff}.ak-stat span{font-size:10.5px;text-transform:uppercase;letter-spacing:.07em;opacity:.65}
.ak-keys{display:grid;grid-template-columns:1fr 1fr;gap:6px 12px;margin:0 0 14px;text-align:left;font-size:12px;opacity:.92}
.ak-keys div{display:flex;align-items:center;gap:7px;min-width:0}
.ak-k{display:inline-flex;align-items:center;justify-content:center;min-width:24px;height:22px;padding:0 6px;border-radius:6px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.2);border-bottom-width:2px;font:700 11px system-ui;color:#fff;white-space:nowrap}
.ak-btns{display:flex;flex-direction:column;gap:8px}
.ak-btn{display:flex;align-items:center;justify-content:center;gap:8px;padding:12px 18px;border-radius:14px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.08);color:#fff;font:700 14px system-ui;cursor:pointer;transition:transform .12s,background .15s,box-shadow .15s}
.ak-btn:focus{outline:none}.ak-btn:focus-visible{box-shadow:0 0 0 3px rgba(255,255,255,.35)}
.ak-btn:hover{background:rgba(255,255,255,.16);transform:translateY(-1px)}
.ak-btn.pri{border:0;background:linear-gradient(135deg,var(--a),var(--b));box-shadow:0 8px 24px color-mix(in srgb,var(--a) 40%,transparent);font-size:15px}
.ak-btn.pri:hover{box-shadow:0 10px 30px color-mix(in srgb,var(--a) 60%,transparent);filter:brightness(1.08)}
.ak-seg{display:flex;gap:4px;padding:4px;border-radius:13px;background:rgba(0,0,0,.3);margin:0 0 10px}
.ak-seg button{flex:1;padding:8px 6px;border:0;border-radius:9px;background:transparent;color:rgba(255,255,255,.7);font:700 12.5px system-ui;cursor:pointer;transition:background .15s,color .15s}
.ak-seg button.on{background:linear-gradient(135deg,color-mix(in srgb,var(--a) 70%,#000),color-mix(in srgb,var(--b) 70%,#000));color:#fff;box-shadow:0 2px 10px rgba(0,0,0,.35)}
.ak-lbl{font-size:10.5px;text-transform:uppercase;letter-spacing:.08em;opacity:.6;margin:2px 0 5px;text-align:left}
@keyframes akFade{from{opacity:0}to{opacity:1}}
@keyframes akPop{from{opacity:0;transform:scale(.88) translateY(10px)}to{opacity:1;transform:none}}
@keyframes akPulse{50%{transform:scale(1.06)}}
`;
    function injectCss() {
        if (document.getElementById('ak-css')) return;
        const s = document.createElement('style'); s.id = 'ak-css'; s.textContent = CSS; document.head.appendChild(s);
    }

    function overlay(root, o) {
        closeOverlay(root);
        const el = document.createElement('div'); el.className = 'ak-ov';
        const stats = (o.stats || []).map(s => `<div class="ak-stat"><b>${esc(s[1])}</b><span>${esc(s[0])}</span></div>`).join('');
        const keys = (o.keys || []).map(k => `<div><span class="ak-k">${k[0]}</span><span>${esc(k[1])}</span></div>`).join('');
        const btns = (o.buttons || []).map((b, i) => `<button class="ak-btn${b.pri ? ' pri' : ''}" data-i="${i}">${b.icon ? ico(b.icon, 17) : ''}${esc(b.label)}</button>`).join('');
        el.innerHTML = `<div class="ak-card">${o.icon ? `<div class="ak-logo">${o.icon}</div>` : ''}
            <div class="ak-title">${esc(o.title)}</div>${o.sub ? `<div class="ak-sub">${esc(o.sub)}</div>` : ''}
            ${o.badge ? `<div class="ak-badge">${ico('trophy', 14)}${esc(o.badge)}</div>` : ''}
            ${stats ? `<div class="ak-stats">${stats}</div>` : ''}${o.extra ? `<div class="ak-extra">${o.extra}</div>` : ''}
            ${keys ? `<div class="ak-keys">${keys}</div>` : ''}<div class="ak-btns">${btns}</div></div>`;
        el.querySelectorAll('.ak-btn').forEach(b => { b.onclick = () => { sound.play('click'); const d = o.buttons[+b.dataset.i]; if (d && d.fn) d.fn(); }; });
        el.addEventListener('pointerdown', e => e.stopPropagation());
        root.appendChild(el);
        const pri = el.querySelector('.ak-btn.pri'); if (pri) { try { pri.focus({ preventScroll: true }); } catch (e) {  } }
        return el;
    }
    function closeOverlay(root) { const e = root && root.querySelector(':scope > .ak-ov'); if (e) e.remove(); }
    function seg(items, cur) {
        return `<div class="ak-seg">${items.map(i => `<button type="button" data-v="${esc(i[0])}" class="${String(i[0]) === String(cur) ? 'on' : ''}">${esc(i[1])}</button>`).join('')}</div>`;
    }
    function bindSeg(scope, cb) {
        scope.querySelectorAll('.ak-seg').forEach(g => g.querySelectorAll('button').forEach(b => {
            b.onclick = (e) => { e.stopPropagation(); g.querySelectorAll('button').forEach(x => x.classList.remove('on')); b.classList.add('on'); sound.play('click'); cb(g, b.dataset.v); };
        }));
    }

    function fit(stage, cv, W, H, pad) {
        pad = pad == null ? 8 : pad;
        const apply = () => {
            const r = stage.getBoundingClientRect();
            const s = Math.min((r.width - pad * 2) / W, (r.height - pad * 2) / H);
            if (!(s > 0.05)) return;
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            cv.style.width = Math.floor(W * s) + 'px'; cv.style.height = Math.floor(H * s) + 'px';
            const pw = Math.round(W * s * dpr), ph = Math.round(H * s * dpr);
            if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
            cv._k = pw / W;
        };
        const ro = new ResizeObserver(apply); ro.observe(stage); apply(); return ro;
    }
    function rr(c, x, y, w, h, r) {
        r = Math.min(r, w / 2, h / 2);
        c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
        c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
    }

    return { L, lang, esc, ico, P, sound, best, setBest, report, reportWin, isActive, fmtTime, nf, injectCss, overlay, closeOverlay, seg, bindSeg, fit, rr };
})();
window.AK = AK;
