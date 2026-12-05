(function () {
    'use strict';
    if (!window.LocalImage) return;
    const LI = window.LocalImage;

    const T = (k, f, v) => (typeof t === 'function' ? t(k, f, v) : (v ? String(f).replace(/\{(\w+)\}/g, (m, n) => (n in v ? v[n] : m)) : f));
    const esc = (s) => (typeof Security !== 'undefined' && Security.escapeHtml) ? Security.escapeHtml(String(s == null ? '' : s))
        : String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const tx = (s) => (typeof s === 'string' && /^limg\.[a-z0-9_]+$/.test(s)) ? T(s, s) : s;

    const ICON = {
        img: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/></svg>',
        x: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>'
    };

    function openStudio(opts) {
        opts = opts || {};
        return new Promise((resolve) => {
            const old = document.getElementById('limg-modal'); if (old) old.remove();
            const ov = document.createElement('div');
            ov.id = 'limg-modal'; ov.className = 'limg-ov';
            ov.innerHTML = `<div class="limg-card" role="dialog" aria-label="${esc(T('limg.title', 'Görsel Üretim'))}">
                <div class="limg-head"><span class="limg-logo">${ICON.img}</span>
                    <div class="limg-htx"><b>${esc(T('limg.title', 'Görsel Üretim'))}</b><small id="limg-eng"></small></div>
                    <button class="limg-x" id="limg-close" title="${esc(T('limg.close', 'Kapat'))}">${ICON.x}</button></div>
                <textarea id="limg-prompt" rows="2" placeholder="${esc(T('limg.prompt_ph', 'Ne çizilsin? (ör. gün batımında deniz kenarında kırmızı bir araba)'))}"></textarea>
                <div class="limg-stage" id="limg-stage"><div class="limg-empty">${esc(T('limg.empty', 'Görsel burada görünecek'))}</div></div>
                <div class="limg-prog" id="limg-prog" style="display:none"><div class="limg-bar"><i id="limg-bar-i"></i></div><span id="limg-st"></span></div>
                <div class="limg-meta" id="limg-meta"></div>
                <div class="limg-btns">
                    <button class="limg-btn primary" id="limg-go">${esc(T('limg.generate', 'Üret'))}</button>
                    <button class="limg-btn" id="limg-save" disabled>${esc(T('limg.save', 'Resimler’e kaydet'))}</button>
                    <button class="limg-btn" id="limg-dl" disabled>${esc(T('limg.download', 'İndir'))}</button>
                    <button class="limg-btn danger" id="limg-cancel" style="display:none">${esc(T('limg.cancel', 'İptal'))}</button>
                </div></div>`;
            document.body.appendChild(ov);
            const $ = (id) => ov.querySelector('#' + id);
            let result = null, savedName = null, finished = false, running = false;

            const finish = (r) => { if (finished) return; finished = true; resolve(r); };
            const close = () => {
                if (running) LI.cancel();
                ov.remove(); document.removeEventListener('keydown', onKey, true);
                finish(result ? { ok: true, name: savedName, dataUrl: result.dataUrl, message: savedName ? T('limg.saved_msg', '“{name}” Resimler klasörüne kaydedildi.', { name: savedName }) : T('limg.done_unsaved', 'Görsel üretildi (henüz kaydedilmedi).') }
                    : { ok: false, message: T('limg.closed', 'Pencere kapatıldı, görsel üretilmedi.') });
            };
            const onKey = (e) => { if (e.key === 'Escape' && document.getElementById('limg-modal')) { e.stopPropagation(); close(); } };
            document.addEventListener('keydown', onKey, true);
            ov.addEventListener('mousedown', (e) => { if (e.target === ov && !running) close(); });
            $('limg-close').onclick = close;
            $('limg-cancel').onclick = () => LI.cancel();

            const setRunning = (b) => {
                running = b;
                $('limg-prog').style.display = b ? 'flex' : 'none';
                $('limg-cancel').style.display = b ? '' : 'none';
                $('limg-go').disabled = b; $('limg-prompt').disabled = b;
            };
            const doSave = () => {
                if (!result) return null;
                if (savedName) return savedName;
                const r = LI.saveToPictures(result.dataUrl, ($('limg-prompt').value || '').split(/\s+/).slice(0, 4).join(' '));
                if (r) { savedName = r.name; $('limg-meta').textContent = T('limg.saved_msg', '“{name}” Resimler klasörüne kaydedildi.', { name: r.name }); $('limg-save').disabled = true; }
                else $('limg-meta').textContent = T('limg.save_fail', 'Resimler klasörü bulunamadı.');
                return savedName;
            };
            $('limg-save').onclick = doSave;
            $('limg-dl').onclick = () => {
                if (!result) return;
                const a = document.createElement('a'); a.href = result.dataUrl; a.download = 'berkeos-ai.png'; document.body.appendChild(a); a.click(); a.remove();
            };

            async function go() {
                const prompt = $('limg-prompt').value.trim();
                if (!prompt) { $('limg-meta').textContent = T('limg.err_prompt', 'Ne çizeceğimi yazmalısın.'); return; }
                setRunning(true); result = null; savedName = null;
                $('limg-save').disabled = true; $('limg-dl').disabled = true; $('limg-meta').textContent = '';
                $('limg-bar-i').style.width = '4%'; $('limg-st').textContent = T('limg.generating', 'Üretiliyor…');
                try {
                    const r = await LI.generate({
                        prompt, negative: opts.negative, width: opts.width, height: opts.height, steps: opts.steps,
                        seed: opts.seed == null ? null : opts.seed,
                        onProgress: (f) => { const el = document.getElementById('limg-bar-i'); if (el) el.style.width = Math.max(4, Math.round(f * 100)) + '%'; }
                    });
                    result = r;
                    const stage = $('limg-stage'); stage.innerHTML = '';
                    const im = new Image(); im.alt = prompt; im.src = r.dataUrl; stage.appendChild(im);
                    $('limg-save').disabled = false; $('limg-dl').disabled = false;
                    $('limg-meta').textContent = T('limg.done_meta', 'Hazır · {engine}{seed}', { engine: r.engine, seed: r.seed != null ? ' · seed ' + r.seed : '' });
                    if (opts.autosave) doSave();
                    setRunning(false);
                    if (opts.autostart && opts.autosave) setTimeout(() => finish({ ok: true, name: savedName, dataUrl: result.dataUrl,
                        message: savedName ? T('limg.saved_msg', '“{name}” Resimler klasörüne kaydedildi.', { name: savedName }) : T('limg.done_unsaved', 'Görsel üretildi (henüz kaydedilmedi).') }), 0);
                } catch (e) {
                    setRunning(false);
                    const msg = (e && e.cancelled) ? T('limg.cancelled', 'İptal edildi.') : String((e && e.message) || e);
                    $('limg-meta').textContent = msg;
                    if (opts.autostart) finish({ ok: false, message: '❌ ' + msg });
                }
            }
            $('limg-go').onclick = go;
            $('limg-prompt').addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); go(); } });
            $('limg-prompt').value = opts.prompt || '';

            LI.ensureLoaded().then(() => {
                const eng = LI.getEngine(LI.getCfg().engine);
                const el = $('limg-eng'); if (el) el.textContent = eng ? eng.label + (LI.getCfg().model ? ' · ' + LI.getCfg().model : '') : '';
                if (opts.autostart && opts.prompt) go(); else $('limg-prompt').focus();
            });
        });
    }

    let _renderedEarly = false;
    function renderSettings() {
        try { return renderSettingsInner(); } catch (e) { console.error('Görsel üretim ayarları (render):', e); return ''; }
    }
    function renderSettingsInner() {
        _renderedEarly = !LI.getCfg();
        const cfg = LI.getCfg() || { engine: 'a1111', model: '', width: 512, height: 512, steps: 20, cfg: 7, negative: '', fields: {} };
        const engs = LI.listEngines();
        const eng = LI.getEngine(cfg.engine) || engs[0];
        const opt = (v, l, cur) => `<option value="${esc(v)}"${String(cur) === String(v) ? ' selected' : ''}>${esc(l)}</option>`;
        const fields = eng ? (eng.fields || []).map(f => {
            const val = (f.type === 'password') ? '' : (LI.fieldsFor(eng.id)[f.key] || '');
            const ph = f.type === 'password' && LI.fieldsFor(eng.id)[f.key] ? T('limg.key_saved', 'Kayıtlı — değiştirmek için yaz') : tx(f.placeholder || '');
            return `<label class="limg-lbl" data-sl>${esc(tx(f.label))}</label>
                <input class="limg-in" type="${f.type === 'password' ? 'password' : (f.type === 'number' ? 'number' : 'text')}" data-field="${esc(f.key)}" value="${esc(val)}" placeholder="${esc(ph)}" autocomplete="off" spellcheck="false">
                ${f.help ? `<div class="limg-note">${esc(tx(f.help))}</div>` : ''}`;
        }).join('') : '';
        return `
        <div class="settings-section" id="limg-section">
            <h4 data-keys="görsel üretim image generation stable diffusion byom comfyui automatic1111 forge resim çiz">${ICON.img} ${esc(T('limg.title', 'Görsel Üretim'))} <span class="limg-tag">BYOM</span></h4>
            <div class="limg-set-desc">${esc(T('limg.desc', 'Kendi görsel üretim sunucunu bağla (Stable Diffusion, ComfyUI…). BerkeOS’a model gömülmez; BerkeAI “resim çiz” dediğinde senin sunucun çizer.'))}</div>
            <div class="limg-note">${esc(T('limg.gguf_note', 'GGUF dosyası burada seçilmez: görsel GGUF modelini KoboldCpp (ya da ComfyUI-GGUF / stable-diffusion.cpp sunucusu) ile aç, sonra Motor: Automatic1111 seçip adresine http://localhost:5001 yaz. Metin (sohbet) GGUF’u ise BerkeAI penceresi → Ayarlar → Model sekmesinden yüklenir.'))}</div>
            <label class="limg-lbl" data-sl>${esc(T('limg.engine', 'Motor'))}</label>
            <select id="limg-engine" class="limg-in">${engs.map(e => opt(e.id, e.label, cfg.engine)).join('')}</select>
            ${eng && eng.desc ? `<div class="limg-note">${esc(tx(eng.desc))}</div>` : ''}
            ${fields}
            <div class="limg-row">
                <button class="btn-secondary" id="limg-test">${esc(T('limg.test', 'Bağlantıyı test et'))}</button>
                <button class="btn-secondary" id="limg-models">${esc(T('limg.fetch_models', 'Modelleri getir'))}</button>
            </div>
            <div class="limg-note" id="limg-msg"></div>
            <label class="limg-lbl" data-sl>${esc(T('limg.model', 'Model'))}</label>
            <input class="limg-in" id="limg-model" list="limg-model-list" value="${esc(cfg.model || '')}" placeholder="${esc(T('limg.model_ph', 'boş = sunucunun varsayılanı'))}" spellcheck="false">
            <datalist id="limg-model-list"></datalist>
            <div class="limg-grid">
                <div><label class="limg-lbl">${esc(T('limg.width', 'Genişlik'))}</label><input class="limg-in" type="number" id="limg-w" min="128" max="2048" step="64" value="${cfg.width}"></div>
                <div><label class="limg-lbl">${esc(T('limg.height', 'Yükseklik'))}</label><input class="limg-in" type="number" id="limg-h" min="128" max="2048" step="64" value="${cfg.height}"></div>
                <div><label class="limg-lbl">${esc(T('limg.steps', 'Adım'))}</label><input class="limg-in" type="number" id="limg-steps" min="1" max="150" value="${cfg.steps}"></div>
                <div><label class="limg-lbl">CFG</label><input class="limg-in" type="number" id="limg-cfg" min="1" max="30" step="0.5" value="${cfg.cfg}"></div>
            </div>
            <label class="limg-lbl" data-sl>${esc(T('limg.negative', 'Olumsuz istem (negative prompt)'))}</label>
            <input class="limg-in" id="limg-neg" value="${esc(cfg.negative || '')}" spellcheck="false">
            <div class="limg-note">${esc(T('limg.csp_note', 'Not: Tarayıcı güvenliği (CSP) gereği yalnızca http://localhost ve http://127.0.0.1 adreslerine bağlanılır. Sunucuda CORS izni gerekir: Automatic1111/Forge için --cors-allow-origins=*, ComfyUI için --enable-cors-header.'))}</div>
            <div class="limg-row"><button class="btn-primary" id="limg-try">${esc(T('limg.try', 'Deneme resmi çiz'))}</button></div>
        </div>`;
    }

    async function wireSettings() {
        await LI.ensureLoaded();
        const root = document.getElementById('limg-section');
        if (!root) return;
        const $ = (id) => root.querySelector('#' + id);
        const msg = (txt, bad) => { const m = $('limg-msg'); if (m) { m.textContent = txt || ''; m.className = 'limg-note' + (bad ? ' bad' : ''); } };
        const cfg = LI.getCfg();
        const rerender = () => {
            const host = root.parentElement; if (!host) return;
            const tmp = document.createElement('div'); tmp.innerHTML = renderSettings();
            host.replaceChild(tmp.firstElementChild, root);
            wireSettings();
        };
        if (_renderedEarly) { _renderedEarly = false; rerender(); return; }
        $('limg-engine').onchange = (e) => { LI.setCfg({ engine: e.target.value, model: '' }); rerender(); };
        root.querySelectorAll('[data-field]').forEach(inp => {
            inp.onchange = () => LI.setField(cfg.engine, inp.dataset.field, inp.value.trim());
        });
        $('limg-model').onchange = (e) => LI.setCfg({ model: e.target.value.trim() });
        $('limg-w').onchange = (e) => LI.setCfg({ width: Math.max(128, Math.min(2048, parseInt(e.target.value, 10) || 512)) });
        $('limg-h').onchange = (e) => LI.setCfg({ height: Math.max(128, Math.min(2048, parseInt(e.target.value, 10) || 512)) });
        $('limg-steps').onchange = (e) => LI.setCfg({ steps: Math.max(1, Math.min(150, parseInt(e.target.value, 10) || 20)) });
        $('limg-cfg').onchange = (e) => LI.setCfg({ cfg: Math.max(1, Math.min(30, parseFloat(e.target.value) || 7)) });
        $('limg-neg').onchange = (e) => LI.setCfg({ negative: e.target.value });
        const flush = () => root.querySelectorAll('[data-field]').forEach(inp => LI.setField(cfg.engine, inp.dataset.field, inp.value.trim()));
        $('limg-test').onclick = async () => {
            flush(); msg(T('limg.testing', 'Test ediliyor…'));
            try { msg('✓ ' + await LI.test()); } catch (e) { msg(String((e && e.message) || e), true); }
        };
        $('limg-models').onclick = async () => {
            flush(); msg(T('limg.testing', 'Test ediliyor…'));
            try {
                const list = await LI.listModels();
                const dl = $('limg-model-list'); dl.innerHTML = list.map(m => `<option value="${esc(m.id)}">${esc(m.label)}</option>`).join('');
                msg(list.length ? T('limg.test_models', '{n} model bulundu.', { n: list.length }) + ' ' + T('limg.pick_model', 'Model alanına tıklayıp seç.') : T('limg.no_models', 'Model listesi boş döndü.'), !list.length);
            } catch (e) { msg(String((e && e.message) || e), true); }
        };
        $('limg-try').onclick = () => { flush(); openStudio({ prompt: T('limg.sample_prompt', 'gün batımında deniz kenarında kırmızı bir araba, sinematik ışık') }); };
    }

    LI.UI = { renderSettings, wireSettings, openStudio };
    setTimeout(() => { try { LI.ensureLoaded(); } catch (e) {} }, 1200);
})();
