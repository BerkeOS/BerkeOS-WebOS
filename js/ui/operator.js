(function () {
    'use strict';
    if (typeof window === 'undefined' || window.Operator) return;

    const MAX_STEPS = 12;
    const DANGER = /(sil\b|silme|delete|remove|format|sıfırla|sifirla|reset|kaldır|kaldir|uninstall|factory|temizle|clear all|boşalt|bosalt|empty)/i;
    const T = (typeof window !== 'undefined' && window.WowT) || ((tr, en) => tr);
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const SV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">';
    const BOT = SV + '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 8V4M9 14h.01M15 14h.01M2 14h2M20 14h2"/></svg>';
    const XI = SV + '<path d="M18 6 6 18M6 6l12 12"/></svg>';
    const fold = s => String(s || '').replace(/[İIıÇçĞğÖöŞşÜü]/g, c => ({ 'İ': 'i', 'I': 'i', 'ı': 'i', 'Ç': 'c', 'ç': 'c', 'Ğ': 'g', 'ğ': 'g', 'Ö': 'o', 'ö': 'o', 'Ş': 's', 'ş': 's', 'Ü': 'u', 'ü': 'u' }[c])).toLowerCase();

    const S = { busy: false, abort: false, ui: null, cursor: null };

    function appList() { try { return BerkeDW.apps.filter(a => a.installed !== false).map(a => a.id + '=' + String(a.name).replace(/[|=]/g, ' ')).join(', '); } catch (e) { return ''; } }
    function openWins() { return [...document.querySelectorAll('#window-container .window')].map(w => w.dataset.app).filter(Boolean).join(', ') || '-'; }
    function themeList() { try { return Object.keys(Themes).join(', '); } catch (e) { return ''; } }

    function systemPrompt() {
        return `Sen BerkeOS Operator'sün. Kullanıcının hedefini masaüstünde yapılacak KISA bir eylem listesine çevir.
SADECE bir JSON dizisi döndür (açıklama/markdown yok). En fazla ${MAX_STEPS} eylem. İzin verilen eylemler:
{"a":"open_app","app":"<uygulama id>"}  {"a":"close_app","app":"<id>"}  {"a":"theme","name":"<tema>"}  {"a":"desktop","n":<sanal masaüstü no>}
{"a":"click_text","text":"<aktif penceredeki düğme/menü yazısı>"}  {"a":"type","text":"<yazılacak metin>"}  {"a":"press","key":"Enter|Tab|Escape"}
{"a":"wait","ms":<100-2000>}  {"a":"open_file","name":"<dosya adı parçası>"}  {"a":"recall","q":"<doğal dilde arama>"}  {"a":"notify","text":"<mesaj>"}
Kurallar: Silme/format/sıfırlama YAPMA. Uygulama açtıktan sonra 400 ms wait koy. Emin değilsen daha az eylem döndür.
Uygulamalar: ${appList()}
Açık pencereler: ${openWins()}
Temalar: ${themeList()}`;
    }

    function parsePlan(reply) {
        const m = /\[[\s\S]*\]/.exec(String(reply || '')); if (!m) return null;
        try { const a = JSON.parse(m[0]); return Array.isArray(a) ? a.filter(x => x && typeof x.a === 'string').slice(0, MAX_STEPS) : null; } catch (e) { return null; }
    }

    function ensureUi() {
        if (S.ui) return;
        const st = document.createElement('style'); st.id = 'bop-css';
        st.textContent = `
#bop-bar{position:fixed;left:50%;bottom:96px;transform:translateX(-50%);width:min(620px,92vw);z-index:100001;border-radius:20px;background:linear-gradient(180deg,rgba(40,44,62,.74),rgba(20,22,34,.86));color:#eef1ff;border:1px solid rgba(255,255,255,.14);box-shadow:0 24px 70px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.14);backdrop-filter:blur(30px) saturate(1.7);-webkit-backdrop-filter:blur(30px) saturate(1.7);padding:12px;font-size:13px;animation:bopin .22s cubic-bezier(.2,.9,.3,1.1)}
@keyframes bopin{from{opacity:0;transform:translateX(-50%) translateY(14px) scale(.97)}to{opacity:1;transform:translateX(-50%)}}
#bop-bar .bop-row{display:flex;gap:10px;align-items:center}
.bop-ic{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;flex:0 0 auto;background:linear-gradient(135deg,var(--accent-color,#00D4FF),#7a5cff);color:#04121a;box-shadow:0 6px 18px rgba(0,212,255,.28)}
.bop-ic svg{width:20px;height:20px}
#bop-in{flex:1;min-width:0;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);border-radius:12px;outline:0;color:inherit;padding:10px 14px;font-size:14px;transition:border-color .15s,box-shadow .15s}
#bop-in::placeholder{color:rgba(255,255,255,.4)}
#bop-in:focus{border-color:var(--accent-color,#00D4FF);box-shadow:0 0 0 3px rgba(0,212,255,.18)}
#bop-bar #bop-go{background:linear-gradient(135deg,var(--accent-color,#00D4FF),#7a5cff);color:#04121a;border:0;border-radius:12px;padding:10px 18px;font-weight:700;cursor:pointer;transition:transform .12s,filter .12s}
#bop-bar #bop-go:hover{filter:brightness(1.1);transform:translateY(-1px)}
#bop-bar #bop-x{background:transparent;color:rgba(255,255,255,.55);border:0;width:34px;height:34px;padding:0;border-radius:10px;display:grid;place-items:center;cursor:pointer}
#bop-bar #bop-x:hover{background:rgba(255,255,255,.1);color:#fff}
#bop-x svg{width:16px;height:16px}
#bop-log{margin-top:10px;padding:8px 12px;max-height:160px;overflow:auto;font:12px/1.55 ui-monospace,Consolas,monospace;background:rgba(0,0,0,.26);border-radius:12px}
#bop-log:empty{display:none}
#bop-log div{display:flex;gap:8px;padding:2px 0;opacity:.92}
#bop-log div::before{content:'•';flex:0 0 12px;color:var(--accent-color,#00D4FF)}
#bop-log div.ok{color:#8be9b5}#bop-log div.ok::before{content:'✓'}
#bop-log div.err{color:#ff9a9a}#bop-log div.err::before{content:'✕';color:#ff9a9a}
#bop-cur{position:fixed;z-index:100002;width:22px;height:22px;pointer-events:none;left:0;top:0;transition:transform .55s cubic-bezier(.2,.8,.2,1);filter:drop-shadow(0 2px 6px rgba(0,0,0,.6)) drop-shadow(0 0 8px var(--accent-color,#00D4FF))}
#bop-cur::after{content:'';position:absolute;left:-10px;top:-10px;width:22px;height:22px;border-radius:50%;border:2px solid var(--accent-color,#00D4FF);opacity:0}
#bop-cur.click::after{animation:bopr .5s ease-out}
@keyframes bopr{from{opacity:1;transform:scale(.3)}to{opacity:0;transform:scale(2.2)}}`;
        document.head.appendChild(st);
        const bar = document.createElement('div'); bar.id = 'bop-bar';
        bar.innerHTML = `<div class="bop-row"><div class="bop-ic">${BOT}</div><input id="bop-in" autocomplete="off" placeholder="${esc(T('Operator: ne yapmamı istersin?', 'Operator: what should I do?'))}"><button id="bop-go">${esc(T('Başlat', 'Go'))}</button><button id="bop-x" title="Esc" aria-label="Close">${XI}</button></div><div id="bop-log"></div>`;
        document.body.appendChild(bar);
        const cur = document.createElement('div'); cur.id = 'bop-cur'; cur.style.display = 'none';
        cur.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 2l16 9-7 2-3 7z" fill="#fff" stroke="#000" stroke-width="1.5" stroke-linejoin="round"/></svg>';
        document.body.appendChild(cur); S.cursor = cur; S.ui = bar;
        const input = bar.querySelector('#bop-in');
        const go = () => { const v = input.value.trim(); if (v) run(v); };
        bar.querySelector('#bop-go').onclick = go;
        bar.querySelector('#bop-x').onclick = () => { S.busy ? (S.abort = true) : hide(); };
        input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(); } else if (e.key === 'Escape') { e.stopPropagation(); S.busy ? (S.abort = true) : hide(); } });
        input.focus();
    }
    function hide() { if (S.ui) { S.ui.remove(); S.ui = null; } const s = document.getElementById('bop-css'); if (s) s.remove(); if (S.cursor) { S.cursor.remove(); S.cursor = null; } }
    function log(msg, cls) { const l = S.ui && S.ui.querySelector('#bop-log'); if (!l) return; const d = document.createElement('div'); if (cls) d.className = cls; d.textContent = msg; l.appendChild(d); l.scrollTop = l.scrollHeight; }

    async function moveTo(el) {
        if (!S.cursor || !el) return;
        const r = el.getBoundingClientRect(), x = Math.max(4, Math.min(innerWidth - 24, r.left + r.width / 2)), y = Math.max(4, Math.min(innerHeight - 24, r.top + r.height / 2));
        S.cursor.style.display = 'block'; S.cursor.style.transform = `translate(${x}px,${y}px)`; await sleep(620);
    }
    async function clickFx() { if (!S.cursor) return; S.cursor.classList.remove('click'); void S.cursor.offsetWidth; S.cursor.classList.add('click'); await sleep(120); }

    function activeWindow() {
        const wins = [...document.querySelectorAll('#window-container .window')].filter(w => w.offsetParent !== null && !/minimi/i.test(w.className));
        return wins.find(w => w.classList.contains('active')) || wins[wins.length - 1] || null;
    }
    function findByText(root, text) {
        const want = fold(text).trim(); if (!want) return null;
        const cand = [...root.querySelectorAll('button,[role=button],a,.item,.menu-item,li,summary,[onclick],.btn,.tab')].filter(e => e.offsetParent !== null);
        let best = null, bs = 0;
        for (const e of cand) {
            const t = fold(e.innerText || e.textContent || e.title || e.getAttribute('aria-label') || '').trim(); if (!t || t.length > 80) continue;
            const sc = t === want ? 3 : t.startsWith(want) ? 2 : t.includes(want) ? 1 : 0;
            if (sc > bs || (sc === bs && sc > 0 && best && t.length < fold(best.innerText || '').length)) { best = e; bs = sc; }
        }
        return best;
    }
    function typeInto(el, text) {
        const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value');
        el.focus(); setter && setter.set ? setter.set.call(el, text) : (el.value = text);
        el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
    }
    function findVfsFile(part) {
        const w = fold(part); let hit = null;
        const walk = (n, path) => { if (hit || !n || n.type !== 'folder' || !n.children) return; for (const k of Object.keys(n.children)) { const c = n.children[k]; if (!c) continue; if (c.type === 'folder') walk(c, path.concat(k)); else if (fold(k).includes(w)) { hit = { name: k, dirPath: path.slice() }; return; } } };
        try { walk(VirtualFS.root, []); } catch (e) { }
        return hit;
    }

    async function exec(step) {
        switch (step.a) {
            case 'open_app': { const id = String(step.app || ''); if (!BerkeDW.apps.some(a => a.id === id)) throw new Error('uygulama yok: ' + id); openApp(id); return T('Açıldı: ', 'Opened: ') + id; }
            case 'close_app': { const w = document.querySelector('#window-container .window[data-app="' + String(step.app).replace(/"/g, '') + '"]'); if (!w) return T('Zaten kapalı', 'Already closed'); closeWindow(w); return T('Kapatıldı: ', 'Closed: ') + step.app; }
            case 'theme': { if (typeof Themes === 'undefined' || !Themes[step.name]) throw new Error('tema yok: ' + step.name); applyTheme(step.name); return T('Tema: ', 'Theme: ') + step.name; }
            case 'desktop': { const d = (VirtualDesktops.desktops || [])[Math.max(1, +step.n || 1) - 1]; if (!d) throw new Error('masaüstü yok'); VirtualDesktops.switchTo(d.id); return T('Masaüstü ', 'Desktop ') + step.n; }
            case 'click_text': {
                if (DANGER.test(String(step.text || ''))) throw new Error(T('Güvenlik: riskli düğme engellendi', 'Safety: risky button blocked'));
                const win = activeWindow(); const el = findByText(win || document.body, step.text);
                if (!el) throw new Error(T('Bulunamadı: ', 'Not found: ') + step.text);
                if (DANGER.test(fold(el.innerText || ''))) throw new Error(T('Güvenlik: riskli düğme engellendi', 'Safety: risky button blocked'));
                await moveTo(el); await clickFx(); el.click(); return T('Tıklandı: ', 'Clicked: ') + step.text;
            }
            case 'type': {
                const win = activeWindow(); if (!win) throw new Error(T('Aktif pencere yok', 'No active window'));
                const el = (document.activeElement && win.contains(document.activeElement) && /input|textarea/i.test(document.activeElement.tagName)) ? document.activeElement :
                    win.querySelector('textarea,input[type=text],input:not([type]),input[type=search],[contenteditable=true]');
                if (!el) throw new Error(T('Yazı alanı yok', 'No text field'));
                await moveTo(el); await clickFx();
                if (el.isContentEditable) { el.focus(); document.execCommand('insertText', false, String(step.text || '')); } else typeInto(el, String(step.text || ''));
                return T('Yazıldı', 'Typed');
            }
            case 'press': { const k = String(step.key || 'Enter'); if (!/^(Enter|Tab|Escape|ArrowDown|ArrowUp|ArrowLeft|ArrowRight)$/.test(k)) throw new Error('tuş yok'); const t = document.activeElement || document.body; ['keydown', 'keyup'].forEach(ty => t.dispatchEvent(new KeyboardEvent(ty, { key: k, code: k, bubbles: true }))); return T('Tuş: ', 'Key: ') + k; }
            case 'wait': await sleep(Math.max(100, Math.min(2000, +step.ms || 400))); return null;
            case 'open_file': { const f = findVfsFile(step.name); if (!f) throw new Error(T('Dosya yok: ', 'No file: ') + step.name); VirtualFS.viewingTrash = false; VirtualFS.currentPath = f.dirPath; explorerOpenFile(f.name); return T('Dosya açıldı: ', 'File opened: ') + f.name; }
            case 'recall': if (window.Recall) { Recall.open(String(step.q || '')); return 'Recall: ' + step.q; } throw new Error('Recall yok');
            case 'notify': if (typeof showNotification === 'function') showNotification('🤖 Operator', String(step.text || ''), '🤖', true); return null;
            default: throw new Error('bilinmeyen eylem: ' + step.a);
        }
    }

    async function run(goal) {
        if (S.busy) return; S.busy = true; S.abort = false;
        if (typeof BerkeAI === 'undefined' || !BerkeAI.ask) { log('BerkeAI yok', 'err'); S.busy = false; return; }
        log(T('Plan hazırlanıyor…', 'Planning…'), 'info');
        let plan = null;
        try {
            const r = await BerkeAI.ask(goal, {}, null, null, { noTools: true, systemOverride: systemPrompt(), maxTokens: 700, temperature: 0.1 });
            if (!r || !r.success) { log(((r && (r.message || r.error)) || 'AI'), 'err'); S.busy = false; return; }
            plan = parsePlan(r.reply);
        } catch (e) { log((e.message || e), 'err'); S.busy = false; return; }
        if (!plan || !plan.length) { log(T('Plan çıkarılamadı. Hedefi daha net yaz.', 'Could not plan. Be more specific.'), 'err'); S.busy = false; return; }
        log(plan.length + T(' adım (Esc = iptal)', ' steps (Esc = cancel)'), 'info');
        await sleep(700);
        let k = 0;
        for (let i = 0; i < plan.length; i++) {
            if (S.abort) { log(T('İptal edildi', 'Cancelled'), 'err'); break; }
            try { const m = await exec(plan[i]); if (m) log((++k) + '. ' + m, 'ok'); await sleep(250); }
            catch (e) { log((k + 1) + '. ' + (e.message || e), 'err'); break; }
        }
        if (S.cursor) S.cursor.style.display = 'none';
        S.busy = false; S.abort = false;
        const inp = S.ui && S.ui.querySelector('#bop-in'); if (inp) { inp.value = ''; }
    }

    window.Operator = { open: ensureUi, close: hide, run, parsePlan, _exec: exec };

    document.addEventListener('keydown', e => {
        if (e.ctrlKey && e.altKey && !e.shiftKey && !e.metaKey && (e.key === 'o' || e.key === 'O')) { e.preventDefault(); S.ui ? hide() : ensureUi(); }
        else if (e.key === 'Escape' && S.busy) { S.abort = true; }
    }, true);

    let pt = 0;
    (function hook() {
        if (typeof CommandPalette === 'undefined') { if (pt++ < 40) setTimeout(hook, 500); return; }
        if (CommandPalette._op) return; CommandPalette._op = true;
        const oc = CommandPalette.commands.bind(CommandPalette);
        CommandPalette.commands = function () {
            const c = oc();
            c.push({ id: 'cmd:operator', group: 'commands', icon: '🤖', title: 'Berke Operator', keys: 'operator ajan agent otomatik yap kullan imleç computer use', run: () => ensureUi(), kb: 'Ctrl+Alt+O', sub: T('AI masaüstünü senin yerine kullanır', 'AI drives the desktop for you') });
            return c;
        };
    })();
})();
