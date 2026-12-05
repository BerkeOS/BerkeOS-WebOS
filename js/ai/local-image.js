(function () {
    'use strict';

    const T = (k, f, v) => (typeof t === 'function' ? t(k, f, v) : (v ? String(f).replace(/\{(\w+)\}/g, (m, n) => (n in v ? v[n] : m)) : f));
    const LSKEY = (b) => (typeof SystemUsers !== 'undefined' && SystemUsers.key) ? SystemUsers.key(b) : b;

    const CFG_DEFAULT = {
        engine: 'a1111', model: '', width: 512, height: 512, steps: 20, cfg: 7, negative: 'blurry, low quality, watermark, text',
        fields: {}
    };
    const engines = {};
    const BUILTIN = new Set(['a1111', 'openai', 'comfyui']);
    const state = { cfg: null, busy: false, ctl: null, last: null, secrets: {} };

    function baseUrl(raw, fallback) {
        let u = String(raw || fallback || '').trim().replace(/\/+$/, '');
        if (!/^https?:\/\//i.test(u)) u = 'http://' + u;
        return u;
    }
    function hostAllowed(url) {
        try {
            const u = new URL(url);
            if (u.protocol === 'http:') return u.hostname === 'localhost' || u.hostname === '127.0.0.1';
            return u.protocol === 'https:' && /(^|\.)(huggingface\.co|hf\.co|jsdelivr\.net)$/i.test(u.hostname);
        } catch (e) { return false; }
    }
    function blocked() { try { return typeof Firewall !== 'undefined' && Firewall.isBlocked('localimage'); } catch (e) { return false; } }
    function netErr(e, url) {
        if (e && e.name === 'AbortError') return Object.assign(new Error('cancelled'), { cancelled: true });
        if (e instanceof TypeError) {
            return Object.assign(new Error(T('limg.err_net', 'Sunucuya ulaşılamadı ({url}). Sunucunun açık olduğunu, adresi ve CORS ayarını (ör. --cors-allow-origins=* / --enable-cors-header) kontrol et.', { url })), { net: true });
        }
        return e;
    }
    async function jfetch(url, opt, signal, ms) {
        if (!hostAllowed(url)) {
            throw Object.assign(new Error(T('limg.err_csp', 'Bu adrese bağlanılamaz: yalnızca localhost / 127.0.0.1 (http) izinlidir.')), { csp: true });
        }
        const ctl = new AbortController();
        const onAbort = () => ctl.abort();
        if (signal) signal.addEventListener('abort', onAbort, { once: true });
        const to = ms ? setTimeout(() => ctl.abort(), ms) : null;
        try {
            const res = await fetch(url, Object.assign({}, opt, { signal: ctl.signal }));
            if (!res.ok) {
                let msg = ''; try { msg = (await res.text()).slice(0, 220); } catch (e) {}
                throw Object.assign(new Error('HTTP ' + res.status + (msg ? ': ' + msg : '')), { status: res.status });
            }
            return res;
        } catch (e) { throw netErr(e, url); }
        finally { if (to) clearTimeout(to); if (signal) signal.removeEventListener('abort', onAbort); }
    }
    const sleep = (ms, signal) => new Promise((res, rej) => {
        const t0 = setTimeout(res, ms);
        if (signal) signal.addEventListener('abort', () => { clearTimeout(t0); rej(Object.assign(new Error('cancelled'), { cancelled: true })); }, { once: true });
    });
    const toDataUrl = (b64, mime) => 'data:' + (mime || 'image/png') + ';base64,' + String(b64).replace(/^data:[^,]+,/, '');
    function blobToDataUrl(blob) {
        return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
    }
    const authHeaders = (key) => (key ? { Authorization: 'Bearer ' + key } : {});

    engines.a1111 = {
        id: 'a1111', label: 'Automatic1111 / Forge',
        desc: 'limg.a1111_desc',
        fields: [{ key: 'url', label: 'limg.f_url', type: 'text', def: 'http://127.0.0.1:7860', placeholder: 'http://127.0.0.1:7860', help: 'limg.a1111_help' }],
        async listModels(c) {
            const r = await jfetch(baseUrl(c.fields.url, 'http://127.0.0.1:7860') + '/sdapi/v1/sd-models', {}, null, 15000);
            return (await r.json()).map(m => ({ id: m.title, label: m.model_name || m.title }));
        },
        async test(c) {
            const r = await jfetch(baseUrl(c.fields.url, 'http://127.0.0.1:7860') + '/sdapi/v1/sd-models', {}, null, 15000);
            const n = (await r.json()).length;
            return T('limg.test_models', '{n} model bulundu.', { n });
        },
        async generate(p) {
            const base = baseUrl(p.fields.url, 'http://127.0.0.1:7860');
            const body = {
                prompt: p.prompt, negative_prompt: p.negative || '', width: p.width, height: p.height,
                steps: p.steps, cfg_scale: p.cfg, seed: p.seed == null ? -1 : p.seed, batch_size: 1, n_iter: 1
            };
            if (p.model) body.override_settings = { sd_model_checkpoint: p.model };
            let polling = true;
            (async () => {
                while (polling && p.onProgress) {
                    try {
                        const r = await jfetch(base + '/sdapi/v1/progress?skip_current_image=true', {}, p.signal, 5000);
                        const j = await r.json();
                        if (typeof j.progress === 'number') p.onProgress(Math.min(0.98, j.progress));
                    } catch (e) {}
                    await sleep(900, p.signal).catch(() => { polling = false; });
                }
            })();
            try {
                const r = await jfetch(base + '/sdapi/v1/txt2img', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }, p.signal, 15 * 60000);
                const j = await r.json();
                if (!j.images || !j.images[0]) throw new Error(T('limg.err_empty', 'Sunucu görsel döndürmedi.'));
                let seed = null; try { seed = JSON.parse(j.info).seed; } catch (e) {}
                return { dataUrl: toDataUrl(j.images[0]), seed };
            } finally { polling = false; }
        }
    };

    engines.openai = {
        id: 'openai', label: 'OpenAI uyumlu (/v1/images/generations)',
        desc: 'limg.openai_desc',
        fields: [
            { key: 'url', label: 'limg.f_url', type: 'text', def: 'http://127.0.0.1:1234/v1', placeholder: 'http://127.0.0.1:1234/v1', help: 'limg.openai_help' },
            { key: 'apiKey', label: 'limg.f_key', type: 'password', def: '', placeholder: 'isteğe bağlı', help: 'limg.f_key_help' }
        ],
        async listModels(c) {
            const r = await jfetch(baseUrl(c.fields.url, 'http://127.0.0.1:1234/v1') + '/models', { headers: authHeaders(c.fields.apiKey) }, null, 15000);
            const j = await r.json();
            return (j.data || []).map(m => ({ id: m.id, label: m.id }));
        },
        async test(c) {
            const r = await jfetch(baseUrl(c.fields.url, 'http://127.0.0.1:1234/v1') + '/models', { headers: authHeaders(c.fields.apiKey) }, null, 15000);
            const j = await r.json();
            return T('limg.test_models', '{n} model bulundu.', { n: (j.data || []).length });
        },
        async generate(p) {
            const base = baseUrl(p.fields.url, 'http://127.0.0.1:1234/v1');
            const body = { prompt: p.prompt, n: 1, size: p.width + 'x' + p.height, response_format: 'b64_json' };
            if (p.model) body.model = p.model;
            if (p.negative) body.negative_prompt = p.negative;
            if (p.steps) body.steps = p.steps;
            if (p.seed != null) body.seed = p.seed;
            const r = await jfetch(base + '/images/generations', {
                method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, authHeaders(p.fields.apiKey)), body: JSON.stringify(body)
            }, p.signal, 10 * 60000);
            const j = await r.json();
            const d = j.data && j.data[0];
            if (!d) throw new Error(T('limg.err_empty', 'Sunucu görsel döndürmedi.'));
            if (d.b64_json) return { dataUrl: toDataUrl(d.b64_json) };
            if (d.url) {
                const img = await jfetch(d.url, {}, p.signal, 60000);
                return { dataUrl: await blobToDataUrl(await img.blob()) };
            }
            throw new Error(T('limg.err_empty', 'Sunucu görsel döndürmedi.'));
        }
    };

    function comfyWorkflow(p, ckpt) {
        const seed = p.seed == null ? Math.floor(Math.random() * 4294967295) : p.seed;
        return {
            '3': { class_type: 'KSampler', inputs: { seed, steps: p.steps, cfg: p.cfg, sampler_name: 'euler', scheduler: 'normal', denoise: 1, model: ['4', 0], positive: ['6', 0], negative: ['7', 0], latent_image: ['5', 0] } },
            '4': { class_type: 'CheckpointLoaderSimple', inputs: { ckpt_name: ckpt } },
            '5': { class_type: 'EmptyLatentImage', inputs: { width: p.width, height: p.height, batch_size: 1 } },
            '6': { class_type: 'CLIPTextEncode', inputs: { text: p.prompt, clip: ['4', 1] } },
            '7': { class_type: 'CLIPTextEncode', inputs: { text: p.negative || '', clip: ['4', 1] } },
            '8': { class_type: 'VAEDecode', inputs: { samples: ['3', 0], vae: ['4', 2] } },
            '9': { class_type: 'SaveImage', inputs: { filename_prefix: 'BerkeOS', images: ['8', 0] } }
        };
    }
    engines.comfyui = {
        id: 'comfyui', label: 'ComfyUI',
        desc: 'limg.comfy_desc',
        fields: [{ key: 'url', label: 'limg.f_url', type: 'text', def: 'http://127.0.0.1:8188', placeholder: 'http://127.0.0.1:8188', help: 'limg.comfy_help' }],
        async listModels(c) {
            const r = await jfetch(baseUrl(c.fields.url, 'http://127.0.0.1:8188') + '/object_info/CheckpointLoaderSimple', {}, null, 15000);
            const j = await r.json();
            const list = (((j.CheckpointLoaderSimple || {}).input || {}).required || {}).ckpt_name;
            return ((list && list[0]) || []).map(n => ({ id: n, label: n }));
        },
        async test(c) {
            const r = await jfetch(baseUrl(c.fields.url, 'http://127.0.0.1:8188') + '/system_stats', {}, null, 15000);
            await r.json();
            return T('limg.test_ok', 'Sunucu yanıt veriyor.');
        },
        async generate(p) {
            const base = baseUrl(p.fields.url, 'http://127.0.0.1:8188');
            let ckpt = p.model;
            if (!ckpt) {
                const list = await engines.comfyui.listModels({ fields: p.fields });
                if (!list.length) throw new Error(T('limg.err_no_model', 'Sunucuda yüklü model (checkpoint) bulunamadı.'));
                ckpt = list[0].id;
            }
            const q = await jfetch(base + '/prompt', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt: comfyWorkflow(p, ckpt) }) }, p.signal, 30000);
            const id = (await q.json()).prompt_id;
            if (!id) throw new Error(T('limg.err_empty', 'Sunucu görsel döndürmedi.'));
            const t0 = Date.now();
            while (Date.now() - t0 < 15 * 60000) {
                await sleep(1000, p.signal);
                const h = await (await jfetch(base + '/history/' + encodeURIComponent(id), {}, p.signal, 15000)).json();
                const entry = h && h[id];
                if (p.onProgress) p.onProgress(Math.min(0.95, (Date.now() - t0) / 60000));
                if (!entry) continue;
                if (entry.status && entry.status.status_str === 'error') throw new Error(T('limg.err_comfy', 'ComfyUI iş akışı hata verdi (model/iş akışı uyumsuz olabilir).'));
                const outs = entry.outputs || {};
                for (const k of Object.keys(outs)) {
                    const im = (outs[k].images || [])[0];
                    if (!im) continue;
                    const v = await jfetch(base + '/view?filename=' + encodeURIComponent(im.filename) + '&subfolder=' + encodeURIComponent(im.subfolder || '') + '&type=' + encodeURIComponent(im.type || 'output'), {}, p.signal, 60000);
                    return { dataUrl: await blobToDataUrl(await v.blob()), seed: null };
                }
            }
            throw new Error(T('limg.err_timeout', 'Zaman aşımı: görsel üretilemedi.'));
        }
    };

    function registerEngine(def) {
        if (!def || typeof def !== 'object') throw new Error('Motor tanımı geçersiz');
        if (!/^[a-z0-9_-]{2,32}$/.test(def.id || '')) throw new Error('Motor id [a-z0-9_-] olmalı (2-32 karakter)');
        if (typeof def.generate !== 'function') throw new Error('Motorda "generate()" eksik');
        if (BUILTIN.has(def.id)) throw new Error('Yerleşik motor değiştirilemez: ' + def.id);
        def.label = def.label || def.id;
        def.fields = Array.isArray(def.fields) ? def.fields : [];
        engines[def.id] = def;
        emit();
        return def;
    }
    function unregisterEngine(id) { if (BUILTIN.has(id) || !engines[id]) return false; delete engines[id]; emit(); return true; }
    const listEngines = () => Object.values(engines);
    const getEngine = (id) => engines[id] || null;
    function emit() { try { document.dispatchEvent(new CustomEvent('berkeos-localimage')); } catch (e) {} }

    const cfgKey = () => LSKEY('berkeos_localimage_cfg');
    const secKey = () => LSKEY('berkeos_localimage_secrets_enc');
    function readCfg() {
        try {
            const j = JSON.parse(localStorage.getItem(cfgKey()) || '{}');
            return Object.assign({}, CFG_DEFAULT, j, { fields: Object.assign({}, j.fields || {}) });
        } catch (e) { return Object.assign({}, CFG_DEFAULT, { fields: {} }); }
    }
    function writeCfg() {
        const copy = JSON.parse(JSON.stringify(state.cfg));
        Object.keys(copy.fields).forEach(eid => {
            const eng = engines[eid]; if (!eng) return;
            (eng.fields || []).forEach(f => { if (f.type === 'password') delete copy.fields[eid][f.key]; });
        });
        try { localStorage.setItem(cfgKey(), JSON.stringify(copy)); } catch (e) {}
    }
    async function readSecrets() {
        try {
            const enc = localStorage.getItem(secKey());
            if (!enc) return {};
            const dec = await SecureStorage.decrypt(enc);
            return dec ? JSON.parse(dec) : {};
        } catch (e) { return {}; }
    }
    async function writeSecrets() {
        try {
            const any = Object.keys(state.secrets).some(k => state.secrets[k] && Object.keys(state.secrets[k]).length);
            if (!any) { localStorage.removeItem(secKey()); return; }
            localStorage.setItem(secKey(), await SecureStorage.encrypt(JSON.stringify(state.secrets)));
        } catch (e) {}
    }
    let _loadedFor = null, _loading = null;
    async function ensureLoaded() {
        const u = (function () { try { return SystemUsers.getActiveUsername(); } catch (e) { return 'Berke'; } })();
        if (state.cfg && _loadedFor === u) return;
        if (_loading && _loadedFor === u) return _loading;
        _loadedFor = u;
        _loading = (async () => { state.cfg = readCfg(); state.secrets = await readSecrets(); _loading = null; })();
        return _loading;
    }
    function fieldsFor(engId) {
        const eng = engines[engId]; const out = {};
        if (!eng) return out;
        const cfgFields = (state.cfg && state.cfg.fields) || {};
        const secrets = state.secrets || {};
        (eng.fields || []).forEach(f => {
            const stored = ((cfgFields[engId] || {})[f.key]);
            const secret = ((secrets[engId] || {})[f.key]);
            out[f.key] = f.type === 'password' ? (secret || '') : (stored != null && stored !== '' ? stored : (f.def || ''));
        });
        return out;
    }
    function setField(engId, key, value) {
        const eng = engines[engId]; if (!eng) return;
        const f = (eng.fields || []).find(x => x.key === key); if (!f) return;
        if (f.type === 'password') {
            state.secrets[engId] = state.secrets[engId] || {};
            if (value) state.secrets[engId][key] = value; else delete state.secrets[engId][key];
            writeSecrets();
        } else {
            state.cfg.fields[engId] = state.cfg.fields[engId] || {};
            state.cfg.fields[engId][key] = value;
            writeCfg();
        }
    }
    function setCfg(patch) { Object.assign(state.cfg, patch); writeCfg(); }
    const getCfg = () => state.cfg;

    const clamp = (v, a, b, d) => { v = Number(v); return Number.isFinite(v) ? Math.max(a, Math.min(b, Math.round(v))) : d; };
    async function generate(opts) {
        await ensureLoaded();
        opts = opts || {};
        const prompt = String(opts.prompt || '').trim();
        if (!prompt) throw new Error(T('limg.err_prompt', 'Ne çizeceğimi yazmalısın.'));
        if (blocked()) throw Object.assign(new Error(T('limg.err_blocked', 'Görsel üretimi Güvenlik Duvarı’nda engelli.')), { blocked: true });
        const eng = engines[state.cfg.engine];
        if (!eng) throw new Error(T('limg.err_engine', 'Seçili görsel motoru bulunamadı. Ayarlar > Yapay Zeka > Görsel Üretim.'));
        if (state.busy) throw new Error(T('limg.err_busy', 'Zaten bir görsel üretiliyor.'));
        state.busy = true;
        state.ctl = new AbortController();
        const sig = opts.signal;
        if (sig) sig.addEventListener('abort', () => state.ctl && state.ctl.abort(), { once: true });
        try {
            const c = state.cfg;
            const r = await eng.generate({
                prompt, negative: opts.negative != null ? String(opts.negative) : c.negative,
                width: clamp(opts.width || c.width, 128, 2048, 512), height: clamp(opts.height || c.height, 128, 2048, 512),
                steps: clamp(opts.steps || c.steps, 1, 150, 20), cfg: Number(opts.cfg || c.cfg) || 7,
                seed: opts.seed == null ? null : Number(opts.seed),
                model: c.model || '', fields: fieldsFor(eng.id),
                signal: state.ctl.signal, onProgress: opts.onProgress
            });
            if (!r || typeof r.dataUrl !== 'string' || !/^data:image\//.test(r.dataUrl)) throw new Error(T('limg.err_empty', 'Sunucu görsel döndürmedi.'));
            state.last = { dataUrl: r.dataUrl, prompt, seed: r.seed == null ? null : r.seed, engine: eng.id, at: Date.now() };
            return Object.assign({ engine: eng.id, model: c.model || '' }, r);
        } finally { state.busy = false; state.ctl = null; }
    }
    function cancel() { try { state.ctl && state.ctl.abort(); } catch (e) {} }

    async function listModels() {
        await ensureLoaded();
        const eng = engines[state.cfg.engine];
        if (!eng || !eng.listModels) return [];
        return eng.listModels({ fields: fieldsFor(eng.id) });
    }
    async function test() {
        await ensureLoaded();
        const eng = engines[state.cfg.engine];
        if (!eng) throw new Error('engine');
        if (blocked()) throw new Error(T('limg.err_blocked', 'Görsel üretimi Güvenlik Duvarı’nda engelli.'));
        if (eng.test) return eng.test({ fields: fieldsFor(eng.id) });
        return T('limg.test_ok', 'Sunucu yanıt veriyor.');
    }

    function saveToPictures(dataUrl, hint) {
        const base = String(hint || 'Yapay Zeka').replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40) || 'Yapay Zeka';
        const ext = /^data:image\/jpeg/.test(dataUrl) ? 'jpg' : (/^data:image\/webp/.test(dataUrl) ? 'webp' : 'png');
        const name = base + ' ' + new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-') + '.' + ext;
        const saved = VirtualFS.currentPath.slice();
        let user = 'Berke'; try { user = SystemUsers.getActiveUsername() || 'Berke'; } catch (e) {}
        const tries = [['Kullanıcılar', VirtualFS.homeName(), 'Resimler'], ['Kullanıcılar', user, 'Resimler'], ['Kullanıcılar', 'Berke', 'Resimler']];
        let res = null;
        for (const p of tries) {
            try {
                let n = VirtualFS.root; for (const seg of p) n = n && n.children && n.children[seg];
                if (!n || n.type !== 'folder') continue;
                VirtualFS.currentPath = p;
                if (VirtualFS.createFile(name, dataUrl)) { res = { name, path: p.slice() }; break; }
            } catch (e) {}
        }
        VirtualFS.currentPath = saved;
        return res;
    }

    window.LocalImage = {
        registerEngine, unregisterEngine, listEngines, getEngine,
        ensureLoaded, getCfg, setCfg, setField, fieldsFor,
        generate, cancel, listModels, test, saveToPictures,
        isBusy: () => state.busy, last: () => state.last,
        hostAllowed
    };
})();
