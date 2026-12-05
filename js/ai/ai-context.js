const AIContext = {
    _index: {},
    _lastBuilt: 0,
    _REBUILD_MIN_INTERVAL: 4000,

    SENSITIVE_NAME_PATTERNS: [
        /api-?key-?manager/i, /secure-?storage/i, /password-?manager/i,
        /\.env$/i, /secret/i, /credential/i
    ],

    _djb2: function(str) {
        let h = 5381;
        for (let i = 0; i < str.length; i++) h = ((h << 5) + h) + str.charCodeAt(i);
        return (h >>> 0).toString(36);
    },

    _isSensitive: function(path) {
        return this.SENSITIVE_NAME_PATTERNS.some(re => re.test(path));
    },

    _walk: function(node, path, out) {
        if (!node || !node.children) return out;
        for (const [name, child] of Object.entries(node.children)) {
            const p = path ? `${path}/${name}` : name;
            if (child.type === 'folder') {
                this._walk(child, p, out);
            } else if (child.type === 'file') {
                out[p] = child;
            }
        }
        return out;
    },

    _extractSymbols: function(content) {
        const imports = [];
        const exports = [];
        const functions = [];
        const classes = [];
        try {
            let m;
            const importRe = /(?:import\s+.*?from\s+|require\()\s*['"]([^'"]+)['"]/g;
            while ((m = importRe.exec(content))) imports.push(m[1]);
            const exportRe = /export\s+(?:default\s+)?(?:function|class|const|let|var)\s+([A-Za-z0-9_$]+)/g;
            while ((m = exportRe.exec(content))) exports.push(m[1]);
            const fnRe = /function\s+([A-Za-z0-9_$]+)\s*\(/g;
            while ((m = fnRe.exec(content))) functions.push(m[1]);
            const methodRe = /^\s*([A-Za-z0-9_$]+)\s*:\s*(?:async\s*)?function/gm;
            while ((m = methodRe.exec(content))) functions.push(m[1]);
            const classRe = /class\s+([A-Za-z0-9_$]+)/g;
            while ((m = classRe.exec(content))) classes.push(m[1]);
        } catch (e) {  }
        return {
            imports: [...new Set(imports)].slice(0, 30),
            exports: [...new Set(exports)].slice(0, 30),
            functions: [...new Set(functions)].slice(0, 40),
            classes: [...new Set(classes)].slice(0, 20)
        };
    },

    buildIndex: function(force) {
        if (typeof VirtualFS === 'undefined' || !VirtualFS.root) return this._index;
        const now = Date.now();
        if (!force && (now - this._lastBuilt) < this._REBUILD_MIN_INTERVAL) return this._index;
        this._lastBuilt = now;

        const files = this._walk(VirtualFS.root, '', {});
        const seen = new Set();

        for (const [path, node] of Object.entries(files)) {
            seen.add(path);
            if (this._isSensitive(path)) continue;
            const content = typeof node.content === 'string' ? node.content : '';
            const hash = this._djb2(content);
            const cached = this._index[path];
            if (cached && cached.hash === hash) continue;

            const ext = (path.split('.').pop() || '').toLowerCase();
            const isCode = ['js', 'ts', 'jsx', 'tsx', 'json', 'css', 'html'].includes(ext);
            const symbols = isCode ? this._extractSymbols(content) : { imports: [], exports: [], functions: [], classes: [] };

            this._index[path] = {
                hash,
                type: ext || 'file',
                size: content.length,
                modified: node.modified || null,
                ...symbols
            };
        }
        for (const path of Object.keys(this._index)) {
            if (!seen.has(path)) delete this._index[path];
        }
        return this._index;
    },

    looksProjectAware: function(text) {
        if (!text || typeof text !== 'string') return false;
        const t = text.toLowerCase();
        if (/\.(js|ts|jsx|tsx|json|css|html)\b/.test(t)) return true;
        const kw = [
            'dosya', 'dosyada', 'dosyasındaki', 'kod', 'kodda', 'proje', 'projede',
            'bug', 'hata', 'error', 'düzelt', 'fix', 'analiz et', 'incele',
            'fonksiyon', 'function', 'class', 'terminal', 'editör', 'editor',
            'vfs', 'sistem', 'sistemi', 'değiştir', 'refactor', 'implement',
            'ekle', 'yaz', 'pipe', 'import', 'export', 'dependency', 'bağımlılık'
        ];
        return kw.some(k => t.includes(k));
    },

    scoreFile: function(path, entry, query) {
        const q = query.toLowerCase();
        const baseName = path.split('/').pop().toLowerCase();
        let score = 0;
        if (q.includes(baseName.replace(/\.[a-z0-9]+$/, ''))) score += 0.5;
        if (q.includes(path.toLowerCase())) score += 0.3;
        const words = q.split(/[^a-z0-9_$]+/i).filter(w => w.length > 2);
        for (const w of words) {
            if (baseName.includes(w)) score += 0.15;
            if ((entry.functions || []).some(f => f.toLowerCase() === w)) score += 0.25;
            if ((entry.classes || []).some(c => c.toLowerCase() === w)) score += 0.25;
            if ((entry.exports || []).some(e => e.toLowerCase() === w)) score += 0.15;
        }
        if (entry.modified) {
            const ageMs = Date.now() - new Date(entry.modified).getTime();
            if (ageMs < 1000 * 60 * 30) score += 0.1;
        }
        return Math.min(1, Math.round(score * 100) / 100);
    },

    getRelevantFiles: function(query, limit) {
        limit = limit || 6;
        this.buildIndex(false);
        const scored = Object.entries(this._index)
            .map(([path, entry]) => ({ path, score: this.scoreFile(path, entry, query || ''), entry }))
            .filter(r => r.score > 0)
            .sort((a, b) => b.score - a.score)
            .slice(0, limit);
        return scored;
    },

    buildRelevanceHint: function(promptText) {
        if (!this.looksProjectAware(promptText)) return '';
        if (typeof VirtualFS === 'undefined') return '';
        const relevant = this.getRelevantFiles(promptText, 6);
        if (!relevant.length) return '';
        const lines = relevant.map(r => `- ${r.path} (${r.entry.type}, ~${r.entry.size}b)`);
        return '\n\n[Otomatik proje bağlamı — bütün proje gönderilmedi, sadece muhtemelen ilgili dosyalar listelendi. ' +
            'İçeriğe ihtiyacın varsa read_file ile gerçek içeriği al:]\n' + lines.join('\n');
    },

    extractRelevantRange: function(content, opts) {
        opts = opts || {};
        const maxChars = opts.maxChars || 4000;
        if (!content || content.length <= maxChars) return { text: content, truncated: false };

        const symbol = opts.symbol;
        if (symbol) {
            const idx = content.indexOf(symbol);
            if (idx !== -1) {
                const pad = Math.floor(maxChars / 2);
                const start = Math.max(0, idx - pad);
                const end = Math.min(content.length, idx + pad);
                const slice = content.slice(start, end);
                return {
                    text: `[... dosyanın "${symbol}" etrafındaki bölümü, tam dosya değil ...]\n${slice}\n[... devamı kesildi ...]`,
                    truncated: true
                };
            }
        }
        const half = Math.floor(maxChars / 2);
        const head = content.slice(0, half);
        const tail = content.slice(-half);
        return {
            text: `${head}\n\n[... orta kısım kesildi, toplam ${content.length} karakter ...]\n\n${tail}`,
            truncated: true
        };
    },

    debugSummary: function() {
        const files = Object.keys(this._index);
        return {
            fileCount: files.length,
            lastBuilt: this._lastBuilt,
            files: files.slice(0, 50)
        };
    }
};
