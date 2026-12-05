
const LocalLLM = (() => {
    'use strict';

    const CFG_KEY = 'berkeos_localllm_cfg';
    const PLUGIN_KEY = 'berkeos_localllm_plugins';
    const WEBLLM_URL = 'https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.84/+esm';
    const WLLAMA_URL = 'https://cdn.jsdelivr.net/npm/@wllama/wllama@2.3.7/esm/index.js';
    const OPFS_DIR = 'berkeai-models';

    const L = (k, fb, p) => { try { return (typeof t === 'function') ? t(k, fb, p) : (fb || k); } catch (e) { return fb || k; } };
    const sleep = (ms) => new Promise(r => setTimeout(r, ms));
    const estTokens = (s) => Math.max(1, Math.ceil(String(s || '').length / 3.2));

    let cfg = { engine: 'endpoint', model: '', ctx: 4096, engines: {} };
    try { const s = JSON.parse(localStorage.getItem(CFG_KEY) || 'null'); if (s && typeof s === 'object') cfg = Object.assign(cfg, s); } catch (e) {}
    if (!cfg.engines || typeof cfg.engines !== 'object') cfg.engines = {};
    function saveCfg() { try { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); } catch (e) {} }
    function engCfg(id) { return (cfg.engines[id] = cfg.engines[id] || {}); }
    function setField(engineId, key, val) { engCfg(engineId)[key] = val; saveCfg(); }
    function getField(engineId, f) {
        const v = engCfg(engineId)[f.key];
        return v === undefined ? f.def : v;
    }

    const state = { engineId: null, modelId: '', modelLabel: '', status: 'idle', progress: 0, text: '', error: '', ctx: 4096 };
    const listeners = new Set();
    function emit() { listeners.forEach(fn => { try { fn(state); } catch (e) {} }); }
    function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
    function setState(p) { Object.assign(state, p); emit(); }

    const engines = {};
    const BUILTIN = new Set(['endpoint', 'webllm', 'wllama']);
    function registerEngine(def, opts = {}) {
        if (!def || typeof def !== 'object') throw new Error('Motor tanımı geçersiz');
        if (!/^[a-z0-9_-]{2,32}$/.test(def.id || '')) throw new Error('Motor id [a-z0-9_-] olmalı (2-32 karakter)');
        for (const fn of ['load', 'stream', 'unload', 'isLoaded']) if (typeof def[fn] !== 'function') throw new Error(`Motorda "${fn}()" eksik`);
        if (engines[def.id] && BUILTIN.has(def.id) && !opts.builtin) throw new Error('Yerleşik motor değiştirilemez: ' + def.id);
        def.label = def.label || def.id;
        def.fields = Array.isArray(def.fields) ? def.fields : [];
        engines[def.id] = def;
        emit();
        return def;
    }
    function unregisterEngine(id) {
        if (BUILTIN.has(id) || !engines[id]) return false;
        if (state.engineId === id) unload();
        delete engines[id]; emit(); return true;
    }
    const listEngines = () => Object.values(engines);
    const getEngine = (id) => engines[id] || null;

    const libCache = {};
    function importLib(url) {
        if (!/^https:\/\//.test(url) && !/^blob:/.test(url)) return Promise.reject(new Error('Kütüphane URL\'si https:// olmalı'));
        if (!libCache[url]) libCache[url] = import( url).catch(e => { delete libCache[url]; throw e; });
        return libCache[url];
    }

    function flatten(content) {
        if (typeof content === 'string') return content;
        if (Array.isArray(content)) {
            return content.map(p => {
                if (typeof p === 'string') return p;
                if (p && p.type === 'text') return p.text || '';
                if (p && (p.type === 'image_url' || p.type === 'image')) return '[görsel]';
                return '';
            }).filter(Boolean).join('\n');
        }
        return content == null ? '' : String(content);
    }
    function normalize(messages) {
        const out = [];
        for (const m of (messages || [])) {
            if (!m) continue;
            let role = m.role, text = flatten(m.content);
            if (role === 'tool') { role = 'user'; text = '[araç sonucu]\n' + text; }
            if (role === 'assistant' && !text && m.tool_calls) text = '[araç çağrısı]';
            if (!['system', 'user', 'assistant'].includes(role)) role = 'user';
            if (!text) continue;
            const prev = out[out.length - 1];
            if (prev && prev.role === role && role !== 'system') prev.content += '\n' + text;
            else out.push({ role, content: text });
        }
        return out;
    }
    function fit(messages, ctx, maxNew) {
        const reserve = Math.min(maxNew || 1024, Math.floor(ctx * 0.5));
        const budget = Math.max(256, ctx - reserve);
        let msgs = messages.map(m => ({ role: m.role, content: m.content }));
        const total = () => msgs.reduce((a, m) => a + estTokens(m.content) + 4, 0);
        if (total() <= budget) return msgs;
        const si = msgs.findIndex(m => m.role === 'system');
        if (si >= 0) {
            const cap = Math.floor(budget * 0.45 * 3.2);
            if (msgs[si].content.length > cap) msgs[si].content = msgs[si].content.slice(0, cap) + '\n…';
        }
        while (total() > budget && msgs.length > 2) {
            const i = msgs.findIndex((m, k) => m.role !== 'system' && k < msgs.length - 1);
            if (i < 0) break;
            msgs.splice(i, 1);
        }
        if (total() > budget) {
            const last = msgs[msgs.length - 1];
            const room = Math.max(200, Math.floor((budget - (total() - estTokens(last.content))) * 3.2));
            last.content = last.content.slice(-room);
        }
        return msgs;
    }

    function thinkSplitter(emitFn) {
        let inThink = false, buf = '';
        return {
            push(s) {
                buf += s;
                for (;;) {
                    const tag = inThink ? '</think>' : '<think>';
                    const i = buf.indexOf(tag);
                    if (i >= 0) {
                        if (i > 0) emitFn(inThink ? 'r' : 'c', buf.slice(0, i));
                        buf = buf.slice(i + tag.length); inThink = !inThink; continue;
                    }
                    let keep = 0;
                    for (let k = Math.min(tag.length - 1, buf.length); k > 0; k--) { if (tag.startsWith(buf.slice(-k))) { keep = k; break; } }
                    const out = buf.slice(0, buf.length - keep);
                    if (out) emitFn(inThink ? 'r' : 'c', out);
                    buf = buf.slice(buf.length - keep);
                    break;
                }
            },
            flush() { if (buf) { emitFn(inThink ? 'r' : 'c', buf); buf = ''; } }
        };
    }

    function errResponse(status, message) {
        return new Response(JSON.stringify({ error: { message, type: 'local_llm_error' } }), { status, headers: { 'Content-Type': 'application/json' } });
    }

    async function fetchLocal(body, signal) {
        await restorePlugins();
        let eng = state.engineId && engines[state.engineId];
        if (!eng || !eng.isLoaded()) {
            const e2 = engines[cfg.engine];
            if (e2 && e2.autoLoad && cfg.model) {
                try { await load(cfg.engine, cfg.model); eng = engines[state.engineId]; } catch (e) { return errResponse(503, String(e && e.message || e)); }
            }
        }
        if (!eng || !eng.isLoaded()) return errResponse(503, L('llm.err_not_loaded', 'Yerel model yüklü değil. BerkeAI → Ayarlar → Model → Yerel Model bölümünden bir model yükle.'));

        const ctx = state.ctx || cfg.ctx || 4096;
        const messages = fit(normalize(body.messages), ctx, body.max_tokens);
        const params = { temperature: body.temperature, top_p: body.top_p, max_tokens: Math.min(body.max_tokens || 1024, Math.max(128, ctx - 256)) };
        const wantStream = body.stream !== false;
        const promptTok = messages.reduce((a, m) => a + estTokens(m.content) + 4, 0);

        const it = eng.stream({ messages, params, signal, ctx })[Symbol.asyncIterator]();
        let first;
        try { first = await it.next(); } catch (e) {
            if (signal && signal.aborted) throw Object.assign(new Error('Aborted'), { name: 'AbortError' });
            return errResponse(500, String(e && e.message || e));
        }

        const enc = new TextEncoder();
        const id = 'chatcmpl-local-' + Date.now().toString(36);
        const model = body.model || 'local';
        const sse = (delta, finish, usage) => enc.encode('data: ' + JSON.stringify({
            id, object: 'chat.completion.chunk', created: Math.floor(Date.now() / 1000), model,
            choices: [{ index: 0, delta, finish_reason: finish || null }], ...(usage ? { usage } : {})
        }) + '\n\n');

        let content = '', reasoning = '', engineUsage = null;
        const split = thinkSplitter((kind, txt) => { if (kind === 'r') reasoning += txt; else content += txt; });

        const handle = (val, push) => {
            if (typeof val === 'string') { split.push(val); }
            else if (val && typeof val.reasoning === 'string') { reasoning += val.reasoning; push('r', val.reasoning); }
            else if (val && val.usage) engineUsage = val.usage;
        };

        if (!wantStream) {
            let r = first;
            try {
                while (!r.done) { handle(r.value, () => {}); if (signal && signal.aborted) break; r = await it.next(); }
            } catch (e) { return errResponse(500, String(e && e.message || e)); }
            split.flush();
            const u = engineUsage || { prompt_tokens: promptTok, completion_tokens: estTokens(content + reasoning), estimated: true };
            return new Response(JSON.stringify({
                id, object: 'chat.completion', created: Math.floor(Date.now() / 1000), model,
                choices: [{ index: 0, message: { role: 'assistant', content, ...(reasoning ? { reasoning_content: reasoning } : {}) }, finish_reason: 'stop' }],
                usage: Object.assign({ total_tokens: (u.prompt_tokens || 0) + (u.completion_tokens || 0) }, u)
            }), { status: 200, headers: { 'Content-Type': 'application/json' } });
        }

        const stream = new ReadableStream({
            async start(c) {
                let closed = false;
                const send = (b) => { if (!closed) { try { c.enqueue(b); } catch (e) { closed = true; } } };
                const out = { c: '', r: '' };
                const flushOut = () => {
                    if (out.r) { send(sse({ reasoning_content: out.r })); out.r = ''; }
                    if (out.c) { send(sse({ content: out.c })); out.c = ''; }
                };
                const pushKind = (kind, txt) => { if (kind === 'r') out.r += txt; else out.c += txt; };
                const sp = thinkSplitter((k, tx) => { pushKind(k, tx); });
                const handle2 = (val) => {
                    if (typeof val === 'string') sp.push(val);
                    else if (val && typeof val.reasoning === 'string') pushKind('r', val.reasoning);
                    else if (val && val.usage) engineUsage = val.usage;
                };
                const onAbort = () => { try { it.return && it.return(); } catch (e) {} };
                if (signal) signal.addEventListener('abort', onAbort, { once: true });
                try {
                    send(sse({ role: 'assistant' }));
                    let r = first;
                    while (!r.done) {
                        if (signal && signal.aborted) break;
                        handle2(r.value); content += (typeof r.value === 'string') ? r.value : '';
                        flushOut();
                        r = await it.next();
                    }
                    sp.flush(); flushOut();
                    const u = engineUsage || { prompt_tokens: promptTok, completion_tokens: estTokens(content), estimated: true };
                    send(sse({}, 'stop', Object.assign({ total_tokens: (u.prompt_tokens || 0) + (u.completion_tokens || 0) }, u)));
                    send(enc.encode('data: [DONE]\n\n'));
                    if (!closed) { closed = true; c.close(); }
                } catch (e) {
                    if (signal && signal.aborted) { if (!closed) { closed = true; try { c.close(); } catch (_) {} } }
                    else { closed = true; try { c.error(e); } catch (_) {} }
                } finally {
                    if (signal) signal.removeEventListener('abort', onAbort);
                }
            }
        });
        return new Response(stream, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
    }

    let loadChain = Promise.resolve();
    let loadAbort = null;
    function load(engineId, modelId, opts = {}) {
        loadChain = loadChain.catch(() => {}).then(() => _load(engineId, modelId, opts));
        return loadChain;
    }
    async function _load(engineId, modelId, opts) {
        const eng = engines[engineId];
        if (!eng) throw new Error('Motor yok: ' + engineId);
        const av = eng.available ? eng.available() : { ok: true };
        if (av && av.ok === false) { setState({ status: 'error', error: av.reason || 'Bu motor bu tarayıcıda kullanılamıyor', engineId }); throw new Error(av.reason || 'unavailable'); }
        if (state.engineId && engines[state.engineId] && engines[state.engineId].isLoaded()) { try { await engines[state.engineId].unload(); } catch (e) {} }
        loadAbort = new AbortController();
        cfg.engine = engineId; cfg.model = modelId; saveCfg();
        const ctxCfg = Number(engCfg(engineId).ctx) || cfg.ctx || 4096;
        setState({ engineId, modelId, modelLabel: modelId, status: 'loading', progress: 0, text: L('llm.st_starting', 'Başlatılıyor…'), error: '' });
        try {
            const res = await eng.load({
                model: modelId, cfg: engineConfig(engineId), ctx: ctxCfg, signal: loadAbort.signal,
                onProgress: (frac, text) => setState({ progress: Math.max(0, Math.min(1, Number(frac) || 0)), text: text || '' })
            }) || {};
            setState({ status: 'ready', progress: 1, text: '', ctx: Number(res.ctx) || ctxCfg, modelLabel: res.label || modelId });
            syncProvider();
            return true;
        } catch (e) {
            const aborted = e && (e.name === 'AbortError');
            setState({ status: aborted ? 'idle' : 'error', error: aborted ? '' : String(e && e.message || e), progress: 0, text: '' });
            syncProvider();
            throw e;
        }
    }
    function cancelLoad() { try { loadAbort && loadAbort.abort(); } catch (e) {} }
    async function unload() {
        const eng = state.engineId && engines[state.engineId];
        try { if (eng && eng.isLoaded()) await eng.unload(); } catch (e) {}
        setState({ status: 'idle', progress: 0, text: '', error: '' });
        syncProvider();
    }
    const isReady = () => state.status === 'ready' && !!(engines[state.engineId] && engines[state.engineId].isLoaded());

    function engineConfig(engineId) {
        const eng = engines[engineId], o = {};
        (eng.fields || []).forEach(f => { o[f.key] = getField(engineId, f); });
        return o;
    }

    function syncProvider() {
        if (typeof BerkeAI === 'undefined' || !BerkeAI.providers || !BerkeAI.providers.local) return;
        const conf = BerkeAI.providers.local;
        if (isReady()) {
            const id = state.engineId + '::' + state.modelId;
            conf.models = [{ id, label: (engines[state.engineId].label) + ' · ' + (state.modelLabel || state.modelId), vision: false, ctx: state.ctx }];
            conf.defaultModel = id;
        } else {
            conf.models = [{ id: 'none', label: L('llm.no_model', '— Model yüklenmedi —'), vision: false }];
            conf.defaultModel = 'none';
        }
        if (BerkeAI.provider === 'local') BerkeAI.model = conf.defaultModel;
    }

    const memFiles = {};
    async function opfsDir(create) {
        if (!navigator.storage || !navigator.storage.getDirectory) return null;
        try { const root = await navigator.storage.getDirectory(); return await root.getDirectoryHandle(OPFS_DIR, { create: !!create }); } catch (e) { return null; }
    }
    const shardInfo = (name) => { const m = String(name).match(/^(.*)-(\d{5})-of-(\d{5})\.gguf$/i); return m ? { base: m[1], n: +m[2], of: +m[3] } : null; };
    const store = {
        async save(file, onProgress) {
            const d = await opfsDir(true);
            if (d && typeof FileSystemFileHandle !== 'undefined' && FileSystemFileHandle.prototype.createWritable) {
                try {
                    const fh = await d.getFileHandle(file.name, { create: true });
                    const w = await fh.createWritable();
                    let done = 0;
                    const counter = new TransformStream({ transform(chunk, ctl) { done += chunk.byteLength; if (onProgress) onProgress(done / file.size); ctl.enqueue(chunk); } });
                    await file.stream().pipeThrough(counter).pipeTo(w);
                    try { if (navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
                    return { where: 'opfs' };
                } catch (e) {
                    try { await d.removeEntry(file.name); } catch (_) {}
                    console.warn('[LocalLLM] OPFS yazılamadı, bellekte tutuluyor:', e);
                }
            }
            memFiles[file.name] = file;
            return { where: 'memory' };
        },
        async files() {
            const out = {};
            Object.keys(memFiles).forEach(n => { out[n] = { name: n, size: memFiles[n].size, where: 'memory' }; });
            const d = await opfsDir(false);
            if (d) { try { for await (const [name, h] of d.entries()) { if (h.kind === 'file' && /\.gguf$/i.test(name)) { const f = await h.getFile(); out[name] = { name, size: f.size, where: 'opfs' }; } } } catch (e) {} }
            return Object.values(out);
        },
        async models() {
            const all = await this.files(), groups = {};
            all.forEach(f => {
                const s = shardInfo(f.name);
                const key = s ? s.base + '.gguf' : f.name;
                const g = groups[key] = groups[key] || { id: key, parts: [], size: 0, of: s ? s.of : 1 };
                g.parts.push(f); g.size += f.size;
            });
            return Object.values(groups).filter(g => g.parts.length >= g.of).map(g => ({ id: g.id, label: g.id.replace(/\.gguf$/i, '') + ' · ' + (g.size / 1073741824).toFixed(2) + ' GB', parts: g.parts.map(p => p.name).sort() }));
        },
        async blobs(modelId) {
            const m = (await this.models()).find(x => x.id === modelId);
            if (!m) throw new Error(L('llm.err_file_missing', 'Model dosyası kütüphanede yok. Tekrar seç.'));
            const d = await opfsDir(false), out = [];
            for (const n of m.parts) {
                if (memFiles[n]) { out.push(memFiles[n]); continue; }
                if (!d) throw new Error('OPFS erişilemedi');
                out.push(await (await d.getFileHandle(n)).getFile());
            }
            return out;
        },
        async remove(modelId) {
            const m = (await this.models()).find(x => x.id === modelId); if (!m) return;
            const d = await opfsDir(false);
            for (const n of m.parts) { delete memFiles[n]; if (d) { try { await d.removeEntry(n); } catch (e) {} } }
        },
        async usage() { try { const e = await navigator.storage.estimate(); return { used: e.usage || 0, quota: e.quota || 0 }; } catch (e) { return null; } }
    };

    function baseUrl(u) {
        u = String(u || '').trim().replace(/\/+$/, '').replace(/\/chat\/completions$/, '');
        if (!/^https?:\/\//.test(u)) u = 'http://' + u;
        return u;
    }
    const endpointEngine = {
        id: 'endpoint', label: 'OpenAI-uyumlu sunucu', autoLoad: true,
        desc: 'llm.eng_endpoint_desc',
        fields: [
            { key: 'url', label: 'llm.f_url', type: 'text', def: 'http://localhost:11434/v1', placeholder: 'http://localhost:11434/v1', help: 'llm.f_url_help' },
            { key: 'apiKey', label: 'llm.f_apikey', type: 'password', def: '', placeholder: 'opsiyonel', advanced: true },
            { key: 'ctx', label: 'llm.f_ctx', type: 'number', def: 8192, advanced: true, help: 'llm.f_ctx_help' }
        ],
        _loaded: false, _model: '', _cfg: null,
        available() { return { ok: true }; },
        _headers(c) { const h = { 'Content-Type': 'application/json' }; if (c.apiKey) h.Authorization = 'Bearer ' + c.apiKey; return h; },
        async listModels(c) {
            const r = await fetch(baseUrl(c.url) + '/models', { headers: this._headers(c) });
            if (!r.ok) throw new Error('HTTP ' + r.status + ' — ' + baseUrl(c.url) + '/models');
            const j = await r.json();
            const arr = Array.isArray(j.data) ? j.data : (Array.isArray(j.models) ? j.models : []);
            return arr.map(m => ({ id: m.id || m.name || m.model, label: m.id || m.name || m.model })).filter(m => m.id);
        },
        async load({ model, cfg: c, onProgress }) {
            onProgress(0.2, 'Sunucuya bağlanılıyor…');
            if (!model) throw new Error(L('llm.err_pick_model', 'Önce bir model seç.'));
            try { await this.listModels(c); } catch (e) {
                throw new Error(L('llm.err_endpoint', 'Sunucuya ulaşılamadı: {e}. Ollama için OLLAMA_ORIGINS ayarını, tarayıcının localhost iznini ve adresi kontrol et.', { e: e.message || e }));
            }
            this._loaded = true; this._model = model; this._cfg = c;
            return { ctx: Number(c.ctx) || 8192, label: model };
        },
        async *stream({ messages, params, signal }) {
            const c = this._cfg;
            const r = await fetch(baseUrl(c.url) + '/chat/completions', {
                method: 'POST', headers: this._headers(c), signal,
                body: JSON.stringify({ model: this._model, messages, stream: true, stream_options: { include_usage: true }, temperature: params.temperature, top_p: params.top_p, max_tokens: params.max_tokens })
            });
            if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + (await r.text().catch(() => '')).slice(0, 300));
            const reader = r.body.getReader(), dec = new TextDecoder();
            let buf = '';
            try {
                for (;;) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    buf += dec.decode(value, { stream: true });
                    const lines = buf.split('\n'); buf = lines.pop();
                    for (const ln of lines) {
                        const s = ln.trim(); if (!s.startsWith('data:')) continue;
                        const p = s.slice(5).trim(); if (!p || p === '[DONE]') continue;
                        let j; try { j = JSON.parse(p); } catch (e) { continue; }
                        if (j.usage) yield { usage: j.usage };
                        const d = j.choices && j.choices[0] && j.choices[0].delta; if (!d) continue;
                        const rs = d.reasoning_content || d.reasoning; if (rs) yield { reasoning: rs };
                        if (d.content) yield d.content;
                    }
                }
            } finally { try { reader.cancel(); } catch (e) {} }
        },
        async unload() { this._loaded = false; },
        isLoaded() { return this._loaded; }
    };

    const webllmEngine = {
        id: 'webllm', label: 'WebLLM (WebGPU)',
        desc: 'llm.eng_webllm_desc',
        fields: [
            { key: 'customId', label: 'llm.f_custom_id', type: 'text', def: '', placeholder: 'MyModel-q4f16_1-MLC', help: 'llm.f_custom_help' },
            { key: 'customUrl', label: 'llm.f_custom_url', type: 'text', def: '', placeholder: 'https://huggingface.co/kullanici/model-MLC' },
            { key: 'customLib', label: 'llm.f_custom_lib', type: 'text', def: '', placeholder: 'https://…/model-webgpu.wasm' },
            { key: 'ctx', label: 'llm.f_ctx', type: 'number', def: 4096, advanced: true },
            { key: 'libUrl', label: 'llm.f_libUrl', type: 'text', def: WEBLLM_URL, advanced: true }
        ],
        _engine: null, _lib: null,
        available() { return (typeof navigator !== 'undefined' && navigator.gpu) ? { ok: true } : { ok: false, reason: L('llm.err_webgpu', 'Bu tarayıcı WebGPU desteklemiyor (Chrome/Edge 113+ gerekir). WASM tabanlı "wllama" motorunu dene.') }; },
        async _appConfig(c) {
            const lib = this._lib = await importLib(c.libUrl || WEBLLM_URL);
            const base = (lib.prebuiltAppConfig && lib.prebuiltAppConfig.model_list) || [];
            const list = base.slice();
            if (c.customId && c.customUrl && c.customLib) list.unshift({ model: c.customUrl, model_id: c.customId, model_lib: c.customLib, overrides: { context_window_size: Number(c.ctx) || 4096 } });
            return { lib, list, appConfig: Object.assign({}, lib.prebuiltAppConfig || {}, { model_list: list }) };
        },
        async listModels(c) {
            const { list } = await this._appConfig(c);
            return list.filter(m => !m.model_type || m.model_type === 0).map(m => ({
                id: m.model_id,
                label: m.model_id + (m.vram_required_MB ? ' · ' + (m.vram_required_MB / 1024).toFixed(1) + ' GB VRAM' : '') + (c.customId === m.model_id ? ' ★' : ''),
                ctx: (m.overrides && m.overrides.context_window_size) || undefined
            }));
        },
        async load({ model, cfg: c, onProgress, ctx }) {
            const { lib, list, appConfig } = await this._appConfig(c);
            const rec = list.find(m => m.model_id === model);
            this._engine = await lib.CreateMLCEngine(model, {
                appConfig,
                initProgressCallback: (r) => onProgress(r && r.progress, r && r.text)
            });
            return { ctx: (rec && rec.overrides && rec.overrides.context_window_size) || ctx || 4096, label: model };
        },
        async *stream({ messages, params, signal }) {
            const e = this._engine;
            const it = await e.chat.completions.create({ messages, stream: true, stream_options: { include_usage: true }, temperature: params.temperature, top_p: params.top_p, max_tokens: params.max_tokens });
            try {
                for await (const ch of it) {
                    if (signal && signal.aborted) { try { e.interruptGenerate(); } catch (_) {} break; }
                    if (ch.usage) yield { usage: { prompt_tokens: ch.usage.prompt_tokens, completion_tokens: ch.usage.completion_tokens } };
                    const d = ch.choices && ch.choices[0] && ch.choices[0].delta;
                    if (d && d.content) yield d.content;
                }
            } finally { if (signal && signal.aborted) { try { e.interruptGenerate(); } catch (_) {} } }
        },
        async unload() { try { if (this._engine) await this._engine.unload(); } catch (e) {} this._engine = null; },
        isLoaded() { return !!this._engine; }
    };

    const wllamaEngine = {
        id: 'wllama', label: 'wllama (GGUF · WASM)',
        desc: 'llm.eng_wllama_desc',
        fields: [
            { key: 'files', label: 'llm.f_gguf_pick', type: 'file', accept: '.gguf', multiple: true, help: 'llm.f_gguf_help' },
            { key: 'ggufUrl', label: 'llm.f_gguf_url', type: 'text', def: '', placeholder: 'https://huggingface.co/…/model-q4_k_m.gguf' },
            { key: 'ctx', label: 'llm.f_ctx', type: 'number', def: 4096, advanced: true },
            { key: 'libUrl', label: 'llm.f_libUrl', type: 'text', def: WLLAMA_URL, advanced: true }
        ],
        _w: null,
        available() { return (typeof WebAssembly !== 'undefined') ? { ok: true } : { ok: false, reason: 'WebAssembly yok' }; },
        async onFile(files, onProgress) {
            for (const f of files) await store.save(f, (p) => onProgress && onProgress(f.name, p));
        },
        async listModels(c) {
            const out = (await store.models()).map(m => ({ id: 'lib:' + m.id, label: '💾 ' + m.label }));
            if (c.ggufUrl) out.push({ id: 'url:' + c.ggufUrl, label: '🌐 ' + c.ggufUrl.split('/').pop() });
            return out;
        },
        async load({ model, cfg: c, onProgress, ctx }) {
            const libUrl = c.libUrl || WLLAMA_URL;
            const lib = await importLib(libUrl);
            const base = libUrl.replace(/\/[^/]*$/, '');
            const paths = { 'single-thread/wllama.wasm': base + '/single-thread/wllama.wasm' };
            if (typeof crossOriginIsolated !== 'undefined' && crossOriginIsolated) paths['multi-thread/wllama.wasm'] = base + '/multi-thread/wllama.wasm';
            const w = this._w = new lib.Wllama(paths);
            const n_ctx = Number(c.ctx) || ctx || 4096;
            if (String(model).startsWith('lib:')) {
                onProgress(0.05, L('llm.st_reading', 'Model dosyası okunuyor…'));
                const blobs = await store.blobs(String(model).slice(4));
                await w.loadModel(blobs, { n_ctx });
            } else if (String(model).startsWith('url:')) {
                await w.loadModelFromUrl(String(model).slice(4), {
                    n_ctx, useCache: true,
                    progressCallback: (p) => { if (p && p.total) onProgress(p.loaded / p.total, L('llm.st_downloading', 'İndiriliyor… {p}%', { p: Math.round(100 * p.loaded / p.total) })); }
                });
            } else throw new Error(L('llm.err_pick_model', 'Önce bir model seç.'));
            return { ctx: n_ctx, label: String(model).replace(/^(lib|url):/, '').split('/').pop() };
        },
        async *stream({ messages, params, signal }) {
            const w = this._w; if (!w) throw new Error('wllama yüklü değil');
            const queue = []; let finished = false, error = null, wake = null, last = '';
            const poke = () => { if (wake) { const f = wake; wake = null; f(); } };
            const run = w.createChatCompletion(messages, {
                nPredict: params.max_tokens, sampling: { temp: params.temperature, top_p: params.top_p },
                abortSignal: signal,
                onNewToken: (tok, piece, cur) => { if (typeof cur === 'string' && cur.length > last.length) { queue.push(cur.slice(last.length)); last = cur; poke(); } }
            }).then(() => { finished = true; poke(); }).catch(e => { if (!(signal && signal.aborted)) error = e; finished = true; poke(); });
            for (;;) {
                while (queue.length) yield queue.shift();
                if (finished) break;
                await new Promise(r => { wake = r; });
            }
            await run;
            if (error) throw error;
            yield { usage: { prompt_tokens: messages.reduce((a, m) => a + estTokens(m.content) + 4, 0), completion_tokens: estTokens(last), estimated: true } };
        },
        async unload() { try { if (this._w) await this._w.exit(); } catch (e) {} this._w = null; },
        isLoaded() { return !!this._w; }
    };

    registerEngine(endpointEngine, { builtin: true });
    registerEngine(webllmEngine, { builtin: true });
    registerEngine(wllamaEngine, { builtin: true });

    let pluginsRestored = null;
    function readPlugins() { try { return JSON.parse(localStorage.getItem(PLUGIN_KEY) || '[]') || []; } catch (e) { return []; } }
    function writePlugins(a) { try { localStorage.setItem(PLUGIN_KEY, JSON.stringify(a)); } catch (e) { throw new Error('Eklenti saklanamadı (depolama dolu?)'); } }
    async function importDef(src) {
        const mod = await import( src);
        const def = mod.default || mod.engine;
        if (!def) throw new Error('Eklenti "default export" ile bir motor tanımı vermeli');
        return typeof def === 'function' ? def({ LocalLLM: api }) : def;
    }
    async function loadPluginFromCode(code, name, persist = true) {
        if (String(code).length > 400000) throw new Error('Eklenti çok büyük (>400 KB)');
        const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
        try {
            const def = await importDef(url);
            registerEngine(def);
            if (persist) { const a = readPlugins().filter(p => p.id !== def.id); a.push({ id: def.id, kind: 'code', name: name || def.id, code }); writePlugins(a); }
            return def.id;
        } finally { setTimeout(() => URL.revokeObjectURL(url), 5000); }
    }
    async function loadPluginFromUrl(url, persist = true) {
        if (!/^https:\/\//.test(url)) throw new Error('Eklenti URL\'si https:// olmalı (CSP yalnızca cdn.jsdelivr.net\'e izin verir)');
        const def = await importDef(url);
        registerEngine(def);
        if (persist) { const a = readPlugins().filter(p => p.id !== def.id); a.push({ id: def.id, kind: 'url', name: def.label || def.id, url }); writePlugins(a); }
        return def.id;
    }
    function removePlugin(id) { unregisterEngine(id); writePlugins(readPlugins().filter(p => p.id !== id)); }
    const listPlugins = () => readPlugins().map(p => ({ id: p.id, kind: p.kind, name: p.name, url: p.url }));
    function restorePlugins() {
        if (!pluginsRestored) {
            pluginsRestored = (async () => {
                for (const p of readPlugins()) {
                    try { if (p.kind === 'url') await loadPluginFromUrl(p.url, false); else await loadPluginFromCode(p.code, p.name, false); }
                    catch (e) { console.warn('[LocalLLM] eklenti yüklenemedi:', p.id, e); }
                }
            })();
        }
        return pluginsRestored;
    }

    const api = {
        cfg: () => cfg, saveCfg, engCfg, setField, getField, state, onChange,
        registerEngine, unregisterEngine, listEngines, getEngine,
        load, unload, cancelLoad, isReady, fetch: fetchLocal, syncProvider, engineConfig,
        store, importLib, restorePlugins, loadPluginFromCode, loadPluginFromUrl, removePlugin, listPlugins,
        _internals: { fit, normalize, thinkSplitter, shardInfo }
    };
    return api;
})();
if (typeof window !== 'undefined') window.LocalLLM = LocalLLM;
try { LocalLLM.syncProvider(); } catch (e) {  }
