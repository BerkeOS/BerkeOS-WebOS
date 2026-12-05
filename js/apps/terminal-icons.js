const TerminalIcons = (function () {
    'use strict';

    const EXTRA = {
        xCircle:     '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>',
        checkCircle: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
        alert:       '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
        chart:       '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
        cpu:         '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6" rx="1"/><path d="M15 2v2"/><path d="M15 20v2"/><path d="M2 15h2"/><path d="M2 9h2"/><path d="M20 15h2"/><path d="M20 9h2"/><path d="M9 2v2"/><path d="M9 20v2"/>',
        pin:         '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
        square:      '<rect x="3" y="3" width="18" height="18" rx="2"/>',
        fileText:    '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
        user:        '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
        save:        '<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"/><path d="M7 3v4a1 1 0 0 0 1 1h7"/>',
        smartphone:  '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/>',
        bulb:        '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
        book:        '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
        timer:       '<path d="M10 2h4"/><path d="m12 14 3-3"/><circle cx="12" cy="14" r="8"/>',
        idCard:      '<rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="8" cy="11" r="2"/><path d="M5.5 16c.5-1.5 1.5-2 2.5-2s2 .5 2.5 2"/><path d="M14 10h5"/><path d="M14 14h4"/>',
        smile:       '<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><path d="M9 9h.01"/><path d="M15 9h.01"/>',
        disc:        '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="2"/>',
        battery:     '<rect x="2" y="7" width="16" height="10" rx="2"/><path d="M22 11v2"/><path d="M6 11v2"/><path d="M10 11v2"/>',
        wifi:        '<path d="M12 20h.01"/><path d="M2 8.8a15 15 0 0 1 20 0"/><path d="M5 12.9a10 10 0 0 1 14 0"/><path d="M8.5 16.4a5 5 0 0 1 7 0"/>',
        wifiOff:     '<path d="M12 20h.01"/><path d="M8.5 16.4a5 5 0 0 1 7 0"/><path d="M2 8.8a15 15 0 0 1 4.2-2.7"/><path d="M5 12.9a10 10 0 0 1 5.2-2.7"/><path d="m2 2 20 20"/>',
        activity:    '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
        hourglass:   '<path d="M5 22h14"/><path d="M5 2h14"/><path d="M17 22v-4.2a2 2 0 0 0-.6-1.4L12 12l-4.4 4.4a2 2 0 0 0-.6 1.4V22"/><path d="M7 2v4.2a2 2 0 0 0 .6 1.4L12 12l4.4-4.4a2 2 0 0 0 .6-1.4V2"/>',
        play:        '<path d="M6 4l14 8-14 8z"/>',
        pause:       '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
        bird:        '<path d="M16 7h.01"/><path d="M3.4 18H12a8 8 0 0 0 8-8V7a4 4 0 0 0-7.28-2.3L2 20"/><path d="m20 7 2 .5-2 .5"/><path d="M10 18v3"/><path d="M14 17.75V21"/><path d="M7 18a6 6 0 0 0 3.84-10.61"/>',
        cart:        '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>',
        cloudSun:    '<path d="M12 2v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="M20 12h2"/><path d="m19.07 4.93-1.41 1.41"/><path d="M15.947 12.65a4 4 0 0 0-5.925-4.128"/><path d="M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6Z"/>',
        octagonX:    '<path d="M7.86 2h8.28L22 7.86v8.28L16.14 22H7.86L2 16.14V7.86z"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>',
        sun:         '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
        target:      '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
        sparkles:    '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
        sprout:      '<path d="M7 20h10"/><path d="M10 20c5.5-2.5.8-6.4 3-10"/><path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z"/><path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z"/>',
        link:        '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
        circle:      '<circle cx="12" cy="12" r="9"/>',
        coin:        '<circle cx="12" cy="12" r="9"/><path d="M14.5 9.2c-.4-.8-1.3-1.2-2.5-1.2-1.5 0-2.5.8-2.5 1.9 0 2.6 5 1.3 5 3.9 0 1.1-1 1.9-2.5 1.9-1.2 0-2.1-.5-2.5-1.3"/><path d="M12 6.5V8"/><path d="M12 16v1.5"/>'
    };

    const MAP = {
        '❌': 'xCircle', '✖': 'x', '✗': 'x', '✅': 'checkCircle', '✔': 'check', '✓': 'check',
        '⚠': 'alert', 'ℹ': 'info', '📊': 'chart', '⏹': 'stop', '📂': 'folderOpen', '📁': 'folder',
        '📄': 'file', '📦': 'box', '🧠': 'cpu', '⚙': 'settings', '🗑': 'trash', '📅': 'calendar',
        '🔍': 'search', '📋': 'clipboard', '📌': 'pin', '⬜': 'square', '📜': 'fileText',
        '👤': 'user', '🧑': 'user', '🔒': 'lock', '🔓': 'unlock', '🔐': 'lock', '🔑': 'key',
        '⚡': 'zap', '💾': 'save', '📱': 'smartphone', '🎨': 'palette', '🤖': 'bot', '💻': 'terminal',
        '💡': 'bulb', '📚': 'book', '📖': 'book', '💥': 'alert', '⏱': 'timer', '🖥': 'monitor',
        '🌐': 'globe', '🧩': 'puzzle', '🚀': 'rocket', '🆔': 'idCard', '📝': 'edit', '✏': 'edit',
        '🎭': 'smile', '😄': 'smile', '📀': 'disc', '🎮': 'gamepad', '🔋': 'battery', '📶': 'wifi',
        '📵': 'wifiOff', '🏓': 'activity', '⏳': 'hourglass', '🔧': 'wrench', '🛠': 'wrench',
        '▶': 'play', '⏸': 'pause', '🦆': 'bird', '🛒': 'cart', '🌤': 'cloudSun', '🧮': 'calculator',
        '🎵': 'music', '🛑': 'octagonX', '🌅': 'sun', '🌟': 'star', '⭐': 'star', '🎯': 'target',
        '🔮': 'sparkles', '↩': 'undo', '🌱': 'sprout', '🪙': 'coin', '💰': 'coin', '🔁': 'refresh',
        '🔄': 'refresh', '🔙': 'arrowLeft', '🏠': 'home', '🔔': 'bell', '🕓': 'clock', '⏰': 'clock',
        '📭': 'archive', '🔗': 'link', '🪟': 'monitor', '⚪': 'circle', '🟩': 'square', '🐍': 'terminal',
        '📡': 'wifi', '🔇': 'x', '⌨': 'terminal'
    };

    const DOTS = { '🟢': '#4CAF50', '🟡': '#F5B400', '🔴': '#F44336' };

    const RE = /(?:\p{Extended_Pictographic}\uFE0F?\p{Emoji_Modifier}?(?:\u200D\p{Extended_Pictographic}\uFE0F?)*|[✓✗])/gu;

    function register() {
        if (typeof IconPacks === 'undefined') return;
        ['lucide', 'tabler'].forEach(function (p) {
            const pk = IconPacks[p];
            if (!pk || !pk.icons) return;
            Object.keys(EXTRA).forEach(function (k) { if (!pk.icons[k]) pk.icons[k] = EXTRA[k]; });
        });
    }

    function pack() {
        let cfg = {};
        try { cfg = IconSettings.get(); } catch (e) {}
        let name = cfg.pack;
        if (!name || name === 'emoji' || !IconPacks[name]) name = 'lucide';
        const pk = IconPacks[name];
        return { pk: pk, sw: cfg.strokeWidth || pk.strokeWidth || 1.75 };
    }

    function svg(name, size) {
        if (typeof IconPacks === 'undefined') return '';
        const p = pack();
        const body = p.pk.icons[name] || IconPacks.lucide.icons[name] || EXTRA[name];
        if (!body) return '';
        const s = size ? size + 'px' : '1.15em';
        return '<svg class="t-ico" viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="none" ' +
            'stroke="currentColor" stroke-width="' + p.sw + '" stroke-linecap="round" stroke-linejoin="round" ' +
            'aria-hidden="true">' + body + '</svg>';
    }

    function dot(color) {
        return '<svg class="t-ico" viewBox="0 0 24 24" width="1.15em" height="1.15em" aria-hidden="true">' +
            '<circle cx="12" cy="12" r="6" fill="' + color + '"/></svg>';
    }

    function decorate(html) {
        return String(html).replace(RE, function (m) {
            const first = Array.from(m)[0].replace(/\uFE0F/g, '');
            if (DOTS[first]) return dot(DOTS[first]);
            const name = MAP[first];
            if (!name) return m;
            return svg(name) || m;
        });
    }

    register();

    return { decorate: decorate, icon: svg, register: register, MAP: MAP };
})();

if (typeof window !== 'undefined') window.TerminalIcons = TerminalIcons;
