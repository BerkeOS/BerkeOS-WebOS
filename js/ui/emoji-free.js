(function () {
    'use strict';
    try { if (localStorage.getItem('berkeos_emoji') === 'on') return; } catch (e) {}
    if (typeof document === 'undefined' || window.__emojiFree) return;
    window.__emojiFree = true;

    const P = {
        moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
        sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
        star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
        sparkles: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
        key: '<circle cx="8" cy="15" r="4"/><path d="m10.8 12.2 9.2-9.2M17 6l3 3M14 9l2 2"/>',
        globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
        folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
        trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
        gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
        lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
        unlock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>',
        search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
        check: '<path d="M20 6 9 17l-5-5"/>',
        x: '<path d="M18 6 6 18M6 6l12 12"/>',
        alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01"/>',
        info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>',
        bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21a2 2 0 0 0 4 0"/>',
        camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/>',
        music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
        gamepad: '<rect x="2" y="6" width="20" height="12" rx="4"/><path d="M6 12h4M8 10v4M15 11h.01M18 13h.01"/>',
        message: '<path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-5.4A8 8 0 1 1 21 12z"/>',
        pencil: '<path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/>',
        file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h6"/>',
        chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
        wrench: '<path d="M14.7 6.3a4 4 0 0 0 5 5L21 17a2.1 2.1 0 0 1-3 3l-5.7-5.7a4 4 0 0 1-5-5l3 3 2-2z"/>',
        save: '<path d="M5 3h11l3 3v15H5zM8 3v5h7V3M8 21v-7h8v7"/>',
        clip: '<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4h6v3H9zM9 12h6M9 16h4"/>',
        pin: '<path d="M12 17v5M9 3h6l-1 6 3 3H7l3-3z"/>',
        volume: '<path d="M11 5 6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
        mute: '<path d="M11 5 6 9H3v6h3l5 4zM16 9l5 6M21 9l-5 6"/>',
        clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
        calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>',
        monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
        phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
        link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
        heart: '<path d="M12 21s-8-5.3-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.7-8 11-8 11z"/>',
        user: '<circle cx="12" cy="7.5" r="4.6"/><path d="M3.5 21.5a8.5 8.5 0 0 1 17 0"/>',
        users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 7 0 0 1 14 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5A7 7 0 0 1 22 20"/>',
        smile: '<circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9.5h.01M15 9.5h.01"/>',
        home: '<path d="m3 11 9-8 9 8M5 10v10h5v-6h4v6h5V10"/>',
        box: '<path d="M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8"/>',
        cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
        bot: '<rect x="2.5" y="8" width="19" height="13" rx="4"/><path d="M12 8V3M8.5 14.5h.01M15.5 14.5h.01"/>',
        palette: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2.2-.6-1.4.2-2.8 1.8-2.8H18a3 3 0 0 0 3-3 9 9 0 0 0-9-10zM7.5 11h.01M10 7.5h.01M14.5 7.5h.01"/>',
        zap: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
        flame: '<path d="M12 22c4 0 7-3 7-7 0-3-2-5-3-7-1 1-2 2-3 2 0-3-1-6-4-8 0 4-4 6-4 12 0 4 3 8 7 8z"/>',
        cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 11.4a1 1 0 0 0 1 .8h9.3a1 1 0 0 0 1-.8L21 7H6"/>',
        battery: '<rect x="2" y="7" width="17" height="10" rx="2"/><path d="M22 11v2M6 10v4"/>',
        radio: '<circle cx="12" cy="12" r="2"/><path d="M8 8a5.7 5.7 0 0 0 0 8M16 8a5.7 5.7 0 0 1 0 8M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14"/>',
        eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
        play: '<path d="M7 4v16l13-8z"/>',
        image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5L5 20"/>',
        film: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>',
        book: '<path d="M4 4h6a3 3 0 0 1 2 1 3 3 0 0 1 2-1h6v15h-6a3 3 0 0 0-2 1 3 3 0 0 0-2-1H4z"/>',
        shield: '<path d="M12 3 4 6v6c0 5 3.4 8.3 8 9 4.6-.7 8-4 8-9V6z"/>',
        trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M12 14v4M8 21h8"/>',
        flag: '<path d="M5 21V4M5 4h12l-2 4 2 4H5"/>',
        fox: '<path d="M3 4l5 3h8l5-3-1 9c0 4-4 8-8 8s-8-4-8-8z"/><path d="M9 14h.01M15 14h.01M10.5 17.5l1.5 1 1.5-1"/>',
        cat: '<path d="M5 3l4 4h6l4-4v10c0 4-3.5 8-7 8s-7-4-7-8z"/><path d="M9 12h.01M15 12h.01M10 16c1 1 3 1 4 0M2 12l4 1M22 12l-4 1"/>',
        rock: '<path d="M4 16l2-7 5-4 6 2 3 6-2 6H8z"/><path d="M11 5l1 6 5 1M6 9l6 2-3 8"/>',
        scissors: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.1 8.1 21 19M8.1 15.9 21 5"/>',
        door: '<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h8"/><path d="M10 12h11M18 9l3 3-3 3"/>',
        window: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M7 6.5h.01M10 6.5h.01"/>',
        dot: '<circle cx="12" cy="12" r="3.5"/><circle cx="12" cy="12" r="9"/>'
    };
    const MAP = {};
    const add = (name, list) => list.split(' ').forEach(e => { MAP[e] = name; });
    add('moon', '🌙 🌛 🌜 🌑 🌒'); add('sun', '☀ 🌞 🌤 ⛅'); add('star', '⭐ 🌟 💫 🏅 🥇'); add('sparkles', '✨ 🎉 🎊 🪄');
    add('key', '🔑 🗝'); add('globe', '🌐 🌍 🌎 🌏 🧭'); add('folder', '📁 📂 🗂 🗃 🗄');
    add('trash', '🗑 🧹'); add('gear', '⚙ 🔩'); add('lock', '🔒 🔐 🔏'); add('unlock', '🔓');
    add('search', '🔍 🔎'); add('check', '✅ ✔ ☑ 👍'); add('x', '❌ ✖ ❎ ⛔ 🚫'); add('alert', '⚠ 🚨 ❗ ❕ ‼');
    add('info', 'ℹ ❓ ❔ 💡'); add('bell', '🔔 🔕'); add('camera', '📷 📸 🎥 📹');
    add('music', '🎵 🎶 🎧 🎤 🎼 🎹 🎸'); add('gamepad', '🎮 🕹 👾 🎲 🎯 🃏 🎰');
    add('message', '💬 🗨 💭 ✉ 📧 📨 📩'); add('pencil', '📝 ✏ ✍ 🖊 🖋 🖌'); add('file', '📄 📃 📜 📑 📰');
    add('chart', '📊 📈 📉'); add('wrench', '🛠 🔧 🔨 ⚒'); add('save', '💾 💿 📀'); add('clip', '📋 📎 🖇');
    add('pin', '📌 📍'); add('volume', '🔊 🔉 📢 📣'); add('mute', '🔇 🔈'); add('clock', '⏱ ⏰ ⏲ ⌚ 🕐 🕑 🕒 ⏳ ⌛ 🕰');
    add('calendar', '📅 📆 🗓'); add('monitor', '🖥 💻 🖨 ⌨ 🖱'); add('phone', '📱 📞 ☎ 📲');
    add('link', '🔗 ⛓'); add('heart', '❤ 💗 💖 💙 💚 💜 🧡 💛 🤍 🖤 💕 💓'); add('user', '👤 🧑 👨 👩 🧒 👦 👧 🕵 🥸 🧔 👴 👵 🤵 👮 🦸 🧙 🧑‍💻');
    add('users', '👥 👪 🤝 📇'); add('door', '🚪'); add('window', '🪟'); add('home', '🏠 🏡 🏢 🏛'); add('box', '📦 🧊 🎁 🧩');
    add('cpu', '🧠 🔬 🧬 🔭'); add('bot', '🤖'); add('fox', '🦊'); add('rock', '🪨'); add('scissors', '✂ 🔪'); add('cat', '🐱 🐈 😺 😸'); add('palette', '🎨 🖼'); add('zap', '⚡ 🚀 🏃');
    add('flame', '🔥'); add('cart', '🛒 🛍'); add('battery', '🔋 🪫 🔌'); add('radio', '📡 📶');
    add('eye', '👁 👀'); add('play', '▶ ⏯ ⏩'); add('image', '🌅 🏞 🌄'); add('film', '🎬 📺 🎞 📼');
    add('book', '📚 📖 📕 📗 📘 📙 🔖'); add('shield', '🛡 🔰 ⚔'); add('trophy', '🏆 🥈 🥉 🏁'); add('flag', '🚩 🏳 🏴');
    const FACE = /[\u{1F600}-\u{1F64F}\u{1F910}-\u{1F92F}\u{1F970}-\u{1F97A}\u{1F974}-\u{1F976}\u{1F978}\u{1F979}]/u;
    const EMO = /(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F)(?:\uFE0F|\u200D(?:\p{Emoji_Presentation}|\p{Extended_Pictographic})\uFE0F?|[\u{1F3FB}-\u{1F3FF}])*/gu;
    const TEST = /(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F)/u;
    const SKIP = 'script,style,textarea,input,select,option,svg,canvas,[contenteditable],[contenteditable="true"],.bc-msgs,.bc-emoji,[data-emoji-ok],pre,code';
    const SKIP_CLS = /(?:^|\s)(?:term|xterm|t-out|t-line)[\w-]*/;

    function icon(name) {
        const s = document.createElement('span');
        s.className = 'ef-ico'; s.setAttribute('aria-hidden', 'true'); s.setAttribute('data-ef', '1');
        s.innerHTML = '<svg viewBox="0 0 24 24" width="1.1em" height="1.1em" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (P[name] || P.dot) + '</svg>';
        return s;
    }
    function nameFor(e) {
        const base = e.replace(/[\uFE0F\u{1F3FB}-\u{1F3FF}]/gu, '');
        if (MAP[e]) return MAP[e];
        if (MAP[base]) return MAP[base];
        const first = Array.from(base)[0] || '';
        if (MAP[first]) return MAP[first];
        if (FACE.test(first)) return 'smile';
        return null;
    }
    function blocked(n) {
        for (let el = n.parentElement; el; el = el.parentElement) {
            if (el.matches && el.matches(SKIP)) return true;
            if (el.className && typeof el.className === 'string' && SKIP_CLS.test(el.className)) return true;
        }
        return false;
    }
    function fixText(node) {
        const txt = node.nodeValue;
        if (!txt || !TEST.test(txt) || blocked(node)) return;
        const parent = node.parentNode; if (!parent) return;
        const only = txt.replace(EMO, '').trim() === '' && !(parent.childNodes.length > 1 && Array.from(parent.childNodes).some(c => c !== node && ((c.nodeType === 3 && c.nodeValue.trim()) || (c.nodeType === 1 && !c.getAttribute('data-ef')))));
        const frag = document.createDocumentFragment();
        let last = 0, m, hadText = txt.replace(EMO, '').trim() !== '';
        EMO.lastIndex = 0;
        while ((m = EMO.exec(txt))) {
            if (m.index > last) frag.appendChild(document.createTextNode(txt.slice(last, m.index)));
            const nm = nameFor(m[0]);
            if (nm) frag.appendChild(icon(nm));
            else if (only) frag.appendChild(icon('dot'));
            last = m.index + m[0].length;
            if (!nm && !only && txt[last] === ' ') last++;
        }
        if (last < txt.length) frag.appendChild(document.createTextNode(txt.slice(last)));
        frag.childNodes.forEach(n => { if (n.nodeType === 1 && n.getAttribute('data-ef') && n.nextSibling && n.nextSibling.nodeType === 3 && !/^\s/.test(n.nextSibling.nodeValue)) n.style.marginRight = '.3em'; });
        if (!hadText) {  }
        parent.replaceChild(frag, node);
    }
    function fixAttrs(el) {
        ['title', 'placeholder', 'aria-label', 'alt'].forEach(a => {
            const v = el.getAttribute && el.getAttribute(a);
            if (v && TEST.test(v)) el.setAttribute(a, v.replace(EMO, '').replace(/\s{2,}/g, ' ').trim());
        });
    }
    function scan(root) {
        if (!root) return;
        if (root.nodeType === 3) { fixText(root); return; }
        if (root.nodeType !== 1) return;
        if (root.getAttribute && root.getAttribute('data-ef')) return;
        const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
        const list = []; let n;
        while ((n = w.nextNode())) if (n.nodeValue && TEST.test(n.nodeValue)) list.push(n);
        list.forEach(fixText);
        if (root.querySelectorAll) { fixAttrs(root); root.querySelectorAll('[title],[placeholder],[aria-label]').forEach(fixAttrs); }
    }
    let pending = new Set(), raf = 0;
    function flush() {
        raf = 0; const items = Array.from(pending); pending.clear();
        items.forEach(n => { if (n.isConnected !== false) { try { scan(n); } catch (e) {} } });
    }
    function queue(n) { pending.add(n); if (!raf) raf = requestAnimationFrame(flush); }
    function start() {
        const st = document.createElement('style');
        st.textContent = '.ef-ico{display:inline-flex;align-items:center;justify-content:center;vertical-align:-.17em;line-height:1}.ef-ico svg{display:block}';
        document.head.appendChild(st);
        scan(document.body);
        try { if (document.title && TEST.test(document.title)) document.title = document.title.replace(EMO, '').trim(); } catch (e) {}
        new MutationObserver(muts => {
            for (const m of muts) {
                if (m.type === 'childList') m.addedNodes.forEach(n => { if (n.nodeType === 1 || n.nodeType === 3) queue(n); });
                else if (m.type === 'characterData') queue(m.target);
                else if (m.type === 'attributes') fixAttrs(m.target);
            }
        }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['title', 'placeholder', 'aria-label'] });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
    window.EmojiFree = { scan: scan };
})();
