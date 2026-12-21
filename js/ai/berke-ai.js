
function simpleLineDiff(before, after) {
    const a = String(before).split('\n');
    const b = String(after).split('\n');
    const max = Math.max(a.length, b.length);
    const lines = [];
    let changed = 0;
    for (let i = 0; i < max; i++) {
        const la = a[i], lb = b[i];
        if (la === lb) {
            if (la !== undefined) lines.push('  ' + la);
        } else {
            if (la !== undefined) { lines.push('- ' + la); changed++; }
            if (lb !== undefined) { lines.push('+ ' + lb); changed++; }
        }
    }
    if (!changed) return '(değişiklik yok — içerik zaten aynı)';
    return lines.join('\n');
}

        const BerkeAI = {
            name: 'BerkeAI',
            version: '7.0.0',
            mode: 'user',
            status: 'Aktif',
            apiKey: '',
            apiUrl: 'https://api.groq.com/openai/v1/chat/completions',
            model: 'openai/gpt-oss-20b',

            activeMode: 'ai',
            modes: {
                ai:    { label: 'BerkeAI',    icon: '🤖' },
                cli:   { label: 'Berke CLI',   icon: '⌨️' },
                agent: { label: 'Berke Agent', icon: '🧭' }
            },
            setMode: function(mode) {
                if (!this.modes[mode]) return false;
                this.activeMode = mode;
                localStorage.setItem('berkeos_active_mode', mode);
                const savedProvider = localStorage.getItem(mode === 'ai' ? 'berkeos_provider' : 'berkeos_provider_' + mode)
                    || this.provider;
                this.setProvider(savedProvider);
                if (typeof updateAIStatus === 'function') updateAIStatus();
                return true;
            },

            provider: 'groq',
            providers: {
                groq: {
                    label: 'Groq',
                    apiUrl: 'https://api.groq.com/openai/v1/chat/completions',
                    testUrl: 'https://api.groq.com/openai/v1/models',
                    defaultModel: 'openai/gpt-oss-20b',
                    models: [
                        { id: 'openai/gpt-oss-20b', label: 'GPT-OSS 20B (' + tl('l.berke_ai.fastest_cheapest') + ')', vision: false }
                    ]
                },
                gemini: {
                    label: 'Gemini',
                    apiUrl: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
                    testUrl: 'https://generativelanguage.googleapis.com/v1beta/openai/models',
                    defaultModel: 'gemini-3.5-flash',
                    models: [
                        { id: 'gemini-3.5-flash', label: 'Gemini 3.5 Flash', vision: true },
                        { id: 'gemini-3.6-flash', label: 'Gemini 3.6 Flash', vision: true }
                    ]
                },
                nvidia: {
                    label: 'NVIDIA NIM',
                    apiUrl: 'https://integrate.api.nvidia.com/v1/chat/completions',
                    testUrl: 'https://integrate.api.nvidia.com/v1/models',
                    modelsUrl: 'https://integrate.api.nvidia.com/v1/models',
                    defaultModel: 'meta/llama-3.3-70b-instruct',
                    dynamic: true,
                    models: [
                        { id: 'meta/llama-3.3-70b-instruct', label: 'Llama 3.3 70B Instruct', vision: false },
                        { id: 'meta/llama-3.1-8b-instruct', label: 'Llama 3.1 8B Instruct (Hızlı)', vision: false }
                    ]
                },
                huggingface: {
                    label: 'Hugging Face',
                    apiUrl: 'https://router.huggingface.co/v1/chat/completions',
                    testUrl: 'https://huggingface.co/api/whoami-v2',
                    modelsUrl: 'https://router.huggingface.co/v1/models',
                    defaultModel: 'meta-llama/Llama-3.3-70B-Instruct',
                    dynamic: true,
                    models: [
                        { id: 'meta-llama/Llama-3.3-70B-Instruct', label: 'Llama 3.3 70B Instruct', vision: false },
                        { id: 'Qwen/Qwen2.5-72B-Instruct', label: 'Qwen2.5 72B Instruct', vision: false }
                    ]
                },
                local: {
                    label: 'Yerel Model (BYOM)',
                    apiUrl: 'local://llm',
                    testUrl: '',
                    defaultModel: 'none',
                    local: true,
                    models: [
                        { id: 'none', label: '— Model yüklenmedi —', vision: false }
                    ]
                },
                openrouter: {
                    label: 'OpenRouter',
                    apiUrl: 'https://openrouter.ai/api/v1/chat/completions',
                    testUrl: 'https://openrouter.ai/api/v1/key',
                    modelsUrl: 'https://openrouter.ai/api/v1/models',
                    defaultModel: 'openrouter/free',
                    models: [
                        { id: 'openrouter/free', label: 'Otomatik (Ücretsiz Router)', vision: false }
                    ]
                },
                pollinations: {
                    label: 'Pollinations',
                    apiUrl: 'https://gen.pollinations.ai/v1/chat/completions',
                    testUrl: 'https://gen.pollinations.ai/account/key',
                    modelsUrl: 'https://gen.pollinations.ai/v1/models',
                    imageModelsUrl: 'https://gen.pollinations.ai/image/models',
                    defaultModel: 'openai-fast',
                    dynamic: true,
                    models: [
                        { id: 'openai-fast', label: 'openai-fast (metin)', vision: false },
                        { id: 'flux', label: '🖼️ flux (görsel)', vision: false, media: 'image' },
                        { id: 'zimage', label: '🖼️ zimage (görsel)', vision: false, media: 'image' }
                    ]
                }
            },

            setProvider: function(provider) {
                if (!this.providers[provider]) return false;
                this.provider = provider;
                this.apiUrl = this.providers[provider].apiUrl;
                const mode = this.activeMode || 'ai';
                localStorage.setItem(mode === 'ai' ? 'berkeos_provider' : 'berkeos_provider_' + mode, provider);
                if (provider === 'openrouter') this.loadOpenRouterModels();
                this.loadScannedModels(provider);
                this.loadDynamicModels(provider);

                const keys = ApiKeyManager.getAll(provider);
                const idx = keys.length ? Math.min(ApiKeyManager.getActiveIndex(provider), keys.length - 1) : 0;
                this.apiKey = keys[idx] || '';

                const modelKey = mode === 'ai' ? ('berkeos_model_' + provider) : ('berkeos_model_' + mode + '_' + provider);
                let savedModel = localStorage.getItem(modelKey);
                if (!savedModel && mode === 'ai' && provider === 'groq') {
                    savedModel = localStorage.getItem('berkeos_model');
                }
                const validIds = this.providers[provider].models.map(m => m.id);
                if (!savedModel || !validIds.includes(savedModel)) {
                    savedModel = this.providers[provider].defaultModel;
                }
                this.model = savedModel;

                if (typeof updateAIStatus === 'function') updateAIStatus();
                if (typeof updateApiStatusBadge === 'function') updateApiStatusBadge();
                return true;
            },

            _dynKey: function(p) { return 'berkeos_dynmodels_' + p; },
            loadDynamicModels: function(p) {
                const conf = this.providers[p];
                if (!conf || !conf.dynamic) return conf ? conf.models : [];
                try {
                    const saved = JSON.parse(localStorage.getItem(this._dynKey(p)) || 'null');
                    if (saved && Array.isArray(saved.models) && saved.models.length) {
                        if (!conf._base) conf._base = conf.models.slice();
                        const ids = new Set(); const merged = [];
                        conf._base.concat(saved.models).forEach(m => { if (m && m.id && !ids.has(m.id)) { ids.add(m.id); merged.push(m); } });
                        conf.models = merged;
                    }
                } catch (e) {}
                return conf.models;
            },
            getDynamicInfo: function(p) { try { return JSON.parse(localStorage.getItem(this._dynKey(p)) || 'null'); } catch (e) { return null; } },
            refreshProviderModels: async function(p) {
                const conf = this.providers[p];
                if (!conf || !conf.dynamic) return { success: false, error: 'not dynamic' };
                await ApiKeyManager.init(p);
                const keys = ApiKeyManager.getAll(p);
                if (!keys.length) return { success: false, error: 'API_KEY_MISSING' };
                if (p === 'pollinations') return this._refreshPollinationsModels(conf, keys[Math.min(ApiKeyManager.getActiveIndex(p), keys.length - 1)]);
                try {
                    const res = await fetch(conf.modelsUrl, { headers: { 'Authorization': 'Bearer ' + keys[Math.min(ApiKeyManager.getActiveIndex(p), keys.length - 1)] } });
                    if (!res.ok) return { success: false, error: 'HTTP ' + res.status };
                    const data = await res.json();
                    const arr = Array.isArray(data) ? data : (data.data || []);
                    const models = arr.map(m => {
                        const id = m && (m.id || m.model); if (!id) return null;
                        const arch = m.architecture || {};
                        const mods = (arch.input_modalities || []).concat(m.modalities || []);
                        return { id: String(id), label: String(id), vision: /vl|vision|llava|pixtral|gemma-3|llama-3\.2-\d+b-vision|image/i.test(String(id)) || mods.includes('image') };
                    }).filter(Boolean).sort((a, b) => a.id.localeCompare(b.id)).slice(0, 400);
                    if (!models.length) return { success: false, error: 'empty' };
                    localStorage.setItem(this._dynKey(p), JSON.stringify({ ts: Date.now(), models }));
                    this.loadDynamicModels(p);
                    if (typeof updateAIStatus === 'function') updateAIStatus();
                    return { success: true, count: models.length };
                } catch (e) { return { success: false, error: (e && e.message) || 'network' }; }
            },

            _refreshPollinationsModels: async function(conf, key) {
                const hdr = { 'Authorization': 'Bearer ' + key };
                const AUDIO = /whisper|transcri|tts|eleven|lyria|audio|voice|music|scribe|kokoro|suno/i;
                const list = (d) => Array.isArray(d) ? d : (d && (d.data || d.models)) || [];
                try {
                    const [rt, ri] = await Promise.all([
                        fetch(conf.modelsUrl, { headers: hdr }),
                        fetch(conf.imageModelsUrl, { headers: hdr }).catch(() => null)
                    ]);
                    if (rt.status === 401 || rt.status === 403) return { success: false, error: 'HTTP ' + rt.status };
                    const textArr = rt.ok ? list(await rt.json()) : [];
                    let imgArr = [];
                    if (ri && ri.ok) { try { imgArr = list(await ri.json()); } catch (e) {} }
                    const idOf = (m) => (typeof m === 'string') ? m : (m && (m.id || m.name || m.model));
                    const isVideo = (m) => !!(m && typeof m === 'object' && (m.video_capabilities || (m.output_modalities || []).includes('video')));
                    const seen = new Set(); const out = [];
                    const imageIds = new Set();
                    imgArr.forEach(m => { const id = idOf(m); if (id && !isVideo(m) && !AUDIO.test(String(id))) imageIds.add(String(id)); });
                    textArr.forEach(m => {
                        const id = idOf(m); if (!id) return; const sid = String(id);
                        if (seen.has(sid) || AUDIO.test(sid) || isVideo(m)) return;
                        const outs = (m && m.output_modalities) || [];
                        if (outs.length && !outs.includes('text') && !outs.includes('image')) return;
                        const isImg = imageIds.has(sid) || (outs.includes('image') && !outs.includes('text'));
                        const ins = (m && m.input_modalities) || [];
                        seen.add(sid);
                        out.push(isImg ? { id: sid, label: '🖼️ ' + sid + ' (görsel)', vision: false, media: 'image' }
                                       : { id: sid, label: sid, vision: ins.includes('image') || /vision|vl\b/i.test(sid) });
                    });
                    imageIds.forEach(sid => { if (!seen.has(sid)) { seen.add(sid); out.push({ id: sid, label: '🖼️ ' + sid + ' (görsel)', vision: false, media: 'image' }); } });
                    out.sort((a, b) => (a.media ? 1 : 0) - (b.media ? 1 : 0) || a.id.localeCompare(b.id));
                    if (!out.length) return { success: false, error: 'empty' };
                    localStorage.setItem(this._dynKey('pollinations'), JSON.stringify({ ts: Date.now(), models: out.slice(0, 400) }));
                    this.loadDynamicModels('pollinations');
                    if (typeof updateAIStatus === 'function') updateAIStatus();
                    return { success: true, count: out.length, images: out.filter(m => m.media).length };
                } catch (e) { return { success: false, error: (e && e.message) || 'network' }; }
            },
            isMediaModel: function(modelId) {
                if (this.provider !== 'pollinations') return false;
                const id = modelId || this.model;
                const m = (this.providers.pollinations.models || []).find(x => x.id === id);
                return !!(m && m.media);
            },

            modelStorageKey: function(mode, provider) {
                mode = mode || this.activeMode || 'ai';
                provider = provider || this.provider;
                return mode === 'ai' ? ('berkeos_model_' + provider) : ('berkeos_model_' + mode + '_' + provider);
            },
            setModel: function(modelId) {
                this.model = modelId;
                localStorage.setItem(this.modelStorageKey(), modelId);
                if (this.activeMode === 'ai' && this.provider === 'groq') {
                    localStorage.setItem('berkeos_model', modelId);
                }
            },

            penaltyFields: function() {
                if (this.provider === 'gemini' || this.provider === 'nvidia' || this.provider === 'huggingface' || this.provider === 'local' || this.provider === 'pollinations') return {};
                return { frequency_penalty: this.frequencyPenalty, presence_penalty: this.presencePenalty };
            },

            extractErrorMessage: function(err) {
                if (!err) return 'Bilinmeyen hata';
                if (Array.isArray(err)) err = err[0] || {};
                const msg = err.error?.message || err.message || err.error?.status;
                if (msg) return msg;
                try { return JSON.stringify(err).slice(0, 300); } catch (e) { return 'Bilinmeyen hata'; }
            },

            _orModelsKey: function() {
                return (typeof SystemUsers !== 'undefined') ? SystemUsers.key('berkeos_openrouter_models') : 'berkeos_openrouter_models';
            },

            getOpenRouterScan: function() {
                try {
                    const raw = JSON.parse(localStorage.getItem(this._orModelsKey()) || 'null');
                    if (raw && Array.isArray(raw.models)) return raw;
                } catch (e) {  }
                return null;
            },

            loadOpenRouterModels: function() {
                const conf = this.providers.openrouter;
                const auto = { id: conf.defaultModel, label: 'Otomatik (Ücretsiz Router)', vision: false };
                const scan = this.getOpenRouterScan();
                conf.models = [auto].concat(scan
                    ? scan.models.map(m => ({ id: m.id, label: m.label, vision: !!m.vision }))
                    : []);
                return conf.models;
            },

            openRouterHeaders: function(key) {
                const h = {
                    'Authorization': `Bearer ${key}`,
                    'Content-Type': 'application/json',
                    'X-Title': 'BerkeOS'
                };
                try { if (/^https?:$/.test(location.protocol)) h['HTTP-Referer'] = location.origin; } catch (e) {  }
                return h;
            },

            scanOpenRouterModels: async function(opts = {}) {
                const liveTest = opts.liveTest !== false;
                const onProgress = typeof opts.onProgress === 'function' ? opts.onProgress : function() {};
                const conf = this.providers.openrouter;
                const keys = ApiKeyManager.getAll('openrouter');

                if (typeof Firewall !== 'undefined' && Firewall.isBlocked('assistant')) {
                    return { success: false, message: 'Güvenlik Duvarı ayarlarından BerkeAI için ağ erişimi kapalı.' };
                }
                if (!keys.length) {
                    return { success: false, message: 'Önce en az bir OpenRouter API anahtarı girip kaydet.' };
                }

                onProgress({ phase: 'list' });
                let listData = null;
                let lastStatus = 0;
                for (const k of keys) {
                    try {
                        const r = await fetch(conf.modelsUrl, { headers: this.openRouterHeaders(k) });
                        lastStatus = r.status;
                        if (r.ok) { listData = await r.json(); break; }
                    } catch (e) {
                        return { success: false, message: 'Bağlantı hatası: ' + e.message };
                    }
                }
                if (!listData) {
                    return { success: false, message: `Model listesi alınamadı (HTTP ${lastStatus}).` };
                }

                const all = Array.isArray(listData.data) ? listData.data : [];
                const isFree = m => m && m.id && m.id !== conf.defaultModel &&
                    (m.id.endsWith(':free') || (m.pricing && Number(m.pricing.prompt) === 0 && Number(m.pricing.completion) === 0));
                const textOut = m => !Array.isArray(m.architecture && m.architecture.output_modalities) ||
                    m.architecture.output_modalities.includes('text');
                const hasTools = m => !Array.isArray(m.supported_parameters) || m.supported_parameters.includes('tools');

                const free = all.filter(isFree).filter(textOut);
                const candidates = free.filter(hasTools)
                    .sort((a, b) => (a.name || a.id).localeCompare(b.name || b.id));
                const skippedNoTools = free.length - candidates.length;

                const toEntry = m => ({
                    id: m.id,
                    label: `${m.name || m.id} [${m.context_length ? Math.round(m.context_length / 1000) + 'K' : '?'}]`,
                    vision: !!(m.architecture && Array.isArray(m.architecture.input_modalities) && m.architecture.input_modalities.includes('image')),
                    ctx: m.context_length || 0
                });

                if (!candidates.length) {
                    return { success: false, message: 'Uygun ücretsiz model bulunamadı.' };
                }

                const working = [];
                const busy = [];
                let dead = 0;

                if (!liveTest) {
                    candidates.forEach(m => working.push(toEntry(m)));
                } else {
                    const total = candidates.length;
                    const badKeys = new Set();
                    const sleep = ms => new Promise(r => setTimeout(r, ms));
                    const gap = Math.ceil(60000 / (18 * keys.length));
                    let lastStart = 0, keyCounter = 0, next = 0, done = 0, authFailed = false;

                    const pingOne = async (m) => {
                        for (let round = 0; round < 2; round++) {
                            const usable = keys.filter(k => !badKeys.has(k));
                            if (!usable.length) { authFailed = true; return 'auth'; }
                            let sawRateLimit = false;
                            for (let a = 0; a < usable.length; a++) {
                                const key = usable[(keyCounter++) % usable.length];
                                const ctrl = new AbortController();
                                const timer = setTimeout(() => ctrl.abort(), 25000);
                                try {
                                    const r = await fetch(conf.apiUrl, {
                                        method: 'POST',
                                        headers: this.openRouterHeaders(key),
                                        body: JSON.stringify({ model: m.id, messages: [{ role: 'user', content: 'Merhaba' }], max_tokens: 16 }),
                                        signal: ctrl.signal
                                    });
                                    clearTimeout(timer);
                                    if (r.status === 429) { sawRateLimit = true; continue; }
                                    if (r.status === 401) { badKeys.add(key); continue; }
                                    if (!r.ok) return 'dead';
                                    let d = null;
                                    try { d = await r.json(); } catch (e) { return 'dead'; }
                                    if (d && d.error) return (d.error.code === 429 ? 'busy' : 'dead');
                                    return (d && d.choices && d.choices[0]) ? 'ok' : 'dead';
                                } catch (e) {
                                    clearTimeout(timer);
                                    return 'dead';
                                }
                            }
                            if (!sawRateLimit) continue;
                            if (round === 0) await sleep(6000);
                        }
                        return 'busy';
                    };

                    const worker = async () => {
                        while (next < total && !authFailed) {
                            const m = candidates[next++];
                            const now = Date.now();
                            const slot = Math.max(now, lastStart + gap);
                            lastStart = slot;
                            if (slot > now) await sleep(slot - now);
                            const res = await pingOne(m);
                            if (res === 'ok') working.push(toEntry(m));
                            else if (res === 'busy') { const e = toEntry(m); e.label += ' ⏳'; busy.push(e); }
                            else if (res === 'dead') dead++;
                            done++;
                            onProgress({ phase: 'test', done, total, working: working.length, busy: busy.length, current: m.name || m.id });
                        }
                    };

                    await Promise.all([worker(), worker(), worker()]);

                    if (authFailed) {
                        return { success: false, message: 'API anahtar(lar)ı geçersiz (401). Anahtarı kontrol edip tekrar dene.' };
                    }
                }

                if (!working.length && !busy.length) {
                    return { success: false, message: 'Hiçbir model cevap vermedi. Biraz sonra tekrar tara.' };
                }

                const models = working.concat(busy);
                try {
                    localStorage.setItem(this._orModelsKey(), JSON.stringify({
                        ts: Date.now(), live: liveTest, skippedNoTools, dead, models
                    }));
                } catch (e) {  }
                this.loadOpenRouterModels();

                if (this.provider === 'openrouter' && !this.providers.openrouter.models.some(m => m.id === this.model)) {
                    this.model = conf.defaultModel;
                    localStorage.setItem('berkeos_model_openrouter', this.model);
                }
                if (typeof updateAIStatus === 'function') updateAIStatus();

                return { success: true, live: liveTest, working: working.length, busy: busy.length, dead, skippedNoTools, total: candidates.length };
            },


            _scanKey: function(p) {
                const k = 'berkeos_scanmodels_' + p;
                return (typeof SystemUsers !== 'undefined') ? SystemUsers.key(k) : k;
            },
            getProviderScan: function(p) {
                try {
                    const raw = JSON.parse(localStorage.getItem(this._scanKey(p)) || 'null');
                    if (raw && Array.isArray(raw.models) && raw.models.length) return raw;
                } catch (e) {  }
                return null;
            },
            loadScannedModels: function(p) {
                const conf = this.providers[p];
                if (!conf || (p !== 'groq' && p !== 'gemini')) return conf ? conf.models : [];
                if (!conf._base) { conf._base = conf.models.slice(); conf._origDefault = conf.defaultModel; }
                const scan = this.getProviderScan(p);
                if (!scan) { conf.models = conf._base.slice(); conf.defaultModel = conf._origDefault; return conf.models; }
                conf.models = scan.models.map(m => ({ id: m.id, label: m.label, vision: !!m.vision }));
                conf.defaultModel = conf.models.some(m => m.id === conf._origDefault) ? conf._origDefault : (scan.defaultModel || conf.models[0].id);
                return conf.models;
            },

            _scanTr: function(key, fb, vars) {
                try { if (typeof t === 'function') return t(key, fb, vars); } catch (e) {}
                let str = fb || key;
                if (vars) Object.keys(vars).forEach(k => { str = str.replace(new RegExp('\\{' + k + '\\}', 'g'), vars[k]); });
                return str;
            },

            scanProviderModels: async function(p, opts = {}) {
                const conf = this.providers[p];
                if (!conf || (p !== 'groq' && p !== 'gemini')) return { success: false, message: 'Bu sağlayıcı için tarama yok.' };
                const T = (k, fb, v) => this._scanTr(k, fb, v);
                const liveTest = opts.liveTest !== false;
                const onProgress = typeof opts.onProgress === 'function' ? opts.onProgress : function() {};
                if (!conf._base) { conf._base = conf.models.slice(); conf._origDefault = conf.defaultModel; }

                await ApiKeyManager.init(p);
                const keys = ApiKeyManager.getAll(p);
                if (typeof Firewall !== 'undefined' && Firewall.isBlocked('assistant')) {
                    return { success: false, message: T('scan.fw_blocked', 'Güvenlik Duvarı ayarlarından BerkeAI için ağ erişimi kapalı.') };
                }
                if (!keys.length) {
                    return { success: false, message: T('scan.need_key', 'Önce en az bir {provider} API anahtarı girip kaydet.', { provider: conf.label }) };
                }

                const isGemini = p === 'gemini';
                const listHeaders = (k) => isGemini ? { 'x-goog-api-key': k } : { 'Authorization': 'Bearer ' + k };
                const chatHeaders = (k) => Object.assign({ 'Content-Type': 'application/json' }, isGemini ? { 'Authorization': 'Bearer ' + k } : listHeaders(k));

                onProgress({ phase: 'list' });
                const raw = [];
                let lastStatus = 0, ok = false;
                for (const k of keys) {
                    try {
                        raw.length = 0;
                        if (isGemini) {
                            let token = '', pages = 0;
                            do {
                                const url = 'https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000' + (token ? '&pageToken=' + encodeURIComponent(token) : '');
                                const r = await fetch(url, { headers: listHeaders(k) });
                                lastStatus = r.status;
                                if (!r.ok) { token = ''; ok = false; break; }
                                const d = await r.json();
                                (d.models || []).forEach(m => raw.push(m));
                                token = d.nextPageToken || ''; ok = true; pages++;
                            } while (token && pages < 6);
                        } else {
                            const r = await fetch('https://api.groq.com/openai/v1/models', { headers: listHeaders(k) });
                            lastStatus = r.status;
                            if (r.ok) { const d = await r.json(); (d.data || []).forEach(m => raw.push(m)); ok = true; }
                        }
                        if (ok) break;
                    } catch (e) {
                        return { success: false, message: T('scan.conn_error', 'Bağlantı hatası: {msg}', { msg: e.message }) };
                    }
                }
                if (!ok) return { success: false, message: T('scan.list_failed', 'Model listesi alınamadı (HTTP {status}).', { status: lastStatus }) };

                const NOT_CHAT = isGemini
                    ? /embedding|imagen|veo|tts|image|live|audio|aqa|robotics|computer-use|learnlm|gemma|deep-research|lyria/i
                    : /whisper|tts|orpheus|playai|guard|safeguard|embed|transcri|speech/i;
                const entries = [];
                raw.forEach(m => {
                    const id = String(isGemini ? (m.name || '').replace(/^models\//, '') : (m.id || ''));
                    if (!id || NOT_CHAT.test(id)) return;
                    if (isGemini && !(m.supportedGenerationMethods || []).includes('generateContent')) return;
                    if (!isGemini && m.active === false) return;
                    const ctx = isGemini ? (m.inputTokenLimit || 0) : (m.context_window || 0);
                    const base = isGemini ? (m.displayName || id) : id;
                    entries.push({
                        id,
                        label: base + (ctx ? ' [' + (ctx >= 1000000 ? (ctx / 1000000).toFixed(1).replace(/\.0$/, '') + 'M' : Math.round(ctx / 1000) + 'K') + ']' : ''),
                        vision: isGemini ? true : /vision|scout|maverick|llava|\bvl\b|-vl-/i.test(id),
                        ctx
                    });
                });
                const seen = new Set();
                const candidates = entries.filter(e => (seen.has(e.id) ? false : (seen.add(e.id), true)))
                    .sort((a, b) => a.id.localeCompare(b.id));
                if (!candidates.length) return { success: false, message: T('scan.none_found', 'Uygun model bulunamadı.') };

                const working = [], busy = [];
                let dead = 0;
                if (!liveTest) {
                    candidates.forEach(m => working.push(m));
                } else {
                    const total = candidates.length;
                    const badKeys = new Set();
                    const sleep = ms => new Promise(r => setTimeout(r, ms));
                    const gap = Math.ceil(60000 / ((isGemini ? 10 : 20) * keys.length));
                    let lastStart = 0, keyCounter = 0, next = 0, done = 0, authFailed = false;
                    const tool = [{ type: 'function', function: { name: 'noop', description: 'does nothing', parameters: { type: 'object', properties: {} } } }];

                    const pingOne = async (m) => {
                        for (let round = 0; round < 2; round++) {
                            const usable = keys.filter(k => !badKeys.has(k));
                            if (!usable.length) { authFailed = true; return 'auth'; }
                            let sawLimit = false;
                            for (let a = 0; a < usable.length; a++) {
                                const key = usable[(keyCounter++) % usable.length];
                                const ctrl = new AbortController();
                                const timer = setTimeout(() => ctrl.abort(), 25000);
                                try {
                                    const r = await fetch(conf.apiUrl, {
                                        method: 'POST', headers: chatHeaders(key), signal: ctrl.signal,
                                        body: JSON.stringify({ model: m.id, messages: [{ role: 'user', content: 'Merhaba' }], max_tokens: 24, tools: tool })
                                    });
                                    clearTimeout(timer);
                                    if (r.status === 429) { sawLimit = true; continue; }
                                    if (r.status === 401 || r.status === 403) { badKeys.add(key); continue; }
                                    if (r.status >= 500) return 'busy';
                                    if (!r.ok) {
                                        let txt = ''; try { txt = await r.text(); } catch (e) {}
                                        if (/api key|api_key|invalid.?key/i.test(txt) && !/model/i.test(txt)) { badKeys.add(key); continue; }
                                        return 'dead';
                                    }
                                    let d = null;
                                    try { d = await r.json(); } catch (e) { return 'dead'; }
                                    if (d && d.error) return (d.error.code === 429 ? 'busy' : 'dead');
                                    return (d && d.choices && d.choices[0]) ? 'ok' : 'dead';
                                } catch (e) {
                                    clearTimeout(timer);
                                    return 'dead';
                                }
                            }
                            if (!sawLimit) continue;
                            if (round === 0) await sleep(6000);
                        }
                        return 'busy';
                    };

                    const worker = async () => {
                        while (next < total && !authFailed) {
                            const m = candidates[next++];
                            const now = Date.now();
                            const slot = Math.max(now, lastStart + gap);
                            lastStart = slot;
                            if (slot > now) await sleep(slot - now);
                            const res = await pingOne(m);
                            if (res === 'ok') working.push(m);
                            else if (res === 'busy') busy.push(Object.assign({}, m, { label: m.label + ' ⏳' }));
                            else if (res === 'dead') dead++;
                            done++;
                            onProgress({ phase: 'test', done, total, working: working.length, busy: busy.length, current: m.id });
                        }
                    };
                    await Promise.all([worker(), worker()]);
                    if (authFailed) return { success: false, message: T('scan.auth_failed', 'API anahtar(lar)ı geçersiz. Anahtarı kontrol edip tekrar dene.') };
                }

                if (!working.length && !busy.length) {
                    return { success: false, message: T('scan.all_dead', 'Hiçbir model cevap vermedi. Biraz sonra tekrar tara.') };
                }

                const models = working.concat(busy).sort((a, b) => a.id.localeCompare(b.id));
                const pref = models.find(m => m.id === conf._origDefault)
                    || (isGemini ? models.find(m => /flash/i.test(m.id) && !/lite/i.test(m.id)) : null) || models[0];
                try {
                    localStorage.setItem(this._scanKey(p), JSON.stringify({
                        ts: Date.now(), live: liveTest, dead, defaultModel: pref.id,
                        models: models.map(m => ({ id: m.id, label: m.label, vision: !!m.vision }))
                    }));
                } catch (e) {  }
                this.loadScannedModels(p);
                if (this.provider === p && !conf.models.some(m => m.id === this.model)) {
                    this.model = conf.defaultModel;
                    try { localStorage.setItem(this.modelStorageKey(), this.model); } catch (e) {}
                }
                if (typeof updateAIStatus === 'function') updateAIStatus();
                return { success: true, live: liveTest, working: working.length, busy: busy.length, dead, total: candidates.length };
            },

            maxTokens: 2048,
            temperature: 0.7,
            topP: 0.9,
            frequencyPenalty: 0.5,
            presencePenalty: 0.5,
            conversationHistory: [],
            totalTokensUsed: 0,
            totalCost: 0,
            tokensByProvider: {},
            costByProvider: {},
            streaming: false,
            rootSession: null,
            lastActions: [],

            planMode: (localStorage.getItem('berkeos_plan_mode') === 'true'),
            pendingPlan: null,

            togglePlanMode: function() {
                this.planMode = !this.planMode;
                localStorage.setItem('berkeos_plan_mode', this.planMode);
                return this.planMode;
            },

            describeToolCall: function(name, args) {
                const a = args || {};
                const map = {
                    open_app: `📱 Uygulama aç: ${a.appId}`,
                    close_app: `📱 Uygulama kapat: ${a.appId}`,
                    close_all_apps: `📱 Tüm pencereleri kapat`,
                    set_theme: `🎨 Temayı değiştir: ${a.theme}`,
                    toggle_dnd: `🔕 Rahatsız Etmeyin: ${a.enabled ? 'aç' : 'kapat'}`,
                    start_focus: `⏱️ Odak oturumu başlat: ${a.minutes || 25} dk`,
                    set_sound_theme: `🔔 Ses teması: ${a.theme}`,
                    run_macro: `🎬 Makro çalıştır: ${a.name}`,
                    get_system_info: `ℹ️ Sistem bilgisini oku`,
                    send_notification: `🔔 Bildirim gönder: "${a.title || ''}"`,
                    list_directory: `📁 Klasörü listele: ${a.path || '(mevcut)'}`,
                    read_file: `📄 Dosyayı oku: ${a.name}`,
                    search_files: `🔍 Dosya ara: "${a.query}"`,
                    create_file: `📝 Dosya oluştur: ${a.name}`,
                    write_file: `✏️ Dosyayı değiştir: ${a.name}`,
                    delete_file: `🗑️ Çöp kutusuna taşı: ${a.name}`,
                    web_search: `🌐 Web'de ara: "${a.query}"`,
                    system_action: `⚡ Sistem eylemi: ${a.action}`,
                    create_user: `👤 Kullanıcı oluştur: ${a.username}`,
                    delete_user: `👤 Kullanıcı sil: ${a.username}`,
                    list_users: `👥 Kullanıcıları listele`,
                    run_terminal_command: `⌨️ Terminal komutu çalıştır: ${a.command}`,
                    preview_file_edit: `👁️ Değişiklik önizle: ${a.name}`,
                    copy_path: `📋 Kopyala: ${a.source} → ${a.dest}`,
                    move_path: `📦 Taşı: ${a.source} → ${a.dest}`,
                    make_directory: `📁 Klasör oluştur: ${a.name}`,
                    get_editor_context: `🧠 Açık editör içeriğini oku`,
                    open_in_editor: `📝 Editörde aç: ${a.name}`,
                    get_task_status: `📋 Görev durumunu oku`,
                    rollback_task: `↩️ Görevi geri al (dosya değişiklikleri geri alınır)`,
                    get_editor_selection: `🖱️ Editördeki seçimi oku`,
                    get_editor_cursor: `🖱️ Editördeki imleç konumunu oku`,
                    insert_editor_text: `⌨️ İmleç konumuna metin ekle`,
                    replace_editor_selection: `✏️ Seçili metni değiştir`,
                    replace_editor_range: `✏️ Belge aralığını değiştir: [${a.from},${a.to})`,
                    apply_editor_patch: `🧩 ${Array.isArray(a.changes) ? a.changes.length : '?'} parçalı düzenleme uygula`,
                    set_editor_content: `📝 Sekmenin tüm içeriğini değiştir`,
                    save_editor_file: `💾 Editör sekmesini kaydet`,
                    focus_editor: `🎯 Editöre odaklan`,
                    verify_file: `✅ Doğrula: ${a.name || '(aktif editör dosyası)'}`,
                    cancel_task: `⏹️ Görevi iptal et`
                };
                return map[name] || `⚙️ ${name}(${JSON.stringify(a)})`;
            },

            proposePlan: async function(promptText, attachment = null) {
                if (typeof Firewall !== 'undefined' && Firewall.isBlocked('assistant')) {
                    return { success: false, error: 'FIREWALL_BLOCKED', title: '🛡️ Engellendi', message: 'Güvenlik Duvarı ayarlarından BerkeAI için ağ erişimi kapalı.' };
                }
                if (!this.apiKey || this.apiKey.trim() === '') {
                    return { success: false, error: 'API_KEY_MISSING', title: t('ai.key_missing_title', 'API Anahtarı Eksik'), message: t('ai.key_missing_msg', 'Ayarlar > API Anahtarı bölümünden API anahtarınızı ekleyin.') };
                }

                let userContent = promptText;
                if (attachment) {
                    if (attachment.kind === 'image') {
                        if (this.modelSupportsVision()) {
                            userContent = [
                                { type: 'text', text: promptText || `Bu görseli incele: ${attachment.name}` },
                                { type: 'image_url', image_url: { url: attachment.dataUrl } }
                            ];
                        } else {
                            userContent = `${promptText}\n\n⚠️ [Ek: "${attachment.name}" bir görsel ama aktif model görsel giriş desteklemiyor.]`;
                        }
                    } else if (attachment.kind === 'text') {
                        const clipped = attachment.text.length > 8000 ? attachment.text.slice(0, 8000) + '\n...[kesildi]' : attachment.text;
                        userContent = `${promptText}\n\n📎 Ek dosya: ${attachment.name}\n\`\`\`\n${clipped}\n\`\`\``;
                    }
                }

                this.conversationHistory.push({ role: 'user', content: userContent });
                if (this.activeMode === 'agent' && typeof BerkeAgent !== 'undefined') BerkeAgent.startTask(userContent);
                const maxHistory = parseInt(localStorage.getItem('berkeos_max_history')) || 20;
                const systemMessage = this.buildSystemMessage({}) +
                    '\n- PLAN MODU AÇIK: Eğer bir işlem yapman gerekiyorsa, kullanıcı onaylamadan hiçbir tool çalıştırılmayacak; istersen birden fazla tool çağrısı önerebilirsin, hepsi tek planda onaya sunulacak.' +
                    (typeof AIContext !== 'undefined' ? AIContext.buildRelevanceHint(promptText) : '');
                const messages = [
                    { role: 'system', content: systemMessage },
                    ...this.conversationHistory.slice(-maxHistory)
                ];

                try {
                    const response = await this.fetchGroqWithRotation({
                        model: this.model,
                        messages,
                        max_tokens: this.maxTokens,
                        temperature: this.temperature,
                        top_p: this.topP,
                        ...this.penaltyFields(),
                        tools: this.getToolDefinitions(),
                        tool_choice: 'auto',
                        stream: false
                    });

                    if (!response.ok) {
                        let errorMsg = '';
                        try { const err = await response.json(); errorMsg = this.extractErrorMessage(err); }
                        catch (e) { errorMsg = response.statusText || 'Bağlantı hatası'; }
                        this.conversationHistory.pop();
                        return { success: false, error: 'API_ERROR', title: `❌ API Hatası (${response.status})`, message: errorMsg };
                    }

                    const data = await response.json();
                    if (data.usage) this.logTokenUsage(data.usage);
                    const choice = data.choices[0]?.message;
                    const toolCalls = choice?.tool_calls || null;

                    if (toolCalls && toolCalls.length > 0) {
                        const steps = toolCalls.map(call => {
                            let args = {};
                            try { args = JSON.parse(call.function.arguments || '{}'); } catch (e) {}
                            return { name: call.function.name, args, label: this.describeToolCall(call.function.name, args) };
                        });
                        this.pendingPlan = { messages, toolCalls, assistantContent: choice.content || null };
                        if (this.activeMode === 'agent' && typeof BerkeAgent !== 'undefined') BerkeAgent.setPlan(steps);
                        return { success: true, planPending: true, steps };
                    }

                    const reply = choice?.content || '';
                    this.conversationHistory.push({ role: 'assistant', content: reply });
                    if (this.activeMode === 'agent' && typeof BerkeAgent !== 'undefined') this._finishAgentTask(reply);
                    return { success: true, planPending: false, reply };

                } catch (error) {
                    this.conversationHistory.pop();
                    return { success: false, error: 'NETWORK_ERROR', title: '🌐 Bağlantı Hatası', message: error.message || 'İnternet bağlantınızı kontrol edin.' };
                }
            },

            executePendingPlan: async function() {
                const plan = this.pendingPlan;
                if (!plan) return { success: false, title: '❌ Plan yok', message: 'Onaylanacak bekleyen bir plan bulunamadı.' };
                this.pendingPlan = null;
                if (this.activeMode === 'agent' && typeof BerkeAgent !== 'undefined') BerkeAgent.beginExecution();

                const messages = plan.messages;
                messages.push({ role: 'assistant', content: plan.assistantContent, tool_calls: plan.toolCalls });

                const executedActions = [];
                for (const call of plan.toolCalls) {
                    if (this.activeMode === 'agent' && typeof BerkeAgent !== 'undefined' && BerkeAgent.isCancelled()) {
                        break;
                    }
                    let args = {};
                    try { args = JSON.parse(call.function.arguments || '{}'); } catch (e) {}
                    const result = await this.runTool(call.function.name, args);
                    executedActions.push({ name: call.function.name, args, result });
                    const forModel = (typeof AITokenManager !== 'undefined') ? AITokenManager.compressForModel(call.function.name, args, result) : result;
                    messages.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(forModel) });
                }

                let reply = '';
                let safety = 0;
                try {
                    while (safety++ < 4) {
                        const response = await this.fetchGroqWithRotation({
                            model: this.model,
                            messages,
                            max_tokens: this.maxTokens,
                            temperature: this.temperature,
                            top_p: this.topP,
                            ...this.penaltyFields(),
                            tools: this.getToolDefinitions(),
                            tool_choice: 'auto',
                            stream: false
                        });
                        if (!response.ok) {
                            let errorMsg = '';
                            try { const err = await response.json(); errorMsg = this.extractErrorMessage(err); }
                            catch (e) { errorMsg = response.statusText || 'Bağlantı hatası'; }
                            return { success: false, title: `❌ API Hatası (${response.status})`, message: errorMsg, actions: executedActions };
                        }
                        const data = await response.json();
                        if (data.usage) this.logTokenUsage(data.usage);
                        const choice = data.choices[0]?.message;
                        const toolCalls = choice?.tool_calls || null;

                        if (toolCalls && toolCalls.length > 0) {
                            messages.push({ role: 'assistant', content: choice.content || null, tool_calls: toolCalls });
                            for (const call of toolCalls) {
                                if (this.activeMode === 'agent' && typeof BerkeAgent !== 'undefined' && BerkeAgent.isCancelled()) break;
                                let args = {};
                                try { args = JSON.parse(call.function.arguments || '{}'); } catch (e) {}
                                const result = await this.runTool(call.function.name, args);
                                executedActions.push({ name: call.function.name, args, result });
                                const forModel = (typeof AITokenManager !== 'undefined') ? AITokenManager.compressForModel(call.function.name, args, result) : result;
                                messages.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(forModel) });
                            }
                            continue;
                        }
                        reply = choice?.content || '';
                        break;
                    }
                } catch (error) {
                    if (this.activeMode === 'agent' && typeof BerkeAgent !== 'undefined') BerkeAgent.fail(error.message || 'Bağlantı hatası');
                    return { success: false, title: '🌐 Bağlantı Hatası', message: error.message || 'İnternet bağlantınızı kontrol edin.', actions: executedActions };
                }

                this.conversationHistory.push({ role: 'assistant', content: reply });
                this.lastActions = executedActions;
                if (this.activeMode === 'agent' && typeof BerkeAgent !== 'undefined') this._finishAgentTask(reply);
                return { success: true, reply, actions: executedActions };
            },

            cancelPendingPlan: function() {
                if (this.conversationHistory.length && this.conversationHistory[this.conversationHistory.length - 1].role === 'user') {
                    this.conversationHistory.pop();
                }
                this.pendingPlan = null;
            },

            getToolDefinitions: function() {
                const isRoot = this.mode === 'root';

                const userTools = [
                    {
                        type: 'function',
                        function: {
                            name: 'open_app',
                            description: 'Uygulama açar.',
                            parameters: {
                                type: 'object',
                                properties: {
                                    appId: { type: 'string', enum: BerkeDW.apps.map(a => a.id) }
                                },
                                required: ['appId']
                            }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'close_app',
                            description: 'Açık uygulama penceresini kapatır.',
                            parameters: {
                                type: 'object',
                                properties: {
                                    appId: { type: 'string', enum: BerkeDW.apps.map(a => a.id) }
                                },
                                required: ['appId']
                            }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'set_theme',
                            description: 'Masaüstü temasını değiştirir.',
                            parameters: {
                                type: 'object',
                                properties: {
                                    theme: { type: 'string', enum: ['dark', 'light', 'sunset', 'ocean'] }
                                },
                                required: ['theme']
                            }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'toggle_dnd',
                            description: 'Rahatsız Etmeyin modunu açar veya kapatır.',
                            parameters: { type: 'object', properties: { enabled: { type: 'boolean' } }, required: ['enabled'] }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'start_focus',
                            description: 'Odak oturumu (pomodoro) başlatır.',
                            parameters: { type: 'object', properties: { minutes: { type: 'number', description: '5-180 arası dakika' } }, required: ['minutes'] }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'set_sound_theme',
                            description: 'Sistem ses temasını değiştirir.',
                            parameters: { type: 'object', properties: { theme: { type: 'string', enum: ['off', 'berke', 'retro', 'soft', 'glass'] } }, required: ['theme'] }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'run_macro',
                            description: 'Kullanıcının kaydettiği bir makroyu adıyla çalıştırır (uygulama aç/kapat sırası).',
                            parameters: { type: 'object', properties: { name: { type: 'string' } }, required: ['name'] }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'get_system_info',
                            description: 'Donanım/sistem bilgisini döndürür (salt okunur).',
                            parameters: { type: 'object', properties: {} }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'send_notification',
                            description: 'Ekrana bildirim gösterir.',
                            parameters: {
                                type: 'object',
                                properties: {
                                    title: { type: 'string' },
                                    message: { type: 'string' }
                                },
                                required: ['title', 'message']
                            }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'list_directory',
                            description: 'Klasör içeriğini listeler.',
                            parameters: {
                                type: 'object',
                                properties: {
                                    path: { type: 'string', description: "Boşsa mevcut klasör." }
                                }
                            }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'read_file',
                            description: 'Mevcut klasördeki dosyayı okur.',
                            parameters: {
                                type: 'object',
                                properties: { name: { type: 'string' } },
                                required: ['name']
                            }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'search_files',
                            description: 'İsme göre dosya/klasör arar.',
                            parameters: {
                                type: 'object',
                                properties: { query: { type: 'string' } },
                                required: ['query']
                            }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'create_file',
                            description: "Kullanıcının kendi alanında yeni dosya oluşturur (sistem klasörlerine yazamaz).",
                            parameters: {
                                type: 'object',
                                properties: {
                                    name: { type: 'string' },
                                    content: { type: 'string' }
                                },
                                required: ['name']
                            }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'web_search',
                            description: 'Canlı web araması yapar (Google/Gemini, Groq veya OpenRouter yerleşik arama aracı; yedek: DuckDuckGo). Güncel bilgi için kullan: hava durumu, haber, fiyat, skor, son gelişmeler. Kaynaklarla cevap döner.',
                            parameters: {
                                type: 'object',
                                properties: { query: { type: 'string' } },
                                required: ['query']
                            }
                        }
                    }
                ];

                const rootTools = [
                    {
                        type: 'function',
                        function: {
                            name: 'system_action',
                            description: 'Sistemi kapatır/yeniden başlatır/uyku moduna alır.',
                            parameters: {
                                type: 'object',
                                properties: {
                                    action: { type: 'string', enum: ['shutdown', 'reboot', 'sleep'] }
                                },
                                required: ['action']
                            }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'close_all_apps',
                            description: 'Tüm açık pencereleri kapatır.',
                            parameters: { type: 'object', properties: {} }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'create_user',
                            description: 'Yeni sistem kullanıcısı oluşturur.',
                            parameters: {
                                type: 'object',
                                properties: {
                                    username: { type: 'string' },
                                    role: { type: 'string', enum: ['Administrator', 'User'] }
                                },
                                required: ['username']
                            }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'delete_user',
                            description: 'Sistem kullanıcısı siler (Berke hariç).',
                            parameters: {
                                type: 'object',
                                properties: { username: { type: 'string' } },
                                required: ['username']
                            }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'list_users',
                            description: 'Sistem kullanıcılarını listeler.',
                            parameters: { type: 'object', properties: {} }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'delete_file',
                            description: 'Dosya/klasörü çöp kutusuna taşır (kalıcı silmez, sistem dosyalarına dokunamaz).',
                            parameters: {
                                type: 'object',
                                properties: { name: { type: 'string' } },
                                required: ['name']
                            }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'write_file',
                            description: 'Mevcut klasördeki dosyanın içeriğini değiştirir (sistem klasörlerine yazamaz).',
                            parameters: {
                                type: 'object',
                                properties: {
                                    name: { type: 'string' },
                                    content: { type: 'string' }
                                },
                                required: ['name', 'content']
                            }
                        }
                    }
                ];

                if (window.LocalImage && LocalImage.UI) {
                    userTools.push({
                        type: 'function',
                        function: {
                            name: 'generate_image',
                            description: 'Kullanıcının kendi görsel üretim sunucusuyla (Stable Diffusion vb.) bir resim çizer ve Resimler klasörüne kaydeder. Kullanıcı "resim çiz / görsel üret" dediğinde kullan. prompt İNGİLİZCE ve betimleyici olmalı (stil, ışık, kompozisyon ekle).',
                            parameters: {
                                type: 'object',
                                properties: {
                                    prompt: { type: 'string', description: 'Çizilecek şeyin ayrıntılı İngilizce tarifi' },
                                    negative_prompt: { type: 'string', description: 'İstenmeyen öğeler (opsiyonel)' },
                                    width: { type: 'integer', description: 'Genişlik px (opsiyonel, 128-2048)' },
                                    height: { type: 'integer', description: 'Yükseklik px (opsiyonel, 128-2048)' }
                                },
                                required: ['prompt']
                            }
                        }
                    });
                }

                let tools = isRoot ? [...userTools, ...rootTools] : userTools;
                if (this.activeMode !== 'cli' && this.activeMode !== 'agent') {
                    const have = new Set(tools.map(t => t.function && t.function.name));
                    const extra = this.getCliToolDefinitions().filter(t => ['move_path', 'copy_path', 'make_directory'].includes(t.function && t.function.name) && !have.has(t.function.name));
                    tools = [...tools, ...extra];
                }
                if (this.activeMode === 'cli') tools = [...tools, ...this.getCliToolDefinitions()];
                if (this.activeMode === 'agent') tools = [...tools, ...this.getCliToolDefinitions(), ...this.getAgentToolDefinitions()];
                return tools;
            },

            getCliToolDefinitions: function() {
                return [
                    {
                        type: 'function',
                        function: {
                            name: 'run_terminal_command',
                            description: "BerkeOS Terminal'inin GERÇEK komut motorunu çalıştırır (dir, cd, mkdir, cpu, ram, theme, tree, grep, git vb. — 'help' ile tam liste) ve metin çıktısını döndürür. Terminal penceresi açık değilse bile çalışır.",
                            parameters: {
                                type: 'object',
                                properties: { command: { type: 'string', description: "Örn: 'dir', 'tree', 'grep TODO app.js', 'cpu'" } },
                                required: ['command']
                            }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'preview_file_edit',
                            description: 'Bir dosyayı YAZMADAN ÖNCE, mevcut içerikle önerilen yeni içerik arasında satır bazlı bir fark (diff) önizlemesi üretir. Kullanıcı onayı gereken değişikliklerden önce bunu çağır.',
                            parameters: {
                                type: 'object',
                                properties: {
                                    name: { type: 'string' },
                                    newContent: { type: 'string' }
                                },
                                required: ['name', 'newContent']
                            }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'copy_path',
                            description: 'Dosya/klasörü kopyalar (mevcut dizine göre göreli yol).',
                            parameters: {
                                type: 'object',
                                properties: { source: { type: 'string' }, dest: { type: 'string' } },
                                required: ['source', 'dest']
                            }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'move_path',
                            description: 'Var olan dosya/klasörü TAŞIR veya yeniden adlandırır. Başka klasöre taşımak için dest = hedef klasörün adı/yolu (örn. "Pet" veya "Belgeler/Pet"); dosya kopyalanıp yeniden oluşturulmaz. "Taşı" isteğinde create_file/write_file KULLANMA, bu aracı kullan.',
                            parameters: {
                                type: 'object',
                                properties: { source: { type: 'string' }, dest: { type: 'string' } },
                                required: ['source', 'dest']
                            }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'make_directory',
                            description: 'Yeni klasör oluşturur.',
                            parameters: {
                                type: 'object',
                                properties: { name: { type: 'string' } },
                                required: ['name']
                            }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'get_editor_context',
                            description: "Code Editor'de şu an açık olan sekmenin durumunu döndürür: dosya adı, dil, TAM içerik, kullanıcının seçtiği metin, imleç konumu ve açık diğer sekmeler. Kullanıcı 'buradaki hatayı düzelt' gibi editöre işaret eden bir şey söylediğinde, kod yapıştırmasını istemeden önce bunu çağır.",
                            parameters: { type: 'object', properties: {} }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'open_in_editor',
                            description: 'Bir dosyayı Code Editor uygulamasında açar (yoksa uygulamayı başlatır) ve o sekmeyi aktif yapar.',
                            parameters: {
                                type: 'object',
                                properties: { name: { type: 'string' } },
                                required: ['name']
                            }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'get_editor_selection',
                            description: 'Code Editor\'de şu an seçili olan metni ve [from,to) karakter aralığını döndürür.',
                            parameters: { type: 'object', properties: {} }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'get_editor_cursor',
                            description: "Code Editor'deki imlecin karakter konumunu (0 tabanlı) döndürür.",
                            parameters: { type: 'object', properties: {} }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'insert_editor_text',
                            description: 'İmlecin TAM OLARAK bulunduğu noktaya metin ekler (dosyanın tamamını değiştirmez). Örn: "buraya console.log ekle".',
                            parameters: {
                                type: 'object',
                                properties: { text: { type: 'string' } },
                                required: ['text']
                            }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'replace_editor_selection',
                            description: "Kullanıcının editörde SEÇTİĞİ metni yeni metinle değiştirir. Seçim yoksa hata döner — önce get_editor_selection ile kontrol et.",
                            parameters: {
                                type: 'object',
                                properties: { text: { type: 'string' } },
                                required: ['text']
                            }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'replace_editor_range',
                            description: 'Belgede belirli bir [from,to) karakter aralığını yeni metinle değiştirir. Aralıkları get_editor_context/get_editor_selection\'dan al.',
                            parameters: {
                                type: 'object',
                                properties: {
                                    from: { type: 'number' },
                                    to: { type: 'number' },
                                    text: { type: 'string' }
                                },
                                required: ['from', 'to', 'text']
                            }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'apply_editor_patch',
                            description: 'Birden fazla [from,to)/text değişikliğini TEK bir atomik işlemde uygular (hedefli, çok-parçalı düzenlemeler için — dosyanın tamamını yeniden yazmaktan iyidir). Çakışan aralıklar reddedilir.',
                            parameters: {
                                type: 'object',
                                properties: {
                                    changes: {
                                        type: 'array',
                                        items: {
                                            type: 'object',
                                            properties: {
                                                from: { type: 'number' },
                                                to: { type: 'number' },
                                                text: { type: 'string' }
                                            },
                                            required: ['from', 'to', 'text']
                                        }
                                    }
                                },
                                required: ['changes']
                            }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'set_editor_content',
                            description: 'Açık sekmenin TÜM içeriğini değiştirir. Sadece küçük bir aralık değişecekse bunun yerine replace_editor_range/apply_editor_patch tercih et.',
                            parameters: {
                                type: 'object',
                                properties: { text: { type: 'string' } },
                                required: ['text']
                            }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'save_editor_file',
                            description: 'Aktif sekmeyi VFS\'e kaydeder (bu editör zaten her tuş vuruşunda otomatik kaydediyor — bu araç, bir düzenleme adımının başarıyla tamamlandığını doğrulamak için kullanılır).',
                            parameters: { type: 'object', properties: {} }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'focus_editor',
                            description: 'Code Editor penceresine/imlece odaklanır.',
                            parameters: { type: 'object', properties: {} }
                        }
                    }
                ];
            },

            getAgentToolDefinitions: function() {
                return [
                    {
                        type: 'function',
                        function: {
                            name: 'get_task_status',
                            description: 'Şu anki (veya en son biten) Agent görevinin adım adım log özetini döndürür — kaç tool çalıştı, hangileri başarılı/başarısız oldu.',
                            parameters: { type: 'object', properties: {} }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'rollback_task',
                            description: "Bu görev BAŞLAMADAN ÖNCEKİ dosya sistemi durumuna geri döner (görev sırasında yapılan TÜM dosya değişiklikleri geri alınır). Doğrulama adımı başarısız olduğunda veya kullanıcı 'geri al / iptal et' dediğinde kullan.",
                            parameters: { type: 'object', properties: {} }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'verify_file',
                            description: "Bir dosyayı düzenledikten SONRA gerçekten doğrular (node --check'in tarayıcı karşılığı): .js için sözdizimi kontrolü, .json için JSON.parse, .css için parantez dengesi, .html için temel ayrıştırma kontrolü. name verilmezse Code Editor'de açık olan aktif dosyayı doğrular. Test/kontrol imkanı olmayan uzantılarda dürüstçe 'otomatik doğrulama yok' der — asla çalıştırmadan 'test geçti' söyleme.",
                            parameters: {
                                type: 'object',
                                properties: { name: { type: 'string', description: 'Doğrulanacak dosya (opsiyonel — verilmezse aktif editör sekmesi kullanılır)' } }
                            }
                        }
                    },
                    {
                        type: 'function',
                        function: {
                            name: 'cancel_task',
                            description: 'Şu an çalışan Agent görevini iptal eder. Başlamamış adımlar çalıştırılmaz, dosya sistemi checkpoint\'i korunur (rollback_task ile geri alınabilir).',
                            parameters: { type: 'object', properties: {} }
                        }
                    }
                ];
            },

            _isTargetSystemProtected: function(name) {
                if (VirtualFS.isSystemProtectedPath(VirtualFS.currentPath)) return true;
                const info = VirtualFS.locateInfo(name);
                if (info) {
                    if (VirtualFS.isSystemProtectedPath(info.path.slice(0, -1))) return true;
                    if (info.node && info.node.systemFile) return true;
                }
                return false;
            },

            _jsBalance: function(src) {
                const pairs = { ')': '(', ']': '[', '}': '{' };
                const stack = [];
                let i = 0, line = 1, prev = '';
                const n = src.length;
                while (i < n) {
                    const c = src[i], d = src[i + 1];
                    if (c === '\n') { line++; i++; continue; }
                    if (c === '/' && d === '/') { while (i < n && src[i] !== '\n') i++; continue; }
                    if (c === '/' && d === '*') { i += 2; while (i < n && !(src[i] === '*' && src[i + 1] === '/')) { if (src[i] === '\n') line++; i++; } i += 2; continue; }
                    if (c === '"' || c === "'" || c === '`') {
                        const q = c; i++;
                        while (i < n && src[i] !== q) { if (src[i] === '\\') i++; if (src[i] === '\n') line++; i++; }
                        i++; prev = q; continue;
                    }
                    if (c === '/' && (prev === '' || '(,=:[!&|?{};+-*%<>~^'.includes(prev))) {
                        i++;
                        let cls = false;
                        while (i < n && src[i] !== '\n' && (cls || src[i] !== '/')) { if (src[i] === '\\') i++; else if (src[i] === '[') cls = true; else if (src[i] === ']') cls = false; i++; }
                        i++; prev = '/'; continue;
                    }
                    if (c === '(' || c === '[' || c === '{') stack.push([c, line]);
                    else if (pairs[c]) {
                        const top = stack.pop();
                        if (!top || top[0] !== pairs[c]) return `'${c}' (satır ${line})`;
                    }
                    if (!/\s/.test(c)) prev = c;
                    i++;
                }
                if (stack.length) return `'${stack[stack.length - 1][0]}' kapatılmamış (satır ${stack[stack.length - 1][1]})`;
                return '';
            },

            _verifyFileContent: function(filename, content) {
                const ext = (filename.split('.').pop() || '').toLowerCase();
                try {
                    if (ext === 'js') {
                        const bal = this._jsBalance(content);
                        if (bal) return { ok: false, message: `✗ '${filename}' JavaScript parantez dengesi bozuk: ${bal}` };
                        return { ok: true, message: `✓ '${filename}' temel JavaScript kontrolü geçti (parantez dengesi). Not: bu tam bir sözdizimi doğrulaması değildir.` };
                    }
                    if (ext === 'json') {
                        JSON.parse(content);
                        return { ok: true, message: `✓ '${filename}' geçerli JSON.` };
                    }
                    if (ext === 'css') {
                        const open = (content.match(/{/g) || []).length;
                        const close = (content.match(/}/g) || []).length;
                        if (open !== close) {
                            return { ok: false, message: `✗ '${filename}' CSS parantez dengesi bozuk: ${open} '{' vs ${close} '}'.` };
                        }
                        return { ok: true, message: `✓ '${filename}' temel CSS kontrolü geçti (parantez dengesi). Not: bu tam bir CSS ayrıştırıcı değildir.` };
                    }
                    if (ext === 'html' || ext === 'htm') {
                        const doc = new DOMParser().parseFromString(content, 'text/html');
                        const err = doc.querySelector('parsererror');
                        if (err) return { ok: false, message: `✗ '${filename}' HTML ayrıştırma hatası: ${err.textContent.slice(0, 200)}` };
                        return { ok: true, message: `✓ '${filename}' temel HTML ayrıştırma kontrolü geçti. Not: HTML ayrıştırıcı çok toleranslıdır, kapsamlı bir doğrulama değildir.` };
                    }
                    return { ok: true, message: `Değişiklik uygulandı ancak '.${ext}' için otomatik doğrulama bulunamadı.` };
                } catch (e) {
                    return { ok: false, message: `✗ '${filename}' doğrulama başarısız: ${e.message}` };
                }
            },

            _quickHash: function(str) {
                const s = String(str == null ? '' : str);
                let h = 0;
                for (let i = 0; i < s.length; i++) {
                    h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
                }
                return h + ':' + s.length;
            },

            _resolveAutoVerifyTarget: function(name, args) {
                const FILE_TOOLS = { write_file: 'name', create_file: 'name', move_path: 'dest', copy_path: 'dest' };
                const EDITOR_TOOLS = ['insert_editor_text', 'replace_editor_selection', 'replace_editor_range', 'apply_editor_patch', 'set_editor_content', 'save_editor_file'];

                if (FILE_TOOLS[name]) {
                    const filename = args && args[FILE_TOOLS[name]];
                    if (!filename) return null;
                    const content = VirtualFS.readFile(filename);
                    if (content === null) return null;
                    return { filename, content };
                }
                if (EDITOR_TOOLS.indexOf(name) !== -1) {
                    if (typeof codeEditorGetContext !== 'function') return null;
                    const ctx = codeEditorGetContext();
                    if (!ctx || !ctx.filename) return null;
                    return { filename: ctx.filename, content: ctx.content };
                }
                return null;
            },

            _autoVerifyAfterTool: function(name, args, result) {
                if (this.activeMode !== 'agent' || typeof BerkeAgent === 'undefined' || !BerkeAgent.currentTask) return;
                if (!result || !result.ok) return;
                if (BerkeAgent.MODIFICATION_TOOLS.indexOf(name) === -1) return;
                if (BerkeAgent.isCancelled()) return;

                const target = this._resolveAutoVerifyTarget(name, args);
                if (!target) return;

                const ext = (target.filename.split('.').pop() || '').toLowerCase();
                if (['js', 'json', 'css', 'html', 'htm'].indexOf(ext) === -1) {
                    result.message += `\nℹ️ Otomatik doğrulama mevcut değil ('.${ext}').`;
                    return;
                }

                const hash = this._quickHash(target.content);
                if (BerkeAgent.wasHashVerified(target.filename, hash)) return;

                const verdict = this._verifyFileContent(target.filename, target.content);
                BerkeAgent.markVerifiedHash(target.filename, hash);
                const { limitReached } = BerkeAgent.recordVerification(target.filename, verdict.ok, verdict.message);

                result.message += `\n🔎 Otomatik doğrulama: ${verdict.message}`;
                if (!verdict.ok) {
                    if (limitReached) {
                        BerkeAgent.markRetryLimitReached();
                        result.message += `\n⚠️ Maksimum düzeltme denemesi (${BerkeAgent.MAX_RETRIES}) aşıldı. Görev FAILED olarak işaretlendi.`;
                    } else {
                        result.message += `\n🔧 Düzeltme gerekiyor (retry ${BerkeAgent.currentTask.retries}/${BerkeAgent.MAX_RETRIES}).`;
                    }
                }
            },

            _finalVerifyAgentTask: function() {
                if (this.activeMode !== 'agent' || typeof BerkeAgent === 'undefined' || !BerkeAgent.currentTask) return { ok: true };
                const task = BerkeAgent.currentTask;
                if (task.cancelled || task.retryLimitReached) return { ok: true };

                const seen = new Set();
                for (const f of task.filesChanged) {
                    if (f.op === 'deleted' || seen.has(f.name)) continue;
                    seen.add(f.name);
                    const ext = (f.name.split('.').pop() || '').toLowerCase();
                    if (['js', 'json', 'css', 'html', 'htm'].indexOf(ext) === -1) continue;
                    const content = VirtualFS.readFile(f.name);
                    if (content === null) continue;
                    const verdict = this._verifyFileContent(f.name, content);
                    if (!verdict.ok) return { ok: false, file: f.name, verdict };
                }
                return { ok: true };
            },

            _finishAgentTask: function(reply) {
                if (typeof BerkeAgent === 'undefined' || !BerkeAgent.currentTask) return;
                const finalCheck = this._finalVerifyAgentTask();
                if (finalCheck.ok === false) {
                    BerkeAgent.recordVerification(finalCheck.file, false, finalCheck.verdict.message);
                    BerkeAgent.fail(`Final doğrulama başarısız: '${finalCheck.file}' — ${finalCheck.verdict.message}`);
                } else {
                    BerkeAgent.complete(reply);
                }
            },

            TOOL_RISK: {
                delete_file: 'high',
                delete_user: 'high',
                rollback_task: 'high',
                system_action: 'critical',
                create_user: 'medium',
                close_all_apps: 'medium',
                run_macro: 'medium',
                toggle_dnd: 'low',
                start_focus: 'low',
                set_sound_theme: 'low',
                write_file: 'medium',
                move_path: 'medium',
                create_file: 'low',
                copy_path: 'low',
                make_directory: 'low',
                insert_editor_text: 'medium',
                replace_editor_selection: 'medium',
                replace_editor_range: 'medium',
                apply_editor_patch: 'medium',
                set_editor_content: 'medium',
                save_editor_file: 'low',
                get_editor_selection: 'low',
                get_editor_cursor: 'low',
                focus_editor: 'low',
                verify_file: 'low',
                cancel_task: 'low'
            },
            _DESTRUCTIVE_TERMINAL_CMDS: ['del', 'rmdir', 'factoryreset', 'restore', 'taskkill', 'root', 'sudo'],

            toolRiskLevel: function(name, args) {
                if (name === 'run_terminal_command') {
                    const first = String((args && args.command) || '').trim().split(/\s+/)[0].toLowerCase();
                    return this._DESTRUCTIVE_TERMINAL_CMDS.includes(first) ? 'high' : 'low';
                }
                return this.TOOL_RISK[name] || 'low';
            },

            requiresApproval: function(level) {
                return level === 'high' || level === 'critical';
            },

            confirmTool: async function(name, args, level) {
                if (typeof osDialog !== 'function') return true;
                const label = this.describeToolCall(name, args);
                const modeLabel = (this.modes && this.modes[this.activeMode]) ? this.modes[this.activeMode].label : 'BerkeAI';
                const choice = await osDialog({
                    icon: level === 'critical' ? '🛑' : '⚠️',
                    title: level === 'critical' ? 'Kritik İşlem Onayı' : 'Onay Gerekiyor',
                    message: `${modeLabel} şunu yapmak istiyor:`,
                    lines: [label],
                    buttons: [
                        { label: 'Vazgeç', value: 'deny' },
                        { label: 'Onayla', value: 'allow', variant: level === 'critical' ? 'danger' : 'primary' }
                    ],
                    cancelValue: 'deny'
                });
                return choice === 'allow';
            },

            runTool: async function(name, args) {
                if (this.activeMode === 'agent' && typeof BerkeAgent !== 'undefined' && BerkeAgent.shouldStop()) {
                    const reason = BerkeAgent.currentTask && BerkeAgent.currentTask.retryLimitReached
                        ? '⏹️ Maksimum düzeltme denemesi aşıldı, bu adım çalıştırılmadı.'
                        : '⏹️ Görev iptal edildi, bu adım çalıştırılmadı.';
                    return { ok: false, message: reason };
                }
                if (typeof AITokenManager !== 'undefined') {
                    const loop = AITokenManager.checkLoop(name, args);
                    if (loop.looping) {
                        const warned = { ok: false, message: loop.message };
                        if (this.activeMode === 'agent' && typeof BerkeAgent !== 'undefined') BerkeAgent.logStep(name, args, warned);
                        return warned;
                    }
                }

                const level = this.toolRiskLevel(name, args);
                if (this.requiresApproval(level)) {
                    const approved = await this.confirmTool(name, args, level);
                    if (!approved) {
                        const denied = { ok: false, message: '🚫 Kullanıcı bu işlemi onaylamadı.' };
                        if (this.activeMode === 'agent' && typeof BerkeAgent !== 'undefined') BerkeAgent.logStep(name, args, denied);
                        return denied;
                    }
                }
                const result = await this._runToolCore(name, args);
                if (typeof AITokenManager !== 'undefined') AITokenManager.recordCall(name, args, result && result.message);
                if (this.activeMode === 'agent' && typeof BerkeAgent !== 'undefined') {
                    this._autoVerifyAfterTool(name, args, result);
                    BerkeAgent.logStep(name, args, result);
                }
                return result;
            },

            _runToolCore: async function(name, args) {
                const isRoot = this.mode === 'root';
                const isCli = this.activeMode === 'cli';
                let rootOnly = ['system_action', 'close_all_apps', 'create_user', 'delete_user', 'list_users', 'delete_file', 'write_file'];
                if (isCli) rootOnly = rootOnly.filter(n => n !== 'delete_file' && n !== 'write_file');

                if (rootOnly.includes(name) && !isRoot) {
                    return { ok: false, message: '❌ Bu işlem root yetkisi gerektirir. Önce /root ile root moda geç.' };
                }

                try {
                    switch (name) {
                        case 'open_app':
                            openApp(args.appId);
                            return { ok: true, message: `✅ '${args.appId}' açıldı.` };

                        case 'close_app': {
                            const win = document.querySelector(`.window[data-app="${args.appId}"]`);
                            if (!win) return { ok: false, message: `❌ '${args.appId}' açık değil.` };
                            closeWindow(win);
                            return { ok: true, message: `✅ '${args.appId}' kapatıldı.` };
                        }

                        case 'close_all_apps': {
                            const wins = document.querySelectorAll('.window');
                            let n = 0;
                            wins.forEach(w => { if (w.style.display !== 'none') { closeWindow(w); n++; } });
                            return { ok: true, message: `✅ ${n} pencere kapatıldı.` };
                        }

                        case 'set_theme':
                            applyTheme(args.theme);
                            return { ok: true, message: `✅ Tema '${args.theme}' olarak değiştirildi.` };

                        case 'toggle_dnd': {
                            if (typeof NotifDND === 'undefined') return { ok: false, message: '❌ Rahatsız Etmeyin modülü yok.' };
                            NotifDND.state.manual = !!args.enabled; NotifDND.save();
                            return { ok: true, message: `✅ Rahatsız Etmeyin ${args.enabled ? 'açıldı' : 'kapatıldı'}.` };
                        }

                        case 'start_focus': {
                            if (typeof FocusMode === 'undefined') return { ok: false, message: '❌ Odak modu yok.' };
                            const mins = Math.max(5, Math.min(180, Math.round(+args.minutes || 25)));
                            FocusMode.start(mins);
                            return { ok: true, message: `✅ ${mins} dakikalık odak oturumu başladı.` };
                        }

                        case 'set_sound_theme': {
                            if (!window.Lite5) return { ok: false, message: '❌ Ses teması modülü yok.' };
                            const th = ['off', 'berke', 'retro', 'soft', 'glass'].includes(args.theme) ? args.theme : null;
                            if (!th) return { ok: false, message: '❌ Geçersiz ses teması.' };
                            const c = Lite5.sound.cfg(); c.theme = th; Lite5.sound.save(c);
                            return { ok: true, message: `✅ Ses teması '${th}' olarak ayarlandı.` };
                        }

                        case 'run_macro': {
                            if (!window.Lite5) return { ok: false, message: '❌ Makro modülü yok.' };
                            const nm = String(args.name || '').trim().toLowerCase();
                            const m = Lite5.macro.list().find(x => x.name.toLowerCase() === nm) || Lite5.macro.list().find(x => x.name.toLowerCase().includes(nm));
                            if (!m || !nm) return { ok: false, message: `❌ '${args.name}' adlı makro yok. Mevcut: ${Lite5.macro.list().map(x => x.name).join(', ') || '(yok)'}` };
                            Lite5.macro.run(m.id);
                            return { ok: true, message: `✅ '${m.name}' makrosu çalıştırıldı.` };
                        }

                        case 'get_system_info':
                            return {
                                ok: true,
                                message: `OS: BerkeOS v${CONFIG.version}\nKullanıcı: ${BerkeOS.store.user}\n` +
                                    `CPU: ${hardware.cpu.model} (%${hardware.cpu.usage})\nRAM: ${hardware.ram.total}GB (%${hardware.ram.usage})\n` +
                                    `IP: ${hardware.network.ip}\nMod: ${this.mode.toUpperCase()}`
                            };

                        case 'send_notification':
                            showNotification(args.title, args.message, '🔔');
                            return { ok: true, message: '✅ Bildirim gönderildi.' };

                        case 'system_action':
                            systemAction(args.action);
                            return { ok: true, message: `✅ '${args.action}' tetiklendi.` };

                        case 'create_user': {
                            if (!SystemUsers.isAdmin()) {
                                return { ok: false, message: '❌ Kullanıcı oluşturmak için yönetici (Administrator) yetkisi gerekir.' };
                            }
                            const created = SystemUsers.create(args.username, { role: args.role || 'User' });
                            return created
                                ? { ok: true, message: `✅ Kullanıcı '${args.username}' oluşturuldu.` }
                                : { ok: false, message: `❌ '${args.username}' zaten var.` };
                        }

                        case 'delete_user': {
                            if (args.username === 'Berke') return { ok: false, message: '❌ Berke kullanıcısı silinemez.' };
                            if (!SystemUsers.isAdmin()) {
                                return { ok: false, message: '❌ Kullanıcı silmek için yönetici (Administrator) yetkisi gerekir.' };
                            }
                            const del = SystemUsers.delete(args.username);
                            return del
                                ? { ok: true, message: `✅ Kullanıcı '${args.username}' silindi.` }
                                : { ok: false, message: `❌ '${args.username}' bulunamadı.` };
                        }

                        case 'list_users': {
                            const users = SystemUsers.getAll();
                            return { ok: true, message: users.map(u => `${u.name} (${u.role})`).join(', ') };
                        }

                        case 'list_directory': {
                            const targetDir = args.path
                                ? VirtualFS.getDirByPath(args.path.replace(/\\/g, '/'))
                                : VirtualFS.getCurrentDir();
                            if (!targetDir || targetDir.type !== 'folder') {
                                return { ok: false, message: `❌ Klasör bulunamadı: '${args.path || '(mevcut)'}'` };
                            }
                            const items = Object.entries(targetDir.children || {}).map(([n, d]) =>
                                `${d.type === 'folder' ? '📁' : '📄'} ${n}${d.type === 'file' ? ' (' + d.size + ')' : ''}`
                            );
                            return { ok: true, message: items.length ? items.join('\n') : '(boş klasör)' };
                        }

                        case 'read_file': {
                            const content = VirtualFS.readFile(args.name);
                            return content !== null
                                ? { ok: true, message: content }
                                : { ok: false, message: `❌ Dosya bulunamadı: '${args.name}'` };
                        }

                        case 'search_files': {
                            const results = VirtualFS.findItem(args.query);
                            return {
                                ok: true,
                                message: results.length
                                    ? results.map(r => `${r.type === 'folder' ? '📁' : '📄'} ${r.path}`).join('\n')
                                    : `'${args.query}' için sonuç bulunamadı.`
                            };
                        }

                        case 'create_file': {
                            if (/[\\/]/.test(String(args.name || '')) || /^[A-Za-z]:/.test(String(args.name || ''))) {
                                return { ok: false, message: '❌ Dosya adı yol içeremez. Var olan bir dosyayı başka klasöre taşımak için move_path (source, dest=klasör) kullan; yeni dosya oluşturma.' };
                            }
                            if (this._isTargetSystemProtected(args.name)) {
                                return { ok: false, message: '🔒 BerkeOS sistem klasörlerine dosya oluşturamam. Bu alan korumalı.' };
                            }
                            const created = VirtualFS.createFile(args.name, args.content || '');
                            if (created && typeof codeEditorSyncFromDisk === 'function') {
                                codeEditorSyncFromDisk(args.name, VirtualFS.currentPath.slice(), args.content || '');
                            }
                            return created
                                ? { ok: true, message: `✅ '${args.name}' oluşturuldu.` }
                                : { ok: false, message: `❌ '${args.name}' zaten var ya da klasör geçersiz.` };
                        }

                        case 'write_file': {
                            if (/[\\/]/.test(String(args.name || '')) || /^[A-Za-z]:/.test(String(args.name || ''))) {
                                return { ok: false, message: '❌ Dosya adı yol içeremez. Var olan bir dosyayı başka klasöre taşımak için move_path (source, dest=klasör) kullan; yeni dosya oluşturma.' };
                            }
                            if (this._isTargetSystemProtected(args.name)) {
                                return { ok: false, message: '🔒 BerkeOS sistem dosyalarını değiştiremem. Bu dosya korumalı.' };
                            }
                            let ok = VirtualFS.writeFile(args.name, args.content);
                            if (!ok) {
                                ok = VirtualFS.createFile(args.name, args.content);
                            }
                            if (ok && typeof codeEditorSyncFromDisk === 'function') {
                                codeEditorSyncFromDisk(args.name, VirtualFS.currentPath.slice(), args.content);
                            }
                            return ok
                                ? { ok: true, message: `✅ '${args.name}' yazıldı.` }
                                : { ok: false, message: `❌ '${args.name}' yazılamadı.` };
                        }

                        case 'generate_image': {
                            if (!window.LocalImage || !LocalImage.UI) return { ok: false, message: '❌ Görsel üretim modülü yüklenemedi.' };
                            const gr = await LocalImage.UI.openStudio({
                                prompt: String(args.prompt || ''), negative: args.negative_prompt,
                                width: args.width, height: args.height, autostart: true, autosave: true
                            });
                            return gr.ok ? { ok: true, message: '✅ ' + gr.message } : { ok: false, message: gr.message };
                        }

                        case 'delete_file': {
                            if (this._isTargetSystemProtected(args.name)) {
                                return { ok: false, message: '🔒 BerkeOS sistem dosyalarını/klasörlerini silemem. Bu alan korumalı.' };
                            }
                            const deleted = VirtualFS.moveToTrash(args.name);
                            return deleted
                                ? { ok: true, message: `✅ '${args.name}' çöp kutusuna taşındı (kalıcı silinmedi).` }
                                : { ok: false, message: `❌ '${args.name}' bulunamadı.` };
                        }

                        case 'web_search':
                        case 'web_search_ddg': {
                            const searchResult = await WebSearch.search(args.query);
                            return {
                                ok: searchResult.success,
                                message: searchResult.success
                                    ? WebSearch.format(searchResult)
                                    : `❌ Arama başarısız: ${searchResult.error}`
                            };
                        }

                        case 'run_terminal_command': {
                            if (!isCli) return { ok: false, message: '❌ Bu araç sadece Berke CLI modunda kullanılabilir.' };
                            if (typeof LazyLoader !== 'undefined') await LazyLoader.ensure('terminal');
                            const out = await BerkeCMD.runCaptured(args.command);
                            return { ok: true, message: out || '(çıktı yok)' };
                        }

                        case 'preview_file_edit': {
                            if (!isCli) return { ok: false, message: '❌ Bu araç sadece Berke CLI modunda kullanılabilir.' };
                            const before = VirtualFS.readFile(args.name);
                            if (before === null) {
                                return { ok: true, message: `(yeni dosya) '${args.name}' henüz yok — tamamı eklenecek:\n${args.newContent}` };
                            }
                            return { ok: true, message: simpleLineDiff(before, args.newContent) };
                        }

                        case 'copy_path': {
                            if (this._isTargetSystemProtected(args.dest)) {
                                return { ok: false, message: '🔒 BerkeOS sistem klasörlerine kopyalayamam.' };
                            }
                            const copied = VirtualFS.copyItem(args.source, args.dest);
                            return copied
                                ? { ok: true, message: `✅ '${args.source}' → '${args.dest}' kopyalandı.` }
                                : { ok: false, message: `❌ Kopyalanamadı: '${args.source}' → '${args.dest}'` };
                        }

                        case 'move_path': {
                            if (this._isTargetSystemProtected(args.source) || this._isTargetSystemProtected(args.dest)) {
                                return { ok: false, message: '🔒 BerkeOS sistem klasörlerinde taşıyamam.' };
                            }
                            const moved = VirtualFS.moveItem(args.source, args.dest);
                            return moved
                                ? { ok: true, message: `✅ '${args.source}' → '${args.dest}' taşındı.` }
                                : { ok: false, message: `❌ Taşınamadı: '${args.source}' → '${args.dest}'` };
                        }

                        case 'make_directory': {
                            if (this._isTargetSystemProtected(args.name)) {
                                return { ok: false, message: '🔒 BerkeOS sistem klasörlerine yazamam.' };
                            }
                            const madeDir = VirtualFS.createFolder ? VirtualFS.createFolder(args.name) : false;
                            return madeDir
                                ? { ok: true, message: `✅ Klasör '${args.name}' oluşturuldu.` }
                                : { ok: false, message: `❌ '${args.name}' oluşturulamadı (zaten var olabilir).` };
                        }

                        case 'get_editor_context': {
                            if (typeof codeEditorGetContext !== 'function') {
                                return { ok: false, message: '❌ Code Editor bu ortamda yüklü değil.' };
                            }
                            const ctx = codeEditorGetContext();
                            if (!ctx) return { ok: true, message: '(Code Editor açık ama içinde sekme yok)' };
                            return {
                                ok: true,
                                message: `Dosya: ${ctx.filename || '(kaydedilmemiş)'}\nDil: ${ctx.lang}\nİmleç: ${ctx.cursor}\nSeçili metin: ${ctx.selection ? JSON.stringify(ctx.selection) : '(yok)'}\nAçık sekmeler: ${ctx.openTabs.join(', ')}\n---İÇERİK---\n${ctx.content}`
                            };
                        }

                        case 'open_in_editor': {
                            const content = VirtualFS.readFile(args.name);
                            if (content === null) return { ok: false, message: `❌ Dosya bulunamadı: '${args.name}'` };
                            if (typeof codeEditorOpenFile !== 'function') {
                                return { ok: false, message: '❌ Code Editor bu ortamda yüklü değil.' };
                            }
                            codeEditorOpenFile(args.name, VirtualFS.currentPath.slice(), content);
                            return { ok: true, message: `✅ '${args.name}' Code Editor'de açıldı.` };
                        }

                        case 'get_editor_selection':
                            return typeof codeEditorGetSelection === 'function'
                                ? codeEditorGetSelection()
                                : { ok: false, message: '❌ Code Editor bu ortamda yüklü değil.' };

                        case 'get_editor_cursor':
                            return typeof codeEditorGetCursor === 'function'
                                ? codeEditorGetCursor()
                                : { ok: false, message: '❌ Code Editor bu ortamda yüklü değil.' };

                        case 'insert_editor_text':
                            return typeof codeEditorInsertText === 'function'
                                ? codeEditorInsertText(args.text)
                                : { ok: false, message: '❌ Code Editor bu ortamda yüklü değil.' };

                        case 'replace_editor_selection':
                            return typeof codeEditorReplaceSelection === 'function'
                                ? codeEditorReplaceSelection(args.text)
                                : { ok: false, message: '❌ Code Editor bu ortamda yüklü değil.' };

                        case 'replace_editor_range':
                            return typeof codeEditorReplaceRange === 'function'
                                ? codeEditorReplaceRange(args.from, args.to, args.text)
                                : { ok: false, message: '❌ Code Editor bu ortamda yüklü değil.' };

                        case 'apply_editor_patch':
                            return typeof codeEditorApplyPatch === 'function'
                                ? codeEditorApplyPatch(args.changes)
                                : { ok: false, message: '❌ Code Editor bu ortamda yüklü değil.' };

                        case 'set_editor_content':
                            return typeof codeEditorSetContent === 'function'
                                ? codeEditorSetContent(args.text)
                                : { ok: false, message: '❌ Code Editor bu ortamda yüklü değil.' };

                        case 'save_editor_file':
                            return typeof codeEditorSave === 'function'
                                ? codeEditorSave()
                                : { ok: false, message: '❌ Code Editor bu ortamda yüklü değil.' };

                        case 'focus_editor':
                            return typeof codeEditorFocus === 'function'
                                ? codeEditorFocus()
                                : { ok: false, message: '❌ Code Editor bu ortamda yüklü değil.' };

                        case 'get_task_status': {
                            if (typeof BerkeAgent === 'undefined') return { ok: false, message: '❌ Agent motoru yüklü değil.' };
                            return { ok: true, message: BerkeAgent.statusText() };
                        }

                        case 'rollback_task': {
                            if (typeof BerkeAgent === 'undefined') return { ok: false, message: '❌ Agent motoru yüklü değil.' };
                            const rolled = BerkeAgent.rollback();
                            return rolled
                                ? { ok: true, message: '↩️ Görev başlamadan önceki dosya durumuna geri dönüldü.' }
                                : { ok: false, message: '❌ Geri alınacak bir checkpoint bulunamadı.' };
                        }

                        case 'cancel_task': {
                            if (typeof BerkeAgent === 'undefined') return { ok: false, message: '❌ Agent motoru yüklü değil.' };
                            const cancelled = BerkeAgent.cancelTask();
                            return cancelled
                                ? { ok: true, message: '⏹️ Görev iptal edildi. Checkpoint korunuyor (rollback_task ile geri alınabilir).' }
                                : { ok: false, message: '❌ İptal edilecek çalışan bir görev yok.' };
                        }

                        case 'verify_file': {
                            let filename = args.name;
                            let content;
                            if (filename) {
                                content = VirtualFS.readFile(filename);
                                if (content === null) return { ok: false, message: `❌ Dosya bulunamadı: '${filename}'` };
                            } else if (typeof codeEditorGetContext === 'function') {
                                const ctx = codeEditorGetContext();
                                if (!ctx || !ctx.filename) return { ok: false, message: '❌ Doğrulanacak dosya belirtilmedi ve editörde açık bir dosya yok.' };
                                filename = ctx.filename;
                                content = ctx.content;
                            } else {
                                return { ok: false, message: '❌ Doğrulanacak dosya belirtilmedi.' };
                            }

                            const hash = this._quickHash(content);
                            if (this.activeMode === 'agent' && typeof BerkeAgent !== 'undefined' && BerkeAgent.wasHashVerified(filename, hash)) {
                                return { ok: true, message: `✓ '${filename}' bu içerikle zaten doğrulanmıştı (duplicate atlandı).` };
                            }

                            const verdict = this._verifyFileContent(filename, content);
                            if (this.activeMode === 'agent' && typeof BerkeAgent !== 'undefined') {
                                BerkeAgent.markVerifiedHash(filename, hash);
                                const { limitReached } = BerkeAgent.recordVerification(filename, verdict.ok, verdict.message);
                                if (!verdict.ok && limitReached) {
                                    BerkeAgent.markRetryLimitReached();
                                    verdict.message += `\n⚠️ Maksimum düzeltme denemesi (${BerkeAgent.MAX_RETRIES}) aşıldı. Tekrar denemeden önce kullanıcıya bildir veya rollback_task ile geri al.`;
                                }
                            }
                            return verdict;
                        }

                        default:
                            return { ok: false, message: `❌ Bilinmeyen tool: ${name}` };
                    }
                } catch (e) {
                    return { ok: false, message: `❌ Tool hatası: ${e.message}` };
                }
            },

            _syncApiKey: function() {
                try {
                    const ks = ApiKeyManager.getAll(this.provider);
                    if (ks.length) this.apiKey = ks[Math.min(ApiKeyManager.getActiveIndex(this.provider), ks.length - 1)];
                } catch (e) {  }
            },

            fetchGroqWithRotation: async function(bodyObj) {
                if (!this._abort || this._abort.signal.aborted) this._abort = new AbortController();
                const provider = this.provider;
                if (provider === 'local' && typeof LocalLLM !== 'undefined') {
                    return LocalLLM.fetch(bodyObj, this._abort.signal);
                }
                const total = Math.max(1, ApiKeyManager.getAll(provider).length);
                let lastResponse = null;
                for (let attempt = 0; attempt < total; attempt++) {
                    this._syncApiKey();
                    if (provider === 'pollinations' && this.isMediaModel(bodyObj && bodyObj.model)) {
                        const gap = 3000 - (Date.now() - (this._lastMediaAt || 0));
                        if (gap > 0) await this._sleep(gap);
                        this._lastMediaAt = Date.now();
                    }
                    let response = await fetch(this.apiUrl, {
                        method: 'POST',
                        headers: provider === 'openrouter'
                            ? this.openRouterHeaders(this.apiKey)
                            : {
                                'Authorization': `Bearer ${this.apiKey}`,
                                'Content-Type': 'application/json'
                            },
                        body: JSON.stringify(bodyObj),
                        signal: this._abort ? this._abort.signal : undefined
                    });
                    if (provider === 'pollinations' && response.status === 429) {
                        const ra = Math.min(20, Math.max(1, parseInt(response.headers.get('Retry-After') || '10', 10) || 10));
                        await this._sleep(ra * 1000);
                        response = await fetch(this.apiUrl, {
                            method: 'POST',
                            headers: { 'Authorization': `Bearer ${this.apiKey}`, 'Content-Type': 'application/json' },
                            body: JSON.stringify(bodyObj),
                            signal: this._abort ? this._abort.signal : undefined
                        });
                    }
                    let keyProblem = response.status === 429 || response.status === 401 || (provider === 'pollinations' && response.status === 402);
                    if (!keyProblem && response.status === 400) {
                        try { keyProblem = /API key not valid|API_KEY_INVALID|invalid api key/i.test(await response.clone().text()); } catch (e) {  }
                    }
                    if (!keyProblem) return response;
                    lastResponse = response;
                    if (attempt === total - 1) break;
                    if (!ApiKeyManager.rotate(provider)) break;
                }
                return lastResponse;
            },

            abortCurrent: function() {
                if (this._abort) { try { this._abort.abort(); } catch (e) {} }
            },

            consumeStream: async function(response, onChunk) {
                const reader = response.body.getReader();
                const decoder = new TextDecoder('utf-8');
                let buffer = '';
                let content = '';
                const toolCallsMap = {};
                let usage = null;

                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;

                    buffer += decoder.decode(value, { stream: true });
                    const lines = buffer.split('\n');
                    buffer = lines.pop();

                    for (const line of lines) {
                        const trimmed = line.trim();
                        if (!trimmed.startsWith('data:')) continue;
                        const payload = trimmed.slice(5).trim();
                        if (!payload || payload === '[DONE]') continue;

                        let json;
                        try { json = JSON.parse(payload); } catch (e) { continue; }

                        if (json.usage) usage = json.usage;

                        const delta = json.choices?.[0]?.delta;
                        if (!delta) continue;

                        const _rd = delta.reasoning_content || delta.reasoning;
                        if (_rd && typeof _rd === 'string' && this._o && typeof this._o.onReasoning === 'function') {
                            try { this._o.onReasoning(_rd); } catch (e) {  }
                        }

                        if (delta.content) {
                            content += delta.content;
                            try { onChunk(delta.content); } catch (e) {  }
                        }

                        if (delta.tool_calls) {
                            for (const tc of delta.tool_calls) {
                                const idx = tc.index ?? 0;
                                if (!toolCallsMap[idx]) {
                                    toolCallsMap[idx] = { id: '', type: 'function', function: { name: '', arguments: '' } };
                                }
                                if (tc.id) toolCallsMap[idx].id = tc.id;
                                if (tc.function?.name) toolCallsMap[idx].function.name += tc.function.name;
                                if (tc.function?.arguments) toolCallsMap[idx].function.arguments += tc.function.arguments;
                            }
                        }
                    }
                }

                const toolCallIndexes = Object.keys(toolCallsMap);
                const toolCalls = toolCallIndexes.length
                    ? toolCallIndexes.sort((a, b) => a - b).map(k => toolCallsMap[k])
                    : null;

                return { content, toolCalls, usage };
            },

            autoFallback: (localStorage.getItem('berkeos_ai_fallback') !== 'false'),

            otherProvider: function(p) {
                const order = ['groq', 'gemini', 'openrouter', 'nvidia', 'huggingface'].filter(x => x !== p && this.providers[x]);
                return order.find(x => ApiKeyManager.getAll(x).length > 0) || order[0];
            },

            modelSupportsVision: function() {
                const list = this.providers[this.provider]?.models || [];
                const found = list.find(m => m.id === this.model);
                return !!(found && found.vision);
            },

            _inflight: 0,
            _overrideActive: false,
            _toolDepth: 0,
            _o: null,
            _sleep: function(ms) { return new Promise(r => setTimeout(r, ms)); },

            reasoningFields: function(level, provider, model) {
                if (provider === 'nvidia' || provider === 'huggingface' || provider === 'local' || provider === 'pollinations') return {};
                const eff = { none: 'low', low: 'low', medium: 'medium', high: 'high', xhigh: 'high', max: 'high' }[level];
                if (!eff) return {};
                if (provider === 'gemini') {
                    const g = { none: /2\.5/.test(model || '') ? 'none' : 'minimal', low: 'low', medium: 'medium', high: 'high', xhigh: 'high', max: 'high' }[level];
                    return { reasoning_effort: g };
                }
                if (provider === 'openrouter') {
                    if (level === 'none') return { reasoning: { enabled: false } };
                    return { reasoning: { effort: eff } };
                }
                return level === 'none' ? { reasoning_effort: eff, include_reasoning: false } : { reasoning_effort: eff };
            },

            reasoningBudget: function(level) {
                return { none: 0, low: 512, medium: 1536, high: 3072, xhigh: 6144, max: 12288 }[level] || 0;
            },

            ask: async function(promptText, context = {}, onChunk = null, attachment = null, opts = null) {
                if (!opts) {
                    let waited = 0;
                    while (this._overrideActive && !(this._toolDepth > 0) && waited < 180000) { await this._sleep(100); waited += 100; }
                    this._inflight++;
                    try { return await this._askCore(promptText, context, onChunk, attachment); }
                    finally { this._inflight--; }
                }

                let waited = 0;
                while ((this._inflight > 0 || this._overrideActive) && waited < 120000) { await this._sleep(100); waited += 100; }
                if (this._inflight > 0 || this._overrideActive) {
                    return { success: false, error: 'BUSY', title: '⏳ Meşgul', message: 'Başka bir BerkeAI isteği sürüyor. Birazdan tekrar deneyin.' };
                }

                this._overrideActive = true;
                this._inflight++;
                const saved = {
                    activeMode: this.activeMode, provider: this.provider, apiUrl: this.apiUrl, apiKey: this.apiKey, model: this.model,
                    temperature: this.temperature, topP: this.topP, maxTokens: this.maxTokens
                };
                const o = Object.assign({}, opts);
                const userUsage = o.onUsage;
                o.onUsage = (u) => { o._usageSeen = o._usageSeen || !u.estimated; if (typeof userUsage === 'function') userUsage(u); };
                try {
                    if (o.mode) this.activeMode = o.mode;
                    if (o.provider && this.providers[o.provider] && o.provider !== this.provider) {
                        if (typeof ApiKeyManager !== 'undefined' && ApiKeyManager.init) await ApiKeyManager.init(o.provider);
                        const keys = ApiKeyManager.getAll(o.provider);
                        const idx = keys.length ? Math.min(ApiKeyManager.getActiveIndex(o.provider), keys.length - 1) : 0;
                        this.provider = o.provider;
                        this.apiUrl = this.providers[o.provider].apiUrl;
                        this.apiKey = keys[idx] || '';
                        this.model = this.providers[o.provider].defaultModel;
                    }
                    if (o.model) this.model = o.model;
                    if (typeof o.temperature === 'number') this.temperature = o.temperature;
                    if (typeof o.topP === 'number') this.topP = o.topP;
                    if (typeof o.maxTokens === 'number') this.maxTokens = o.maxTokens + this.reasoningBudget(o.reasoning);
                    this._o = o;
                    return await this._askCore(promptText, context, onChunk, attachment);
                } finally {
                    this._o = null;
                    Object.assign(this, saved);
                    this._syncApiKey();
                    this._overrideActive = false;
                    this._inflight = Math.max(0, this._inflight - 1);
                }
            },

            _askCore: async function(promptText, context = {}, onChunk = null, attachment = null) {
                if (typeof Firewall !== 'undefined' && Firewall.isBlocked('assistant')) {
                    return {
                        success: false,
                        error: 'FIREWALL_BLOCKED',
                        title: '🛡️ Engellendi',
                        message: 'Güvenlik Duvarı ayarlarından BerkeAI için ağ erişimi kapalı.'
                    };
                }
                if (!this.apiKey || this.apiKey.trim() === '') {
                    return {
                        success: false,
                        error: 'API_KEY_MISSING',
                        title: '🔑 API Anahtarı Eksik',
                        message: t('ai.key_missing_msg', 'Ayarlar > API Anahtarı bölümünden API anahtarınızı ekleyin.')
                    };
                }

                const startTime = performance.now();
                const executedActions = [];

                const originalProvider = this.provider;
                const originalApiUrl = this.apiUrl;
                const originalApiKey = this.apiKey;
                const originalModel = this.model;
                let usedFallback = false;
                let fallbackTried = false;

                const restoreProvider = () => {
                    if (usedFallback) {
                        this.provider = originalProvider;
                        this.apiUrl = originalApiUrl;
                        this.apiKey = originalApiKey;
                        this.model = originalModel;
                        this._syncApiKey();
                    }
                };

                const _o = this._o || null;
                const hist = (_o && _o.history) || this.conversationHistory;
                const emit = (name, a1, a2) => { if (_o && typeof _o.onStatus === 'function') { try { _o.onStatus(name, a1, a2); } catch (e) {} } };

                try {
                    emit('analyzing');
                    let systemMessage;
                    if (_o && _o.systemOverride != null) {
                        systemMessage = String(_o.systemOverride);
                    } else {
                        systemMessage = this.buildSystemMessage(context) +
                            (typeof AIContext !== 'undefined' ? AIContext.buildRelevanceHint(promptText) : '') +
                            (_o && _o.systemExtra ? '\n\n' + _o.systemExtra : '');
                    }

                    let userContent = promptText;
                    if (attachment) {
                        if (attachment.kind === 'image') {
                            if (this.modelSupportsVision()) {
                                userContent = [
                                    { type: 'text', text: promptText || `Bu görseli incele: ${attachment.name}` },
                                    { type: 'image_url', image_url: { url: attachment.dataUrl } }
                                ];
                            } else {
                                userContent = `${promptText}\n\n⚠️ [Ek: "${attachment.name}" bir görsel ama aktif model (${this.model}) görsel giriş desteklemiyor. Görseli değerlendirmek için Ayarlar > Yapay Zeka'dan Gemini sağlayıcısına/3.6 Flash modeline geçin.]`;
                            }
                        } else if (attachment.kind === 'text') {
                            const clipped = attachment.text.length > 8000
                                ? attachment.text.slice(0, 8000) + '\n...[kesildi]'
                                : attachment.text;
                            userContent = `${promptText}\n\n📎 Ek dosya: ${attachment.name}\n\`\`\`\n${clipped}\n\`\`\``;
                        }
                    }

                    this._abort = new AbortController();
                    hist.push({ role: 'user', content: userContent });
                    if (this.activeMode === 'agent' && typeof BerkeAgent !== 'undefined') BerkeAgent.startTask(userContent);

                    const maxHistory = (_o && _o.maxHistory) || parseInt(localStorage.getItem('berkeos_max_history')) || 20;
                    let messages = [
                        { role: 'system', content: systemMessage },
                        ...hist.slice(-maxHistory)
                    ];

                    const isMedia = this.isMediaModel();
                    const tools = ((_o && _o.noTools) || isMedia) ? null : this.getToolDefinitions();
                    const useStreaming = typeof onChunk === 'function' && !isMedia;
                    let toolsDisabled = false;

                    let reply = '';
                    let safety = 0;
                    const loopMax = this.activeMode === 'agent' ? 8 : 5;
                    let loopExhausted = false;

                    while (safety++ < loopMax) {
                        const buildBody = () => isMedia ? ({
                            model: this.model,
                            messages: [{ role: 'user', content: String(promptText || '').slice(0, 1500) }],
                            stream: false
                        }) : ({
                            model: this.model,
                            messages: messages,
                            max_tokens: this.maxTokens,
                            temperature: this.temperature,
                            top_p: this.topP,
                            ...this.penaltyFields(),
                            ...((tools && !toolsDisabled) ? { tools: tools, tool_choice: 'auto' } : {}),
                            ...((_o && !_o._stripped && _o.reasoning) ? this.reasoningFields(_o.reasoning, this.provider, this.model) : {}),
                            ...((_o && !_o._stripped && useStreaming) ? { stream_options: { include_usage: true } } : {}),
                            stream: useStreaming
                        });

                        let response = await BerkeAI.fetchGroqWithRotation(buildBody());

                        if (!response.ok && (response.status === 429 || response.status === 401)
                            && this.autoFallback && !fallbackTried && !isMedia && !(_o && _o.noFallback)) {
                            await Promise.all(Object.keys(this.providers).map(p => ApiKeyManager.init(p)));
                            if (this.providers.openrouter) this.loadOpenRouterModels();
                            this.loadScannedModels('groq'); this.loadScannedModels('gemini');
                            const altProvider = this.otherProvider(this.provider);
                            const altKeys = ApiKeyManager.getAll(altProvider);
                            if (altKeys.length > 0) {
                                fallbackTried = true;
                                usedFallback = true;
                                const failedProviderLabel = this.providers[this.provider].label;
                                this.provider = altProvider;
                                this.apiUrl = this.providers[altProvider].apiUrl;
                                const idx = Math.min(ApiKeyManager.getActiveIndex(altProvider), altKeys.length - 1);
                                this.apiKey = altKeys[idx];
                                this.model = this.providers[altProvider].defaultModel;
                                showNotification(
                                    '🔀 Sağlayıcı Değişti',
                                    `${failedProviderLabel} kotası doldu, geçici olarak ${this.providers[altProvider].label} kullanılıyor.`,
                                    '🔀'
                                );
                                response = await BerkeAI.fetchGroqWithRotation(buildBody());
                            }
                        }

                        if (!response.ok && response.status === 400 && tools && !toolsDisabled) {
                            let errTxt2 = '';
                            try { errTxt2 = await response.clone().text(); } catch (e) {}
                            if (/tool|function/i.test(errTxt2)) {
                                toolsDisabled = true;
                                response = await BerkeAI.fetchGroqWithRotation(buildBody());
                            }
                        }
                        if (!response.ok && response.status === 400 && _o && !_o._stripped) {
                            let errTxt = '';
                            try { errTxt = await response.clone().text(); } catch (e) {}
                            if (/reason|effort|thinking|stream_options|include_usage/i.test(errTxt)) {
                                _o._stripped = true;
                                response = await BerkeAI.fetchGroqWithRotation(buildBody());
                            }
                        }

                        if (!response.ok) {
                            let errorMsg = '';
                            try {
                                const error = await response.json();
                                errorMsg = this.extractErrorMessage(error);
                            } catch (e) {
                                errorMsg = response.statusText || 'Bağlantı hatası';
                            }
                            restoreProvider();
                            if (hist.length && hist[hist.length - 1].role === 'user') hist.pop();
                            if (this.activeMode === 'agent' && typeof BerkeAgent !== 'undefined' && BerkeAgent.fail) { try { BerkeAgent.fail(errorMsg); } catch (e) {} }
                            return {
                                success: false,
                                error: 'API_ERROR',
                                title: `❌ API Hatası (${response.status})`,
                                message: errorMsg
                            };
                        }

                        let choiceContent = '';
                        let toolCalls = null;

                        if (useStreaming) {
                            const streamed = await this.consumeStream(response, onChunk);
                            choiceContent = streamed.content;
                            toolCalls = streamed.toolCalls;
                            if (streamed.usage) this.logTokenUsage(streamed.usage);
                        } else {
                            const data = await response.json();
                            if (data.usage) this.logTokenUsage(data.usage);
                            const choice = data.choices[0]?.message;
                            if (!choice) { reply = 'Boş cevap'; break; }
                            choiceContent = choice.content || '';
                            toolCalls = choice.tool_calls || null;
                        }
                        if (isMedia && choiceContent) {
                            const mi = choiceContent.match(/!\[[^\]\n]*\]\((https?:\/\/[^\s)]+)\)/);
                            if (mi) choiceContent = mi[0];
                        }

                        if (toolCalls && toolCalls.length > 0) {
                            messages.push({
                                role: 'assistant',
                                content: choiceContent || null,
                                tool_calls: toolCalls
                            });

                            for (const call of toolCalls) {
                                if (this.activeMode === 'agent' && typeof BerkeAgent !== 'undefined' && BerkeAgent.isCancelled()) break;
                                let args = {};
                                try { args = JSON.parse(call.function.arguments || '{}'); } catch (e) {}

                                emit('tool', call.function.name, args);
                                this._toolDepth = (this._toolDepth || 0) + 1;
                                let result;
                                try { result = await this.runTool(call.function.name, args); }
                                finally { this._toolDepth = Math.max(0, (this._toolDepth || 1) - 1); }
                                executedActions.push({ name: call.function.name, args, result });

                                const forModel = (typeof AITokenManager !== 'undefined') ? AITokenManager.compressForModel(call.function.name, args, result) : result;
                                messages.push({
                                    role: 'tool',
                                    tool_call_id: call.id,
                                    content: JSON.stringify(forModel)
                                });
                            }
                            emit('analyzing');
                            continue;
                        }

                        reply = choiceContent;
                        break;
                    }
                    if (!reply && safety > loopMax) {
                        reply = '⚠️ Adım sınırına ulaşıldı: yapılan işlemler yukarıda listelendi, ancak model son cevabını üretemedi.';
                    }

                    const endTime = performance.now();
                    const duration = Math.round(endTime - startTime);

                    hist.push({ role: 'assistant', content: reply });
                    { const keep = Math.max(100, 4 * (parseInt(localStorage.getItem('berkeos_max_history')) || 20)); if (hist.length > keep) hist.splice(0, hist.length - keep); }
                    this.lastActions = executedActions;
                    if (this.activeMode === 'agent' && typeof BerkeAgent !== 'undefined') this._finishAgentTask(reply);
                    const usedModel = this.model;
                    const usedProviderLabel = this.providers[this.provider].label;
                    restoreProvider();

                    if (_o && typeof _o.onUsage === 'function' && !_o._usageSeen && typeof AITokenManager !== 'undefined') {
                        try { _o.onUsage({ prompt_tokens: AITokenManager.estimateTokens(messages), completion_tokens: AITokenManager.estimateTokens(reply), estimated: true }); } catch (e) {}
                    }
                    return {
                        success: true,
                        reply: reply,
                        duration: duration,
                        model: usedModel,
                        provider: usedProviderLabel,
                        usedFallback: usedFallback,
                        actions: executedActions,
                        tokens: this.totalTokensUsed
                    };

                } catch (error) {
                    const aborted = error && error.name === 'AbortError';
                    if (this.activeMode === 'agent' && typeof BerkeAgent !== 'undefined') BerkeAgent.fail(aborted ? 'İstek iptal edildi' : (error.message || 'Bağlantı hatası'));
                    if (hist.length && hist[hist.length - 1].role === 'user') hist.pop();
                    restoreProvider();
                    return {
                        success: false,
                        error: aborted ? 'ABORTED' : 'NETWORK_ERROR',
                        title: aborted ? '⏹️ İptal edildi' : '🌐 Bağlantı Hatası',
                        message: error.message || 'İnternet bağlantınızı kontrol edin.'
                    };
                }
            },

            buildSystemMessage: function(context) {
                const user = SystemUsers.find(BerkeOS.store.user);
                const isRoot = this.mode === 'root';

                return `Sen BerkeAI'sin, BerkeOS v7 Ultimate'un asistanısın.
Kullanıcı: ${BerkeOS.store.user} (${user?.role || 'User'}) | Mod: ${isRoot ? 'ROOT' : 'USER'} | Klasör: ${VirtualFS.getPathString()}
Donanım: CPU %${hardware.cpu.usage}, RAM %${hardware.ram.usage}/${hardware.ram.total}GB, Disk %${hardware.storage.usage}/${hardware.storage.total}GB, IP ${hardware.network.ip}

Kurallar:
- Güncel bilgi (hava durumu, haber, fiyat, skor, son gelişmeler) gerekiyorsa web_search aracını kullan ve kaynakları belirt.
- Dosya/klasör taşıma için move_path (source=dosya adı, dest=hedef klasör adı), kopyalama için copy_path kullan; taşıma isteğinde asla yeni dosya oluşturma.\n- Sana tanımlı tool'lar dışında hiçbir şeyi "yaptım" deme; yapamıyorsan söyle.
${isRoot
  ? '- Root: tüm tool\'ları çağırabilirsin. Yine de BerkeOS sistem klasör/dosyalarına (Windows, Program Files, Sistem, kernel.bin, hal.dll, sürücüler) create_file/write_file/delete_file ile dokunamazsın; bu otomatik reddedilir — kullanıcıya Explorer/Terminal kullanmasını söyle.'
  : '- User modundasın: kapatma/pencere kapatma-tümü/kullanıcı yönetimi/sistem dosyası silme tool\'ların yok. İstenirse "/root ile root moda geç" de.'}
- Kısa, net, kibar cevap ver; kod varsa kısaca açıkla; güvenlik riskine dikkat çek.
${context ? `\nBağlam: ${JSON.stringify(context)}` : ''}`;
            },

            logTokenUsage: function(usage) {
                if (!usage) return;
                if (this._o && typeof this._o.onUsage === 'function') { try { this._o.onUsage(usage); } catch (e) {} }
                if (typeof AITokenManager !== 'undefined') AITokenManager.logRequestUsage(usage);
                const total = usage.prompt_tokens + usage.completion_tokens;
                const cost = this.provider === 'local' ? 0 : (usage.prompt_tokens / 1000000 * 0.24) + (usage.completion_tokens / 1000000 * 0.24);

                this.totalTokensUsed += total;
                this.totalCost += cost;

                if (!this.tokensByProvider) this.tokensByProvider = {};
                if (!this.costByProvider) this.costByProvider = {};
                const p = this.provider;
                this.tokensByProvider[p] = (this.tokensByProvider[p] || 0) + total;
                this.costByProvider[p] = (this.costByProvider[p] || 0) + cost;

                try {
                    localStorage.setItem('berkeos_total_tokens', this.totalTokensUsed);
                    localStorage.setItem('berkeos_total_cost', this.totalCost);
                    localStorage.setItem('berkeos_tokens_by_provider', JSON.stringify(this.tokensByProvider));
                    localStorage.setItem('berkeos_cost_by_provider', JSON.stringify(this.costByProvider));
                } catch (e) {}

                const tokenEl = document.getElementById('api-token-usage');
                const costEl = document.getElementById('api-cost');

                if (tokenEl) tokenEl.textContent = `${this.totalTokensUsed} tokens (bugün: ${total})`;
                if (costEl) costEl.textContent = `$${this.totalCost.toFixed(4)}`;

                const providerTokenEl = document.getElementById('api-token-usage-provider');
                const providerCostEl = document.getElementById('api-cost-provider');
                if (providerTokenEl) providerTokenEl.textContent = `${this.tokensByProvider[p] || 0} tokens`;
                if (providerCostEl) providerCostEl.textContent = `$${(this.costByProvider[p] || 0).toFixed(4)}`;
            },

            setMode: function(mode, preVerified = false) {
                if (mode === 'root') {
                    if (!preVerified) {
                        const pwd = prompt('🔓 Root moda geçmek için şifre girin:');
                        if (pwd === null) return { success: false, message: 'İptal edildi.' };
                        if (!RootAccess.verify(pwd)) {
                            showNotification('❌ Hata', 'Yanlış şifre!', '❌');
                            return { success: false, message: 'Yanlış şifre!' };
                        }
                    }
                    this.mode = 'root';
                    const label = document.getElementById('ai-mode-label');
                    if (label) {
                        label.textContent = '(Root)';
                        label.className = 'mode-label root';
                    }
                    this.rootSession = {
                        start: Date.now(),
                        expiry: Date.now() + (30 * 60 * 1000)
                    };
                    showNotification('🔓 Root Mod', 'BerkeAI root moda geçti! Oturum: 30 dakika.', '🔓');
                    return { success: true, message: 'Root moda geçildi!' };
                } else {
                    this.mode = 'user';
                    const label = document.getElementById('ai-mode-label');
                    if (label) {
                        label.textContent = '(User)';
                        label.className = 'mode-label';
                    }
                    this.rootSession = null;
                    showNotification('🔒 User Mod', 'BerkeAI user moda geçti.', '🔒');
                    return { success: true, message: 'User moda geçildi!' };
                }
            },

            clearHistory: function() {
                this.conversationHistory = [];
                showNotification('🧹 Temizlendi', 'Konuşma geçmişi temizlendi.', '🧹');
                return { success: true, message: 'Geçmiş temizlendi!' };
            },

            getHistory: function() {
                return this.conversationHistory;
            },

            executeSystemCommand: async function(command) {
                if (this.mode !== 'root') {
                    return '❌ Bu komut root yetkisi gerektirir!';
                }

                if (this.rootSession && Date.now() > this.rootSession.expiry) {
                    this.mode = 'user';
                    this.rootSession = null;
                    const label = document.getElementById('ai-mode-label');
                    if (label) {
                        label.textContent = '(User)';
                        label.className = 'mode-label';
                    }
                    return '⏰ Root oturumu sona erdi. Tekrar giriş yapın.';
                }

                const commands = {
                    'list_users': async () => {
                        const users = SystemUsers.getAll();
                        return `👥 SİSTEM KULLANICILARI\n${'═'.repeat(40)}\n` +
                            users.map(u =>
                                `👤 ${u.name} (${u.role}) - ${u.lastLogin || 'Hiç giriş yapmadı'}`
                            ).join('\n');
                    },
                    'system_info': async () => {
                        return `🖥️ SİSTEM BİLGİLERİ\n${'═'.repeat(40)}\n` +
                            `OS: BerkeOS v7 Ultimate\n` +
                            `Kullanıcı: ${BerkeOS.store.user}\n` +
                            `CPU: ${hardware.cpu.model} (%${hardware.cpu.usage})\n` +
                            `RAM: ${hardware.ram.total} GB (%${hardware.ram.usage})\n` +
                            `Depolama: ${hardware.storage.total} GB (%${hardware.storage.usage})\n` +
                            `GPU: ${hardware.gpu.model}\n` +
                            `IP: ${hardware.network.ip}`;
                    },
                    'delete_user': async (username) => {
                        if (!username) return '❌ Kullanıcı adı gerekli!';
                        if (username === 'Berke') return '❌ Berke kullanıcısı silinemez!';
                        const result = SystemUsers.delete(username);
                        return result ? `✅ ${username} silindi!` : `❌ ${username} bulunamadı!`;
                    },
                    'create_user': async (username, role = 'user') => {
                        if (!username) return '❌ Kullanıcı adı gerekli!';
                        const result = SystemUsers.create(username, { role });
                        return result ? `✅ ${username} oluşturuldu!` : `❌ ${username} zaten var!`;
                    }
                };

                const parts = command.split(' ');
                const cmd = parts[0];
                const args = parts.slice(1);

                if (commands[cmd]) {
                    return await commands[cmd](...args);
                }

                return `❌ Bilinmeyen komut: ${cmd}`;
            }
        };

        function togglePlanModeUI() {
            const active = BerkeAI.togglePlanMode();
            const btn = document.getElementById('ai-plan-mode-btn');
            if (btn) btn.classList.toggle('active', active);
            showNotification(
                active ? '🗺️ Plan Modu Açık' : '🗺️ Plan Modu Kapalı',
                active ? 'BerkeAI artık işlem yapmadan önce planını onayına sunacak.' : 'BerkeAI eylemleri artık doğrudan gerçekleştirecek.',
                '🗺️'
            );
        }

        document.addEventListener('DOMContentLoaded', () => {
            const btn = document.getElementById('ai-plan-mode-btn');
            if (btn) btn.classList.toggle('active', BerkeAI.planMode);
        });

        function renderPlanCard(body, steps) {
            const planMsg = document.createElement('div');
            planMsg.className = 'msg ai-plan';
            const stepsHtml = steps.map(s => `<div class="plan-step">${Security.escapeHtml(s.label)}</div>`).join('');
            planMsg.innerHTML = `
                <div class="plan-title">📋 BerkeAI şunu yapmak istiyor:</div>
                ${stepsHtml}
                <div class="plan-actions">
                    <button class="plan-approve">✅ Onayla ve Çalıştır</button>
                    <button class="plan-cancel">❌ İptal</button>
                </div>
            `;
            body.appendChild(planMsg);
            body.scrollTop = body.scrollHeight;

            planMsg.querySelector('.plan-cancel').onclick = () => {
                BerkeAI.cancelPendingPlan();
                planMsg.querySelector('.plan-actions').innerHTML = '<span style="font-size:11.5px;color:#888;">İptal edildi, hiçbir işlem çalıştırılmadı.</span>';
            };
            planMsg.querySelector('.plan-approve').onclick = async () => {
                planMsg.querySelector('.plan-actions').innerHTML = '<span style="font-size:11.5px;color:#00D4FF;">⏳ Çalıştırılıyor...</span>';
                const result = await BerkeAI.executePendingPlan();
                if (result.success) {
                    renderToolActionsCard(body, null, result.actions || []);
                    const finalMsg = document.createElement('div');
                    finalMsg.className = 'msg ai';
                    if (result.reply) renderAIReplyInto(finalMsg, result.reply); else finalMsg.innerHTML = '<i>(işlem tamamlandı)</i>';
                    body.appendChild(finalMsg);
                } else {
                    const errorMsg = document.createElement('div');
                    errorMsg.className = 'msg error';
                    errorMsg.textContent = `❌ ${result.title}\n${result.message}`;
                    body.appendChild(errorMsg);
                }
                body.scrollTop = body.scrollHeight;
            };
        }

        async function captureScreenForAI() {
            if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
                showNotification('❌ Desteklenmiyor', 'Bu tarayıcı ekran yakalamayı desteklemiyor.', '❌');
                return;
            }
            if (!BerkeAI.modelSupportsVision()) {
                showNotification('👁️ Görsel Model Gerekli', "Ekranı görebilmem için Ayarlar > Yapay Zeka'dan görsel destekli bir modele (Gemini) geçmen gerekiyor.", '👁️');
                return;
            }
            const allowed = await AppPermissions.request('berkeai', ['screen']);
            if (!allowed.screen) return;
            try {
                const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
                AppPermissions.track('berkeai', 'screen', { stream });
                const track = stream.getVideoTracks()[0];
                const video = document.createElement('video');
                video.srcObject = stream;
                await video.play();
                await new Promise(r => setTimeout(r, 250));
                const canvas = document.createElement('canvas');
                canvas.width = video.videoWidth;
                canvas.height = video.videoHeight;
                canvas.getContext('2d').drawImage(video, 0, 0);
                const dataUrl = canvas.toDataURL('image/png');
                track.stop();

                aiPendingAttachment = { kind: 'image', dataUrl, name: 'ekran_yakalama_' + Date.now() + '.png' };
                renderAIAttachmentPreview();
                showNotification('👁️ Ekran Yakalandı', 'Şimdi ne istediğini yaz ve gönder (örn: "bu penceredeki hatayı bul").', '👁️');
                const input = document.getElementById('ai-input');
                if (input) input.focus();
            } catch (e) {
                showNotification('❌ İptal edildi', e.message, '❌');
            }
        }

        function openBerkeAIWindow(prefill, autoSend) {
            const w = document.getElementById('ai-widget');
            const t0 = document.getElementById('ai-toggle');
            if (w && (BerkeAI.activeMode || 'ai') === 'ai') { w.classList.remove('active'); w.style.display = 'none'; }
            if (t0) t0.classList.add('active');
            window.__baiPending = prefill ? { text: String(prefill), send: !!autoSend } : null;
            openApp('berkeai');
            setTimeout(() => { if (window.BerkeAIApp && typeof BerkeAIApp.consumePending === 'function') BerkeAIApp.consumePending(); }, 120);
        }
        window.openBerkeAIWindow = openBerkeAIWindow;

        function askBerkeAI(prompt) {
            if ((BerkeAI.activeMode || 'ai') === 'ai') { openBerkeAIWindow(prompt, true); return true; }
            const widget = document.getElementById('ai-widget');
            if (widget && (widget.style.display === 'none' || getComputedStyle(widget).display === 'none')) toggleAI();
            const input = document.getElementById('ai-input');
            if (!input || typeof sendAIMessage !== 'function') return false;
            input.value = prompt;
            sendAIMessage();
            return true;
        }
        window.askBerkeAI = askBerkeAI;

        function toggleAI() {
            const widget = document.getElementById('ai-widget');
            const toggle = document.getElementById('ai-toggle');
            if ((BerkeAI.activeMode || 'ai') === 'ai') { openBerkeAIWindow(); return; }
            if (!widget.classList.contains('active') && typeof LazyCss !== 'undefined' && !LazyCss.isLoaded('ai-widget')) {
                LazyCss.ensure('ai-widget').then(toggleAI);
                return;
            }
            widget.classList.toggle('active');
            toggle.classList.toggle('active');

            if (widget.classList.contains('active')) {
                widget.style.display = 'flex';
                document.getElementById('ai-input').focus();
                updateAIStatus();
            } else {
                widget.style.display = 'none';
            }
        }

        async function switchAiModeInWidget(mode) {
            const savedProvider = localStorage.getItem(mode === 'ai' ? 'berkeos_provider' : 'berkeos_provider_' + mode) || BerkeAI.provider;
            if (typeof ApiKeyManager !== 'undefined' && ApiKeyManager.init) await ApiKeyManager.init(savedProvider);
            const ok = BerkeAI.setMode(mode);
            updateAIStatus();
            if (ok && mode === 'ai') { openBerkeAIWindow(); return; }
            const info = (BerkeAI.modes && BerkeAI.modes[mode]) ? BerkeAI.modes[mode] : { icon: '🧠', label: mode };
            if (ok) {
                showNotification(`${info.icon} ${info.label}`, `Aktif iş: ${info.label} moduna geçildi.`, info.icon);
            } else {
                showNotification('❌ Mod Hatası', `${mode} moduna geçilemedi.`, '❌');
            }
        }

        let aiPendingAttachment = null;

        function handleAIFileAttach(inputEl) {
            const file = inputEl.files && inputEl.files[0];
            if (!file) return;

            const MAX_SIZE = 8 * 1024 * 1024;
            if (file.size > MAX_SIZE) {
                showNotification('❌ Dosya çok büyük', 'En fazla 8MB dosya ekleyebilirsin.', '❌');
                inputEl.value = '';
                return;
            }

            const isImage = file.type.startsWith('image/');
            const reader = new FileReader();

            reader.onload = (e) => {
                if (isImage) {
                    aiPendingAttachment = { kind: 'image', dataUrl: e.target.result, name: file.name };
                } else {
                    aiPendingAttachment = { kind: 'text', text: e.target.result, name: file.name };
                }
                renderAIAttachmentPreview();
            };
            reader.onerror = () => showNotification('❌ Hata', 'Dosya okunamadı.', '❌');

            if (isImage) reader.readAsDataURL(file);
            else reader.readAsText(file);

            inputEl.value = '';
        }

        function removeAIAttachment() {
            aiPendingAttachment = null;
            renderAIAttachmentPreview();
        }

        function renderAIAttachmentPreview() {
            const box = document.getElementById('ai-attachment-preview');
            if (!box) return;

            if (!aiPendingAttachment) {
                box.style.display = 'none';
                box.innerHTML = '';
                return;
            }

            box.style.display = 'flex';
            const name = Security.escapeHtml(aiPendingAttachment.name);
            if (aiPendingAttachment.kind === 'image') {
                box.innerHTML =
                    `<img src="${aiPendingAttachment.dataUrl}" alt="ek">` +
                    `<span class="file-chip">${name}</span>` +
                    `<button class="remove-attachment" onclick="removeAIAttachment()" title="Kaldır">✕</button>`;
            } else {
                box.innerHTML =
                    `<span class="file-chip">📄 ${name}</span>` +
                    `<button class="remove-attachment" onclick="removeAIAttachment()" title="Kaldır">✕</button>`;
            }
        }

        async function sendAIMessage() {
            const input = document.getElementById('ai-input');
            const msg = input.value.trim();
            if (!msg && !aiPendingAttachment) return;

            if (msg.startsWith('/root')) {
                const parts = msg.split(' ');
                const pwd = parts[1] || prompt('🔑 Root şifresini girin:');
                const result = BerkeAI.setMode('root');
                if (result.success) {
                    showNotification('🔓 Root Mod', 'BerkeAI root moda geçti!', '🔓');
                    const aiMsg = document.createElement('div');
                    aiMsg.className = 'msg ai';
                    aiMsg.innerHTML = '✅ Root moda geçildi! Artık sistemin kralısın. 👑';
                    document.getElementById('ai-chat-body').appendChild(aiMsg);
                    updateAIStatus();
                } else {
                    showNotification('❌ Hata', result.message, '❌');
                }
                input.value = '';
                return;
            }

            if (msg === '/unroot') {
                BerkeAI.setMode('user');
                showNotification('🔒 User Mod', 'BerkeAI user moda geçti.', '🔒');
                const aiMsg = document.createElement('div');
                aiMsg.className = 'msg ai';
                aiMsg.innerHTML = '✅ User moda geçildi. 🔒';
                document.getElementById('ai-chat-body').appendChild(aiMsg);
                updateAIStatus();
                input.value = '';
                return;
            }

            if (msg === '/status') {
                const statusMsg = document.createElement('div');
                statusMsg.className = 'msg ai';
                const isRoot = BerkeAI.mode === 'root';
                statusMsg.innerHTML = `
                    🧠 <b>BerkeAI Durumu</b><br>
                    📌 Mod: <b>${BerkeAI.mode.toUpperCase()}</b> ${isRoot ? '👑' : '🔒'}<br>
                    🔑 API: ${BerkeAI.apiKey && BerkeAI.apiKey.trim() !== '' ? '✅ Bağlı' : '❌ Anahtar gerekli'}<br>
                    🤖 Model: ${BerkeAI.model}<br>
                    💬 Konuşma: ${BerkeAI.conversationHistory.length} mesaj
                `;
                document.getElementById('ai-chat-body').appendChild(statusMsg);
                input.value = '';
                return;
            }

            if (!BerkeAI.apiKey || BerkeAI.apiKey.trim() === '') {
                showNotification('🔑 API Anahtarı Gerekli',
                    t('ai.key_missing_msg', 'Ayarlar > API Anahtarı bölümünden anahtarınızı ekleyin.'), '');
                return;
            }

            const body = document.getElementById('ai-chat-body');
            const attachment = aiPendingAttachment;

            const userMsg = document.createElement('div');
            userMsg.className = 'msg user';
            userMsg.textContent = msg || (attachment ? `📎 ${attachment.name}` : '');
            if (attachment && attachment.kind === 'image') {
                const img = document.createElement('img');
                img.src = attachment.dataUrl;
                img.className = 'attached-image';
                userMsg.appendChild(img);
            } else if (attachment && attachment.kind === 'text') {
                const chip = document.createElement('div');
                chip.style.cssText = 'font-size:11px;opacity:0.7;margin-top:4px;';
                chip.textContent = `📄 ${attachment.name}`;
                userMsg.appendChild(chip);
            }
            body.appendChild(userMsg);
            input.value = '';
            removeAIAttachment();
            body.scrollTop = body.scrollHeight;

            if (BerkeAI.planMode) {
                const thinkingMsg = document.createElement('div');
                thinkingMsg.className = 'msg ai';
                thinkingMsg.textContent = '⏳ Plan hazırlanıyor...';
                body.appendChild(thinkingMsg);
                body.scrollTop = body.scrollHeight;

                try {
                    const planStopBtn = document.getElementById('ai-stop-btn');
                    if (planStopBtn) planStopBtn.style.display = '';
                    let result;
                    try { result = await BerkeAI.proposePlan(msg, attachment); }
                    finally { if (planStopBtn) planStopBtn.style.display = 'none'; }
                    thinkingMsg.remove();
                    if (!result.success) {
                        const errorMsg = document.createElement('div');
                        errorMsg.className = 'msg error';
                        errorMsg.textContent = `❌ ${result.title}\n${result.message}`;
                        body.appendChild(errorMsg);
                    } else if (result.planPending) {
                        renderPlanCard(body, result.steps);
                    } else {
                        const aiMsg = document.createElement('div');
                        aiMsg.className = 'msg ai';
                        if (result.reply) renderAIReplyInto(aiMsg, result.reply); else aiMsg.innerHTML = '<i>(cevap yok)</i>';
                        body.appendChild(aiMsg);
                    }
                } catch (error) {
                    thinkingMsg.remove();
                    const errorMsg = document.createElement('div');
                    errorMsg.className = 'msg error';
                    errorMsg.textContent = `❌ Hata: ${error.message}`;
                    body.appendChild(errorMsg);
                }
                body.scrollTop = body.scrollHeight;
                return;
            }

            const aiMsg = document.createElement('div');
            aiMsg.className = 'msg ai streaming';
            aiMsg.textContent = '▋';
            body.appendChild(aiMsg);
            body.scrollTop = body.scrollHeight;

            let streamedText = '';
            let chunkFramePending = false;
            const onChunk = (delta) => {
                streamedText += delta;
                if (chunkFramePending) return;
                chunkFramePending = true;
                requestAnimationFrame(() => {
                    chunkFramePending = false;
                    if (!aiMsg.isConnected || !aiMsg.classList.contains('streaming')) return;
                    aiMsg.textContent = streamedText + '▋';
                    body.scrollTop = body.scrollHeight;
                });
            };

            try {
                const stopBtn = document.getElementById('ai-stop-btn');
                if (stopBtn) stopBtn.style.display = '';
                let result;
                try { result = await BerkeAI.ask(msg, {}, onChunk, attachment); }
                finally { if (stopBtn) stopBtn.style.display = 'none'; }

                if (result.success) {
                    aiMsg.classList.remove('streaming');

                    renderToolActionsCard(body, aiMsg, result.actions || []);

                    if (result.reply) renderAIReplyInto(aiMsg, result.reply); else aiMsg.innerHTML = '<i>(sadece işlem yapıldı)</i>';

                    if (result.duration) {
                        const info = document.createElement('div');
                        info.className = 'msg ai';
                        info.style.cssText =
                            'font-size:11px;color:#666;align-self:flex-start;padding:4px 8px;';
                        info.textContent = `⏱️ ${result.duration}ms • ${result.model}`;
                        body.appendChild(info);
                    }
                } else {
                    aiMsg.remove();
                    const errorMsg = document.createElement('div');
                    errorMsg.className = 'msg error';
                    errorMsg.textContent = `❌ ${result.title}\n${result.message}`;
                    body.appendChild(errorMsg);
                }
            } catch (error) {
                aiMsg.remove();
                const errorMsg = document.createElement('div');
                errorMsg.className = 'msg error';
                errorMsg.textContent = `❌ Hata: ${error.message}`;
                body.appendChild(errorMsg);
            }

            body.scrollTop = body.scrollHeight;
        }
