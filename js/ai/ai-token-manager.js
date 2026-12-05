const AITokenManager = {
    CHARS_PER_TOKEN: 4,

    session: {
        estimatedUsed: 0,
        requestCount: 0
    },

    estimateTokens: function(text) {
        if (!text) return 0;
        const str = typeof text === 'string' ? text : JSON.stringify(text);
        return Math.ceil(str.length / this.CHARS_PER_TOKEN);
    },
    estimateInputTokens: function(text) { return this.estimateTokens(text); },
    estimateOutputTokens: function(text) { return this.estimateTokens(text); },

    SAFE_DEFAULT_CONTEXT: 8000,
    getModelContextLimit: function() {
        try {
            if (typeof BerkeAI === 'undefined') return this.SAFE_DEFAULT_CONTEXT;
            const list = (BerkeAI.providers && BerkeAI.providers[BerkeAI.provider] && BerkeAI.providers[BerkeAI.provider].models) || [];
            const found = list.find(m => m.id === BerkeAI.model);
            const ctx = found && (found.ctx || found.context_length);
            return ctx ? Number(ctx) : this.SAFE_DEFAULT_CONTEXT;
        } catch (e) {
            return this.SAFE_DEFAULT_CONTEXT;
        }
    },

    getEstimatedBudget: function() {
        const modelCtx = this.getModelContextLimit();
        return Math.max(4000, Math.floor(modelCtx * 0.6));
    },

    logRequestUsage: function(usage) {
        this.session.requestCount++;
        if (usage && (usage.total_tokens || usage.prompt_tokens)) {
            this.session.estimatedUsed += Number(usage.total_tokens || usage.prompt_tokens || 0);
        }
    },

    _SECRET_PATTERNS: [
        /sk-[A-Za-z0-9]{16,}/g,
        /gsk_[A-Za-z0-9]{16,}/g,
        /AIza[A-Za-z0-9_\-]{20,}/g,
        /ghp_[A-Za-z0-9]{20,}/g,
        /Bearer\s+[A-Za-z0-9._\-]{16,}/gi,
        /(["']?(?:api[_-]?key|password|secret|token)["']?\s*[:=]\s*["'])([^"'\s]{6,})(["'])/gi
    ],
    sanitizeSecrets: function(text) {
        if (!text || typeof text !== 'string') return text;
        let out = text;
        for (const re of this._SECRET_PATTERNS) {
            out = out.replace(re, (match, p1, p2, p3) => {
                if (p1 && p3) return `${p1}[GİZLENDİ]${p3}`;
                return '[GİZLENDİ]';
            });
        }
        return out;
    },

    LARGE_OUTPUT_CHAR_THRESHOLD: 6000,

    _compressLogLikeText: function(text, totalCharsNote) {
        const lines = text.split('\n');
        const errorLines = lines.filter(l => /\b(error|hata|exception|traceback|✗|❌)\b/i.test(l)).slice(0, 15);
        const warnLines = lines.filter(l => /\b(warn|warning|uyarı)\b/i.test(l)).slice(0, 10);
        const headLines = lines.slice(0, 25);
        const tailLines = lines.slice(-15);
        const parts = [
            `[ÇIKTI KISALTILDI — tam veri korunuyor, sadece modele gönderilen temsil küçültüldü]`,
            `Toplam satır: ${lines.length}${totalCharsNote ? `, toplam karakter: ${totalCharsNote}` : ''}`,
            errorLines.length ? `Hata satırları (${errorLines.length}):\n${errorLines.join('\n')}` : null,
            warnLines.length ? `Uyarı satırları (${warnLines.length}):\n${warnLines.join('\n')}` : null,
            `İlk satırlar:\n${headLines.join('\n')}`,
            `Son satırlar:\n${tailLines.join('\n')}`
        ].filter(Boolean);
        return parts.join('\n\n');
    },

    compressToolOutput: function(name, args, message) {
        if (!message || typeof message !== 'string') return message;
        if (message.length <= this.LARGE_OUTPUT_CHAR_THRESHOLD) return message;

        if ((name === 'read_file' || name === 'open_in_editor') && typeof AIContext !== 'undefined') {
            const symbol = (args && (args.symbol || args.query)) || null;
            const range = AIContext.extractRelevantRange(message, { symbol, maxChars: 4000 });
            return range.text;
        }

        return this._compressLogLikeText(message, message.length);
    },

    compressForModel: function(name, args, result) {
        if (!result || typeof result !== 'object') return result;
        let message = typeof result.message === 'string' ? result.message : result.message;
        if (typeof message === 'string') {
            message = this.sanitizeSecrets(message);
            message = this.compressToolOutput(name, args, message);
        }
        return { ...result, message };
    },

    LOOP_WATCHED_TOOLS: ['read_file', 'list_directory', 'search_files', 'get_editor_context', 'run_terminal_command'],
    LOOP_REPEAT_LIMIT: 3,
    _recentCalls: [],

    _signature: function(name, args, resultMessage) {
        const argsStr = (() => { try { return JSON.stringify(args || {}); } catch (e) { return String(args); } })();
        const resHash = AIContext && AIContext._djb2 ? AIContext._djb2(String(resultMessage || '')) : String(resultMessage || '').length;
        return `${name}::${argsStr}::${resHash}`;
    },

    checkLoop: function(name, args) {
        if (!this.LOOP_WATCHED_TOOLS.includes(name)) return { looping: false };
        const argsStr = (() => { try { return JSON.stringify(args || {}); } catch (e) { return String(args); } })();
        const prefix = `${name}::${argsStr}::`;
        const streak = [];
        for (let i = this._recentCalls.length - 1; i >= 0; i--) {
            if (this._recentCalls[i].sig.startsWith(prefix)) streak.push(this._recentCalls[i]);
            else break;
        }
        if (streak.length >= this.LOOP_REPEAT_LIMIT) {
            const sameResultStreak = streak.every(s => s.sig === streak[0].sig);
            if (sameResultStreak) {
                return {
                    looping: true,
                    message: `⏹️ '${name}' aynı parametrelerle ve aynı sonuçla art arda ${streak.length}+ kez çağrıldı. ` +
                        `Muhtemelen bir döngüdesin — farklı bir yaklaşım dene ya da kullanıcıdan yön iste.`
                };
            }
        }
        return { looping: false };
    },

    recordCall: function(name, args, resultMessage) {
        if (!this.LOOP_WATCHED_TOOLS.includes(name)) return;
        this._recentCalls.push({ sig: this._signature(name, args, resultMessage), ts: Date.now() });
        if (this._recentCalls.length > 12) this._recentCalls.shift();
    }
};
