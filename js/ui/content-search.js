(function () {
    'use strict';

    const MAX_FILE_CHARS = 400000;
    const MAX_RESULTS    = 20;
    const TIME_BUDGET_MS = 150;
    const MIN_QUERY_LEN  = 2;

    const TR_MAP = { 'İ': 'i', 'I': 'i', 'ı': 'i', 'Ç': 'c', 'ç': 'c', 'Ğ': 'g', 'ğ': 'g',
                     'Ö': 'o', 'ö': 'o', 'Ş': 's', 'ş': 's', 'Ü': 'u', 'ü': 'u' };

    function fold(s) {
        return String(s).replace(/[İIıÇçĞğÖöŞşÜü]/g, c => TR_MAP[c]).toLowerCase();
    }

    function parseTerms(query) {
        const terms = [];
        const re = /"([^"]+)"|(\S+)/g;
        let m;
        while ((m = re.exec(String(query || '')))) {
            const t = (m[1] || m[2] || '').trim();
            if (t) terms.push(fold(t));
        }
        return terms.slice(0, 6);
    }

    function looksLikeText(c) {
        if (typeof c !== 'string' || !c) return false;
        if (c.length > MAX_FILE_CHARS) return false;
        if (c.startsWith('data:')) return false;
        return c.indexOf('\u0000') === -1;
    }

    function searchTree(root, query, opts) {
        opts = opts || {};
        const terms = parseTerms(query);
        if (!terms.length || terms.join('').length < MIN_QUERY_LEN) return [];
        const now = opts.now || (() => Date.now());
        const t0 = now();
        const out = [];
        let timedOut = false;

        const walk = (node, dirPath) => {
            if (!node || node.type !== 'folder' || !node.children || timedOut) return;
            for (const name of Object.keys(node.children)) {
                if (out.length >= MAX_RESULTS) return;
                if (now() - t0 > TIME_BUDGET_MS) { timedOut = true; return; }
                const child = node.children[name];
                if (!child) continue;
                if (child.type === 'folder') { walk(child, dirPath.concat(name)); continue; }
                if (child.type !== 'file' || !looksLikeText(child.content)) continue;

                const folded = fold(child.content);
                if (!terms.every(t => folded.indexOf(t) !== -1)) continue;

                const pos = folded.indexOf(terms[0]);
                const lineStart = child.content.lastIndexOf('\n', pos - 1) + 1;
                let lineEnd = child.content.indexOf('\n', pos);
                if (lineEnd === -1) lineEnd = child.content.length;
                const line = child.content.slice(lineStart, lineEnd);
                const lineNo = child.content.slice(0, lineStart).split('\n').length;
                const hitAt = pos - lineStart;
                const from = Math.max(0, hitAt - 30);
                out.push({
                    name, type: 'file',
                    dirPath: dirPath.slice(),
                    pathString: 'C:\\BerkeOS\\' + dirPath.join('\\'),
                    lineNo,
                    before: (from > 0 ? '…' : '') + line.slice(from, hitAt),
                    hit: line.slice(hitAt, hitAt + terms[0].length),
                    after: line.slice(hitAt + terms[0].length, hitAt + terms[0].length + 60) +
                           (line.length > hitAt + terms[0].length + 60 ? '…' : '')
                });
            }
        };
        walk(root, []);
        out.timedOut = timedOut;
        return out;
    }

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = { fold, parseTerms, searchTree };
    }
    if (typeof window === 'undefined') return;

    window.ContentSearch = { fold, parseTerms, searchTree,
        search: q => (typeof VirtualFS !== 'undefined') ? searchTree(VirtualFS.root, q) : [] };

    let timer = null, token = 0;

    function renderContentSection(query) {
        const myToken = ++token;
        clearTimeout(timer);
        const q = String(query || '').trim();
        if (q.length < MIN_QUERY_LEN || /^(tag:|#)/i.test(q)) return;
        timer = setTimeout(() => {
            if (myToken !== token) return;
            const container = document.getElementById('start-file-list');
            if (!container) return;
            const results = window.ContentSearch.search(q);
            container.querySelectorAll('.sfl-content').forEach(n => n.remove());
            if (!results.length) return;

            const base = (typeof globalSearchLastResults !== 'undefined') ? globalSearchLastResults.length : 0;
            if (typeof globalSearchLastResults !== 'undefined') results.forEach(r => globalSearchLastResults.push(r));

            const esc = s => Security.escapeHtml(s);
            const wrap = document.createElement('div');
            wrap.className = 'sfl-content';
            wrap.innerHTML = `
                <div class="sfl-header">${t('search.content_header', 'Dosya içinde')} (${results.length}${results.timedOut ? '+' : ''})</div>
                ${results.slice(0, 6).map((r, i) => `
                    <div class="sfl-item" onclick="globalSearchResultClick(${base + i})">
                        <div class="sfl-name">${esc(r.name)} <span class="sfl-line">:${r.lineNo}</span></div>
                        <div class="sfl-snip">${esc(r.before)}<mark>${esc(r.hit)}</mark>${esc(r.after)}</div>
                        <div class="sfl-path">${esc(r.pathString)}</div>
                    </div>`).join('')}`;
            container.appendChild(wrap);
        }, 220);
    }

    document.addEventListener('DOMContentLoaded', () => {
        if (typeof window.renderGlobalFileResults !== 'function') return;
        const orig = window.renderGlobalFileResults;
        window.renderGlobalFileResults = function (query) {
            orig(query);
            renderContentSection(query);
        };
    });
})();
