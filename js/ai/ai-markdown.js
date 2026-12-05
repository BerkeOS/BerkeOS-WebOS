(function () {
    'use strict';
    const T = (k, d) => (typeof t === 'function' ? t(k, d || k) : (d || k));
    function h(tag, a, kids) {
        const e = document.createElement(tag);
        if (a) for (const k in a) {
            const v = a[k]; if (v == null || v === false) continue;
            if (k === 'class') e.className = v;
            else if (k === 'text') e.textContent = v;
            else if (k === 'style' && typeof v === 'string') e.style.cssText = v;
            else if (k in e) { try { e[k] = v; } catch (er) { e.setAttribute(k, v); } }
            else e.setAttribute(k, v === true ? '' : v);
        }
        (kids || []).forEach(c => { if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c))); });
        return e;
    }
    const IMG_HOSTS = /^https:\/\/(media|gen|image)\.pollinations\.ai\//i;
    function mdImage(alt, url) {
        if (!IMG_HOSTS.test(url)) return h('a', { href: url, target: '_blank', rel: 'noopener noreferrer', text: alt || url });
        const img = h('img', { src: url, alt: alt || 'image', loading: 'lazy', referrerPolicy: 'no-referrer' });
        img.style.cssText = 'display:block;max-width:100%;max-height:420px;border-radius:12px;margin:6px 0;cursor:zoom-in;background:rgba(127,127,127,.15);min-height:80px';
        img.addEventListener('error', () => { img.replaceWith(h('a', { href: url, target: '_blank', rel: 'noopener noreferrer', text: '🖼️ ' + (alt || url) })); });
        return h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, [img]);
    }
    function inline(text, parent) {
        const re = /(`([^`\n]+)`)|(\*\*([^*\n]+?)\*\*)|(__([^_\n]+?)__)|(~~([^~\n]+?)~~)|(\*([^*\s][^*\n]*?)\*)|(!\[([^\]\n]*)\]\((https:\/\/[^\s)]+)\))|(\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\))|(https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"])/g;
        let last = 0, m;
        while ((m = re.exec(text)) !== null) {
            if (m.index > last) parent.append(document.createTextNode(text.slice(last, m.index)));
            if (m[1]) parent.append(h('code', { class: 'il', text: m[2] }));
            else if (m[3]) { const e = h('strong'); inline(m[4], e); parent.append(e); }
            else if (m[5]) { const e = h('strong'); inline(m[6], e); parent.append(e); }
            else if (m[7]) { const e = h('del'); inline(m[8], e); parent.append(e); }
            else if (m[9]) { const e = h('em'); inline(m[10], e); parent.append(e); }
            else if (m[11]) parent.append(mdImage(m[12], m[13]));
            else if (m[14]) parent.append(h('a', { href: m[16], target: '_blank', rel: 'noopener noreferrer', text: m[15] }));
            else if (m[17]) parent.append(h('a', { href: m[17], target: '_blank', rel: 'noopener noreferrer', text: m[17] }));
            last = m.index + m[0].length;
        }
        if (last < text.length) parent.append(document.createTextNode(text.slice(last)));
    }

    function codeBlock(lang, code) {
        const copyBtn = h('button', { type: 'button', text: T('bai.copy', 'Kopyala') });
        copyBtn.addEventListener('click', () => {
            const done = () => { copyBtn.textContent = '✓ ' + T('bai.copied', 'Kopyalandı'); setTimeout(() => { copyBtn.textContent = T('bai.copy', 'Kopyala'); }, 1400); };
            copyText(code).then(done).catch(() => {});
        });
        return h('div', { class: 'bai-code' }, [
            h('div', { class: 'bai-code-h' }, [h('span', { text: (lang || 'text').toLowerCase() }), copyBtn]),
            h('pre', null, [h('code', { text: code })])
        ]);
    }
    function copyText(text) {
        if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
        return new Promise((res, rej) => {
            try {
                const ta = h('textarea', { value: text, style: 'position:fixed;opacity:0;' });
                document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); res();
            } catch (e) { rej(e); }
        });
    }

    const RE_FENCE = /^\s*```\s*([\w+#.-]*)\s*$/;
    const RE_HEAD = /^(#{1,6})\s+(.*)$/;
    const RE_HR = /^\s*([-*_])(\s*\1){2,}\s*$/;
    const RE_QUOTE = /^\s*>\s?(.*)$/;
    const RE_LI = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
    const RE_TSEP = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;
    const isBlockStart = (l) => RE_FENCE.test(l) || RE_HEAD.test(l) || RE_HR.test(l) || RE_QUOTE.test(l) || RE_LI.test(l);

    function renderMarkdown(src, host) {
        host.textContent = '';
        const lines = String(src || '').replace(/\r\n?/g, '\n').split('\n');
        let i = 0;
        while (i < lines.length) {
            const line = lines[i];
            if (!line.trim()) { i++; continue; }

            let m = RE_FENCE.exec(line);
            if (m) {
                const buf = []; i++;
                while (i < lines.length && !RE_FENCE.test(lines[i])) { buf.push(lines[i]); i++; }
                if (i < lines.length) i++;
                host.append(codeBlock(m[1], buf.join('\n')));
                continue;
            }
            if ((m = RE_HEAD.exec(line))) {
                const e = h('h' + m[1].length); inline(m[2].trim(), e); host.append(e); i++; continue;
            }
            if (RE_HR.test(line)) { host.append(h('hr')); i++; continue; }
            if (RE_QUOTE.test(line)) {
                const buf = [];
                while (i < lines.length && RE_QUOTE.test(lines[i])) { buf.push(RE_QUOTE.exec(lines[i])[1]); i++; }
                const bq = h('blockquote'); renderMarkdown(buf.join('\n'), bq); host.append(bq); continue;
            }
            if (line.includes('|') && i + 1 < lines.length && RE_TSEP.test(lines[i + 1]) && lines[i + 1].includes('-')) {
                const split = (l) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(s => s.trim());
                const head = split(line); i += 2;
                const tb = h('tbody');
                while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
                    const tr = h('tr');
                    split(lines[i]).forEach(c => { const td = h('td'); inline(c, td); tr.append(td); });
                    tb.append(tr); i++;
                }
                const th = h('tr'); head.forEach(c => { const e = h('th'); inline(c, e); th.append(e); });
                host.append(h('div', { class: 'tbl' }, [h('table', null, [h('thead', null, [th]), tb])]));
                continue;
            }
            if ((m = RE_LI.exec(line))) {
                const ordered = /\d/.test(m[2]);
                const root = h(ordered ? 'ol' : 'ul');
                let curItem = null, sub = null;
                while (i < lines.length) {
                    const mm = RE_LI.exec(lines[i]);
                    if (!mm) break;
                    const nested = mm[1].length >= 2 && curItem;
                    const li = h('li'); inline(mm[3], li);
                    if (nested) {
                        if (!sub) { sub = h(/\d/.test(mm[2]) ? 'ol' : 'ul'); curItem.append(sub); }
                        sub.append(li);
                    } else { root.append(li); curItem = li; sub = null; }
                    i++;
                }
                host.append(root); continue;
            }
            const buf = [line]; i++;
            while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) { buf.push(lines[i]); i++; }
            const p = h('p');
            buf.forEach((l, idx) => { if (idx) p.append(h('br')); inline(l, p); });
            host.append(p);
        }
    }

    function highlight(root, term) {
        const marks = [];
        if (!term) return marks;
        const needle = term.toLowerCase();
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
        const nodes = []; let n;
        while ((n = walker.nextNode())) nodes.push(n);
        nodes.forEach(node => {
            const txt = node.nodeValue, low = txt.toLowerCase();
            let idx = low.indexOf(needle); if (idx < 0) return;
            const frag = document.createDocumentFragment(); let pos = 0;
            while (idx >= 0) {
                if (idx > pos) frag.append(document.createTextNode(txt.slice(pos, idx)));
                const mk = h('mark', { text: txt.slice(idx, idx + needle.length) });
                frag.append(mk); marks.push(mk);
                pos = idx + needle.length; idx = low.indexOf(needle, pos);
            }
            if (pos < txt.length) frag.append(document.createTextNode(txt.slice(pos)));
            node.parentNode.replaceChild(frag, node);
        });
        return marks;
    }


    function renderAIReplyInto(el, text) {
        el.classList.add('aimd');
        renderMarkdown(text || '', el);
    }
    window.AIMarkdown = { render: renderMarkdown, highlight: highlight, copyText: copyText };
    window.renderAIReplyInto = renderAIReplyInto;
})();
