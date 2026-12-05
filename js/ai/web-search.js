const WebSearch = {
    ORDER: ['gemini', 'groq', 'openrouter'],
    cache: new Map(),

    _fail: function (error, status) {
        return { success: false, error: String(error || 'error'), retryKey: status === 429 || status === 401 || status === 403 };
    },
    _errMsg: async function (res) {
        try { const j = await res.json(); const e = Array.isArray(j) ? j[0] : j; return (e && e.error && (e.error.message || e.error)) || res.statusText; }
        catch (e) { return res.statusText || ('HTTP ' + res.status); }
    },
    _model: function (p, def) {
        try { return localStorage.getItem('berkeos_model_' + p) || def; } catch (e) { return def; }
    },

    _gemini: async function (q, key) {
        const model = this._model('gemini', (BerkeAI.providers.gemini || {}).defaultModel || 'gemini-3.5-flash');
        const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent';
        const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
            body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: q }] }], tools: [{ google_search: {} }] })
        });
        if (!res.ok) return this._fail('Gemini ' + res.status + ': ' + await this._errMsg(res), res.status);
        const data = await res.json();
        const cand = data.candidates && data.candidates[0];
        const text = ((cand && cand.content && cand.content.parts) || []).map(x => x.text || '').join('').trim();
        const chunks = (cand && cand.groundingMetadata && cand.groundingMetadata.groundingChunks) || [];
        const sources = chunks.map(c => c.web).filter(Boolean).map(w => ({ title: w.title || '', url: w.uri }));
        if (!text) return this._fail('Gemini: boş cevap');
        return { success: true, provider: 'Google (Gemini)', text, sources };
    },

    _groq: async function (q, key) {
        const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: { 'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json' },
            body: JSON.stringify({ model: 'openai/gpt-oss-20b', messages: [{ role: 'user', content: q }], tools: [{ type: 'browser_search' }], tool_choice: 'auto', max_tokens: 2000 })
        });
        if (!res.ok) return this._fail('Groq ' + res.status + ': ' + await this._errMsg(res), res.status);
        const data = await res.json();
        const msg = data.choices && data.choices[0] && data.choices[0].message;
        const text = ((msg && msg.content) || '').trim();
        const sources = [];
        ((msg && msg.executed_tools) || []).forEach(t => {
            const r = t && t.search_results && t.search_results.results;
            (r || []).forEach(x => { if (x && x.url) sources.push({ title: x.title || '', url: x.url }); });
        });
        if (!text) return this._fail('Groq: boş cevap');
        return { success: true, provider: 'Groq (browser_search)', text, sources };
    },

    _openrouter: async function (q, key) {
        const model = this._model('openrouter', 'openrouter/free');
        const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: BerkeAI.openRouterHeaders(key),
            body: JSON.stringify({ model, messages: [{ role: 'user', content: q }], tools: [{ type: 'openrouter:web_search' }], max_tokens: 2000 })
        });
        if (!res.ok) return this._fail('OpenRouter ' + res.status + ': ' + await this._errMsg(res), res.status);
        const data = await res.json();
        const msg = data.choices && data.choices[0] && data.choices[0].message;
        const text = ((msg && msg.content) || '').trim();
        const sources = ((msg && msg.annotations) || []).filter(a => a && a.type === 'url_citation' && a.url_citation)
            .map(a => ({ title: a.url_citation.title || '', url: a.url_citation.url }));
        if (!text) return this._fail('OpenRouter: boş cevap');
        return { success: true, provider: 'OpenRouter (web_search)', text, sources };
    },

    search: async function (query) {
        query = String(query || '').trim();
        if (!query) return { success: false, error: 'Arama sorgusu boş olamaz.' };
        if (typeof Firewall !== 'undefined' && Firewall.isBlocked('assistant')) return { success: false, error: 'Güvenlik Duvarı: BerkeAI için ağ erişimi kapalı.' };
        const c = this.cache.get(query);
        if (c && Date.now() - c.time < 300000) return c.data;

        const errors = [];
        for (const p of this.ORDER) {
            try { await ApiKeyManager.init(p); } catch (e) {}
            const keys = ApiKeyManager.getAll(p);
            if (!keys.length) continue;
            const start = Math.min(ApiKeyManager.getActiveIndex(p), keys.length - 1);
            for (let k = 0; k < keys.length; k++) {
                let r;
                try { r = await this['_' + p](query, keys[(start + k) % keys.length]); }
                catch (e) { r = this._fail(p + ': ' + (e && e.message || e)); }
                if (r.success) { this.cache.set(query, { data: r, time: Date.now() }); return r; }
                errors.push(r.error);
                if (!r.retryKey) break;
            }
        }
        if (typeof DuckDuckGoSearch !== 'undefined') {
            const d = await DuckDuckGoSearch.search(query);
            if (d.success && (d.abstract || (d.relatedTopics && d.relatedTopics.length))) {
                return { success: true, provider: 'DuckDuckGo', text: DuckDuckGoSearch.formatResults(d), sources: [] };
            }
        }
        return { success: false, error: errors.length ? errors.join(' | ') : 'Arama için Gemini, Groq veya OpenRouter API anahtarı gerekli (Ayarlar > Yapay Zeka).' };
    },

    format: function (r) {
        if (!r.success) return '❌ ' + r.error;
        let out = '🔎 ' + r.provider + '\n' + r.text;
        const seen = new Set(), src = [];
        (r.sources || []).forEach(s => { if (s.url && !seen.has(s.url) && src.length < 8) { seen.add(s.url); src.push('- ' + (s.title ? s.title + ': ' : '') + s.url); } });
        if (src.length) out += '\n\nKaynaklar:\n' + src.join('\n');
        return out;
    }
};
window.WebSearch = WebSearch;
