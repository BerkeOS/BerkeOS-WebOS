(function () {
    'use strict';

    const T = (k, f, v) => (typeof t === 'function' ? t(k, f, v) : (v ? String(f).replace(/\{(\w+)\}/g, (m, n) => (n in v ? v[n] : m)) : f));
    const esc = (s) => (typeof Security !== 'undefined' && Security.escapeHtml) ? Security.escapeHtml(String(s == null ? '' : s))
        : String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    const LIB_URL    = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
    const WORKER_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js';
    const CORE_URL   = 'https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.1';
    const LANG_PATHS = [
        'https://raw.githubusercontent.com/naptha/tessdata/gh-pages/4.0.0_best_int',
        'https://cdn.jsdelivr.net/gh/naptha/tessdata@gh-pages/4.0.0_best_int'
    ];
    const LANGS = [
        ['tur+eng', 'Türkçe + English'],
        ['eng', 'English'],
        ['deu+eng', 'Deutsch + English'],
        ['fra+eng', 'Français + English']
    ];
    const IDLE_MS = 4 * 60 * 1000;
    const MAX_SIDE = 4200;

    const S = { lib: null, worker: null, workerLang: '', workerPath: -1, idle: null, job: 0, progress: null };

    function defaultLang() {
        const saved = (function () { try { return localStorage.getItem('berkeos_ocr_lang'); } catch (e) { return null; } })();
        if (saved && LANGS.some(l => l[0] === saved)) return saved;
        const ui = (typeof getCurrentLang === 'function' && getCurrentLang()) || 'tr';
        return ({ tr: 'tur+eng', en: 'eng', de: 'deu+eng', fr: 'fra+eng' })[ui] || 'eng';
    }
    function saveLang(l) { try { localStorage.setItem('berkeos_ocr_lang', l); } catch (e) {} }

    function loadLib() {
        if (window.Tesseract) return Promise.resolve(window.Tesseract);
        if (S.lib) return S.lib;
        S.lib = new Promise((resolve, reject) => {
            const s = document.createElement('script');
            s.src = LIB_URL; s.async = true;
            s.onload = () => window.Tesseract ? resolve(window.Tesseract) : reject(new Error('Tesseract yüklenemedi'));
            s.onerror = () => { S.lib = null; reject(Object.assign(new Error('network'), { net: true })); };
            document.head.appendChild(s);
        });
        return S.lib;
    }
    function blocked() { try { return typeof Firewall !== 'undefined' && Firewall.isBlocked('ocr'); } catch (e) { return false; } }

    async function getWorker(lang) {
        clearTimeout(S.idle);
        if (S.worker && S.workerLang === lang) return S.worker;
        await dropWorker();
        const Tess = await loadLib();
        let lastErr = null;
        for (let i = 0; i < LANG_PATHS.length; i++) {
            try {
                const w = await Tess.createWorker(lang, 1, {
                    workerPath: WORKER_URL, corePath: CORE_URL, langPath: LANG_PATHS[i],
                    logger: (m) => { if (S.progress) S.progress(m); }
                });
                S.worker = w; S.workerLang = lang; S.workerPath = i;
                return w;
            } catch (e) { lastErr = e; }
        }
        throw Object.assign(new Error((lastErr && lastErr.message) || 'worker'), { net: true });
    }
    async function dropWorker() {
        clearTimeout(S.idle);
        const w = S.worker; S.worker = null; S.workerLang = '';
        if (w) { try { await w.terminate(); } catch (e) {} }
    }
    function armIdle() { clearTimeout(S.idle); S.idle = setTimeout(dropWorker, IDLE_MS); }

    function toImage(src) {
        return new Promise((resolve, reject) => {
            if (src && src.getContext) return resolve(src);
            if (src instanceof HTMLImageElement && src.complete) return resolve(src);
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error('decode'));
            img.src = String(src);
        });
    }
    async function preprocess(src) {
        const img = await toImage(src);
        let w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
        if (!w || !h) throw new Error('empty');
        let k = 1;
        if (Math.max(w, h) < 1400) k = Math.min(2, 1400 / Math.max(w, h) + 1);
        if (Math.max(w, h) * k > MAX_SIDE) k = MAX_SIDE / Math.max(w, h);
        const cw = Math.max(1, Math.round(w * k)), ch = Math.max(1, Math.round(h * k));
        const c = document.createElement('canvas');
        c.width = cw; c.height = ch;
        const ctx = c.getContext('2d', { willReadFrequently: true });
        ctx.imageSmoothingQuality = 'high';
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cw, ch);
        ctx.drawImage(img, 0, 0, cw, ch);
        try {
            const step = Math.max(1, Math.floor(Math.sqrt((cw * ch) / 20000)));
            const d = ctx.getImageData(0, 0, cw, ch).data;
            let sum = 0, n = 0;
            for (let y = 0; y < ch; y += step) for (let x = 0; x < cw; x += step) {
                const i = (y * cw + x) * 4;
                sum += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; n++;
            }
            if (n && sum / n < 110) {
                const all = ctx.getImageData(0, 0, cw, ch), p = all.data;
                for (let i = 0; i < p.length; i += 4) { p[i] = 255 - p[i]; p[i + 1] = 255 - p[i + 1]; p[i + 2] = 255 - p[i + 2]; }
                ctx.putImageData(all, 0, 0);
            }
        } catch (e) {  }
        return c;
    }

    async function recognize(source, opts) {
        opts = opts || {};
        const lang = opts.lang || defaultLang();
        if (blocked()) throw Object.assign(new Error('blocked'), { blocked: true });
        const job = ++S.job;
        const cb = opts.onProgress || (() => {});
        S.progress = (m) => {
            if (job !== S.job) return;
            const st = String(m.status || '');
            const frac = typeof m.progress === 'number' ? m.progress : 0;
            if (/recogniz/i.test(st)) cb({ stage: 'read', frac });
            else if (/language|traineddata/i.test(st)) cb({ stage: 'lang', frac });
            else cb({ stage: 'engine', frac });
        };
        try {
            cb({ stage: 'engine', frac: 0 });
            const canvas = await preprocess(source);
            const worker = await getWorker(lang);
            if (job !== S.job) throw Object.assign(new Error('cancelled'), { cancelled: true });
            cb({ stage: 'read', frac: 0 });
            const res = await worker.recognize(canvas);
            if (job !== S.job) throw Object.assign(new Error('cancelled'), { cancelled: true });
            const text = String((res && res.data && res.data.text) || '').replace(/\r/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
            return { text, confidence: Math.round((res && res.data && res.data.confidence) || 0), lang };
        } finally {
            if (job === S.job) { S.progress = null; armIdle(); }
        }
    }
    function cancel() { S.job++; S.progress = null; dropWorker(); }

    const I = {
        scan: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 8h10M7 12h10M7 16h6"/></svg>',
        x: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>'
    };
    function stageText(stage) {
        return ({
            engine: T('ocr.st_engine', 'OCR motoru hazırlanıyor…'),
            lang: T('ocr.st_lang', 'Dil verisi hazırlanıyor…'),
            read: T('ocr.st_read', 'Yazı okunuyor…')
        })[stage] || '';
    }
    function copyText(txt) {
        if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(txt);
        return new Promise((res, rej) => {
            try {
                const ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
                document.body.appendChild(ta); ta.select();
                const ok = document.execCommand('copy'); ta.remove(); ok ? res() : rej(new Error('copy'));
            } catch (e) { rej(e); }
        });
    }
    function notify(msg, warn) {
        try { showNotification(T('ocr.title', 'Yazıyı Oku (OCR)'), msg, warn ? '⚠️' : '✦', true); } catch (e) {}
    }
    function saveTxt(text, baseName) {
        const clean = String(baseName || 'OCR').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[\\/:*?"<>|]/g, '_').slice(0, 60) || 'OCR';
        const stamp = new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-');
        const name = clean + ' - OCR ' + stamp + '.txt';
        const saved = VirtualFS.currentPath.slice();
        let user = 'Berke';
        try { user = (SystemUsers.getActiveUsername() || 'Berke'); } catch (e) {}
        const tries = [['Kullanıcılar', VirtualFS.homeName(), 'Belgelerim'], ['Kullanıcılar', user, 'Belgelerim'], ['Kullanıcılar', 'Berke', 'Belgelerim']];
        let ok = false;
        for (const p of tries) {
            try {
                let n = VirtualFS.root; for (const seg of p) n = n && n.children && n.children[seg];
                if (!n || n.type !== 'folder') continue;
                VirtualFS.currentPath = p;
                ok = VirtualFS.createFile(name, text);
                if (ok) break;
            } catch (e) {}
        }
        VirtualFS.currentPath = saved;
        return ok ? name : null;
    }

    function close() {
        cancel();
        const o = document.getElementById('ocr-modal'); if (o) o.remove();
        document.removeEventListener('keydown', onKey, true);
    }
    function onKey(e) { if (e.key === 'Escape' && document.getElementById('ocr-modal')) { e.stopPropagation(); close(); } }

    function show(source, opts) {
        opts = opts || {};
        close();
        const ov = document.createElement('div');
        ov.id = 'ocr-modal'; ov.className = 'ocr-ov';
        let lang = defaultLang();
        ov.innerHTML = `<div class="ocr-card" role="dialog" aria-label="OCR">
            <div class="ocr-head"><span class="ocr-logo">${I.scan}</span>
                <div class="ocr-htx"><b>${esc(T('ocr.title', 'Yazıyı Oku (OCR)'))}</b><small>${esc(T('ocr.local_note', 'Görüntü cihazından çıkmaz'))}</small></div>
                <select id="ocr-lang" title="${esc(T('ocr.language', 'Dil'))}">${LANGS.map(l => `<option value="${l[0]}"${l[0] === lang ? ' selected' : ''}>${esc(l[1])}</option>`).join('')}</select>
                <button class="ocr-x" id="ocr-close" title="${esc(T('ocr.close', 'Kapat'))}">${I.x}</button></div>
            <div class="ocr-prog" id="ocr-prog"><div class="ocr-bar"><i id="ocr-bar-i"></i></div><span id="ocr-st"></span></div>
            <textarea id="ocr-text" spellcheck="false" placeholder="${esc(T('ocr.placeholder', 'Okunan yazı burada görünecek…'))}"></textarea>
            <div class="ocr-meta" id="ocr-meta"></div>
            <div class="ocr-btns">
                <button class="ocr-btn primary" id="ocr-copy" disabled>${esc(T('ocr.copy', 'Kopyala'))}</button>
                <button class="ocr-btn" id="ocr-save" disabled>${esc(T('ocr.save_txt', 'Metin dosyası olarak kaydet'))}</button>
                <button class="ocr-btn" id="ocr-redo">${esc(T('ocr.redo', 'Yeniden oku'))}</button>
            </div></div>`;
        document.body.appendChild(ov);
        document.addEventListener('keydown', onKey, true);
        const $ = (id) => ov.querySelector('#' + id);
        ov.addEventListener('mousedown', (e) => { if (e.target === ov) close(); });
        $('ocr-close').onclick = close;
        $('ocr-lang').onchange = (e) => { lang = e.target.value; saveLang(lang); run(); };
        $('ocr-redo').onclick = () => run();

        const setBusy = (b) => { $('ocr-prog').style.display = b ? 'flex' : 'none'; $('ocr-redo').disabled = b; $('ocr-lang').disabled = b; };
        const setText = (txt) => { $('ocr-text').value = txt; $('ocr-copy').disabled = !txt; $('ocr-save').disabled = !txt; };
        $('ocr-copy').onclick = async () => {
            const txt = $('ocr-text').value;
            try { await copyText(txt); notify(T('ocr.copied', 'Metin panoya kopyalandı.')); } catch (e) { notify(T('ocr.copy_fail', 'Kopyalanamadı; metni seçip Ctrl+C ile kopyala.'), true); }
        };
        $('ocr-save').onclick = () => {
            const n = saveTxt($('ocr-text').value, opts.name);
            notify(n ? T('ocr.saved', '“{name}” Belgelerim’e kaydedildi.', { name: n }) : T('ocr.save_fail', 'Belgelerim klasörü bulunamadı.'), !n);
        };

        async function run() {
            setBusy(true); setText(''); $('ocr-meta').textContent = '';
            $('ocr-bar-i').style.width = '3%'; $('ocr-st').textContent = stageText('engine');
            try {
                const r = await recognize(source, {
                    lang,
                    onProgress: (p) => {
                        if (!document.getElementById('ocr-modal')) return;
                        const base = { engine: 0, lang: 0.15, read: 0.45 }[p.stage] || 0;
                        const span = { engine: 0.15, lang: 0.3, read: 0.55 }[p.stage] || 0;
                        $('ocr-bar-i').style.width = Math.max(3, Math.round((base + span * (p.frac || 0)) * 100)) + '%';
                        $('ocr-st').textContent = stageText(p.stage);
                    }
                });
                if (!document.getElementById('ocr-modal')) return;
                setBusy(false);
                if (!r.text) { $('ocr-meta').textContent = T('ocr.none', 'Görüntüde okunabilir yazı bulunamadı. Dili değiştirmeyi dene.'); return; }
                setText(r.text);
                $('ocr-meta').textContent = T('ocr.done_meta', '{n} karakter · güven %{c}', { n: r.text.length, c: r.confidence });
                $('ocr-text').focus(); $('ocr-text').select();
            } catch (e) {
                if (e && e.cancelled) return;
                if (!document.getElementById('ocr-modal')) return;
                setBusy(false);
                $('ocr-meta').textContent = e && e.blocked ? T('ocr.err_blocked', 'OCR için ağ erişimi Güvenlik Duvarı’nda engelli.')
                    : (e && e.net) ? T('ocr.err_net', 'OCR motoru/dil verisi indirilemedi. İlk kullanımda internet gerekir; sonra çevrimdışı çalışır.')
                    : T('ocr.err_generic', 'Yazı okunamadı') + (e && e.message ? ': ' + String(e.message).slice(0, 120) : '');
            }
        }
        run();
    }

    window.OCRService = { show, recognize, cancel, langs: LANGS };
    window.ocrOpenImage = function (dataUrl, name) { show(dataUrl, { name }); };
})();
