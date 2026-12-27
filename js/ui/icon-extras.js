(function () {
    'use strict';
    if (typeof IconPacks === 'undefined' || typeof IconSettings === 'undefined') return;

    const NEW = {
        smile:      ['<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><path d="M9 9h.01"/><path d="M15 9h.01"/>', '🤗'],
        dumbbell:   ['<path d="M14.4 14.4 9.6 9.6"/><path d="M18.657 21.485a2 2 0 1 1-2.829-2.828l-1.767 1.768a2 2 0 1 1-2.829-2.829l6.364-6.364a2 2 0 1 1 2.829 2.829l-1.768 1.767a2 2 0 1 1 2.828 2.829z"/><path d="m21.5 21.5-1.4-1.4"/><path d="M3.9 3.9 2.5 2.5"/><path d="M6.404 12.768a2 2 0 1 1-2.829-2.829l1.768-1.767a2 2 0 1 1-2.828-2.829l2.828-2.828a2 2 0 1 1 2.829 2.828l1.767-1.768a2 2 0 1 1 2.829 2.829z"/>', '🏋️'],
        rainbow:    ['<path d="M22 17a10 10 0 0 0-20 0"/><path d="M6 17a6 6 0 0 1 12 0"/><path d="M10 17a2 2 0 0 1 4 0"/>', '🌈'],
        puzzle:     ['<path d="M19.439 7.85c-.049.322.059.648.289.878l1.568 1.568c.47.47.706 1.087.706 1.704s-.235 1.233-.706 1.704l-1.611 1.611a.98.98 0 0 1-.837.276c-.47-.07-.802-.48-.968-.925a2.501 2.501 0 1 0-3.214 3.214c.446.166.855.497.925.968a.979.979 0 0 1-.276.837l-1.61 1.61a2.404 2.404 0 0 1-1.705.707 2.402 2.402 0 0 1-1.704-.706l-1.568-1.568a1.026 1.026 0 0 0-.877-.29c-.493.074-.84.504-1.02.968a2.5 2.5 0 1 1-3.237-3.237c.464-.18.894-.527.967-1.02a1.026 1.026 0 0 0-.289-.877l-1.568-1.568A2.402 2.402 0 0 1 1.998 12c0-.617.236-1.234.706-1.704L4.23 8.77c.24-.24.581-.353.917-.303.515.077.877.528 1.073 1.01a2.5 2.5 0 1 0 3.259-3.259c-.482-.196-.933-.558-1.01-1.073-.05-.336.062-.676.303-.917l1.525-1.525A2.402 2.402 0 0 1 12 1.998c.617 0 1.234.236 1.704.706l1.568 1.568c.23.23.556.338.877.29.493-.074.84-.504 1.02-.968a2.5 2.5 0 1 1 3.236 3.236c-.464.18-.894.527-.967 1.02Z"/>', '🧩'],
        bug:        ['<path d="m8 2 1.88 1.88"/><path d="M14.12 3.88 16 2"/><path d="M9 7.13v-1a3.003 3.003 0 1 1 6 0v1"/><path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6"/><path d="M12 20v-9"/><path d="M6.53 9C4.6 8.8 3 7.1 3 5"/><path d="M6 13H2"/><path d="M3 21c0-2.1 1.7-3.9 3.8-4"/><path d="M20.97 5c0 2.1-1.6 3.8-3.5 4"/><path d="M22 13h-4"/><path d="M17.2 17c2.1.1 3.8 1.9 3.8 4"/>', '🐞'],
        brain:      ['<path d="M9.5 3A3.5 3.5 0 0 0 6 6.5c0 .5.1 1 .3 1.4A3.5 3.5 0 0 0 4 11.2c0 1 .4 1.9 1.1 2.5A3.5 3.5 0 0 0 7 19.8 3 3 0 0 0 12 20V4.5A2.5 2.5 0 0 0 9.5 3z"/><path d="M14.5 3A3.5 3.5 0 0 1 18 6.5c0 .5-.1 1-.3 1.4A3.5 3.5 0 0 1 20 11.2c0 1-.4 1.9-1.1 2.5a3.5 3.5 0 0 1-1.9 6.1A3 3 0 0 1 12 20"/><path d="M9 11.5c1 0 2-.5 3-1.5"/><path d="M15 11.5c-1 0-2-.5-3-1.5"/>', '🧠'],
        hourglass:  ['<path d="M6 3h12"/><path d="M6 21h12"/><path d="M7 3c0 5 3 6 5 9-2 3-5 4-5 9"/><path d="M17 3c0 5-3 6-5 9 2 3 5 4 5 9"/>', '⏳'],
        user:       ['<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>', '👤'],
        users:      ['<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 2.9-6 6.5-6s6.5 2.5 6.5 6"/><path d="M16 4.7a3.5 3.5 0 0 1 0 6.6"/><path d="M18 14.3c2.2.7 3.5 2.6 3.5 5.7"/>', '👥'],
        windowIc:   ['<rect x="4" y="3" width="16" height="18" rx="1.5"/><path d="M12 3v18"/><path d="M4 12h16"/>', '🪟'],
        redo:       ['<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h2"/>', '↪️'],
        keyboard:   ['<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01"/><path d="M10 10h.01"/><path d="M14 10h.01"/><path d="M18 10h.01"/><path d="M7 14h10"/>', '⌨️'],
        phone:      ['<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>', '📱'],
        target:     ['<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/>', '🎯'],
        eye:        ['<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', '👁️'],
        eyeOff:     ['<path d="M3 3l18 18"/><path d="M10.6 6.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4"/><path d="M6.6 6.7C3.9 8.5 2 12 2 12s3.6 7 10 7c1.6 0 3-.4 4.3-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>', '🙈'],
        arrowDown:  ['<path d="M12 5v14"/><path d="M6 13l6 6 6-6"/>', '⬇️'],
        arrowUp:    ['<path d="M12 19V5"/><path d="M6 11l6-6 6 6"/>', '⬆️'],
        wifi:       ['<path d="M2 9a15 15 0 0 1 20 0"/><path d="M5.5 12.5a10 10 0 0 1 13 0"/><path d="M9 16a5 5 0 0 1 6 0"/><path d="M12 19.5h.01"/>', '📡'],
        code:       ['<path d="M8 7l-5 5 5 5"/><path d="M16 7l5 5-5 5"/><path d="M14 4l-4 16"/>', '🧑‍💻'],
        trophy:     ['<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4v1a3 3 0 0 0 3 3"/><path d="M17 6h3v1a3 3 0 0 1-3 3"/><path d="M12 14v4"/><path d="M8 21h8"/><path d="M9 18h6"/>', '🏆'],
        wand:       ['<path d="M4 20 15 9"/><path d="M14 5l1-2 1 2 2 1-2 1-1 2-1-2-2-1z"/><path d="M19 12l.7 1.3L21 14l-1.3.7L19 16l-.7-1.3L17 14l1.3-.7z"/>', '🪄'],
        scale:      ['<path d="M12 3v18"/><path d="M6 21h12"/><path d="M4 7h16"/><path d="M5 7 2 14a3 3 0 0 0 6 0z"/><path d="M19 7l-3 7a3 3 0 0 0 6 0z"/>', '⚖️'],
        inbox:      ['<path d="M3 13l3-8h12l3 8"/><path d="M3 13v6a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-6h-5l-1 2h-6l-1-2z"/>', '📭'],
        hdd:        ['<rect x="3" y="12" width="18" height="7" rx="2"/><path d="M5.5 12 7.5 5h9l2 7"/><path d="M7 15.5h.01"/><path d="M10 15.5h.01"/>', '🖴'],
        headphones: ['<path d="M4 17v-5a8 8 0 0 1 16 0v5"/><rect x="3" y="14" width="4" height="7" rx="1.5"/><rect x="17" y="14" width="4" height="7" rx="1.5"/>', '🎧'],
        compass:    ['<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5z"/>', '🧭'],
        signal:     ['<path d="M5 20v-4"/><path d="M10 20v-8"/><path d="M15 20V8"/><path d="M20 20V4"/>', '📶'],
        cart:       ['<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 11.5a1 1 0 0 0 1 .8h9.4a1 1 0 0 0 1-.8L21 7H6"/>', '🛒'],
        sliders:    ['<path d="M4 6h10"/><path d="M18 6h2"/><circle cx="16" cy="6" r="2"/><path d="M4 12h2"/><path d="M10 12h10"/><circle cx="8" cy="12" r="2"/><path d="M4 18h10"/><path d="M18 18h2"/><circle cx="16" cy="18" r="2"/>', '🎛️'],
        type:       ['<path d="M4 7V5h16v2"/><path d="M12 5v14"/><path d="M9 19h6"/>', '🔤'],
        cloudSun:   ['<path d="M12 2v1.5"/><path d="M4.2 5.2l1 1"/><path d="M19.8 5.2l-1 1"/><path d="M3 11h1.5"/><path d="M7.5 11a4.5 4.5 0 0 1 8.7-1.6"/><path d="M8 21a4 4 0 0 1-.4-8A5.5 5.5 0 0 1 18 14.2 3.5 3.5 0 0 1 17 21z"/>', '🌤️'],
        logout:     ['<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>', '🚪'],
        volumeOff:  ['<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M22 9l-6 6"/><path d="M16 9l6 6"/>', '🔇'],
        volume:     ['<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>', '🔊'],
        flask:      ['<path d="M9 3h6"/><path d="M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2.2h12.4a1.5 1.5 0 0 0 1.3-2.2L14 9V3"/><path d="M7.5 15h9"/>', '🧪'],
        paperclip:  ['<path d="M20 11 11.5 19.5a5 5 0 0 1-7-7L14 3a3.3 3.3 0 0 1 4.7 4.7L9.2 17.2a1.7 1.7 0 0 1-2.4-2.4L15 6.5"/>', '📎'],
        mapPin:     ['<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>', '📍'],
        dotRed:     ['<circle cx="12" cy="12" r="6" fill="#ef4444" stroke="none"/>', '🔴'],
        dotGreen:   ['<circle cx="12" cy="12" r="6" fill="#22c55e" stroke="none"/>', '🟢'],
        dotWhite:   ['<circle cx="12" cy="12" r="6"/>', '⚪'],
        moon:       ['<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>', '🌙'],
        plug:       ['<path d="M9 2v5"/><path d="M15 2v5"/><path d="M6 7h12v4a6 6 0 0 1-12 0z"/><path d="M12 17v5"/>', '🔌'],
        droplet:    ['<path d="M12 3s6.5 6.8 6.5 11.2A6.5 6.5 0 0 1 5.5 14.2C5.5 9.8 12 3 12 3z"/>', '💧'],
        power:      ['<path d="M12 3v9"/><path d="M6.3 6.8a8 8 0 1 0 11.4 0"/>', '⏻'],
        book:       ['<path d="M5 3h12a2 2 0 0 1 2 2v16H7a2 2 0 0 1-2-2z"/><path d="M5 19a2 2 0 0 1 2-2h12"/>', '📕'],
        bookOpen:   ['<path d="M12 6c-2-1.5-5-2-9-2v14c4 0 7 .5 9 2 2-1.5 5-2 9-2V4c-4 0-7 .5-9 2z"/><path d="M12 6v14"/>', '📖'],
        flame:      ['<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 .3 1.5 1 2 2 2 0-3-1-5 1-8z"/>', '🔥'],
        bellOff:    ['<path d="M6 8a6 6 0 0 1 9-5.2"/><path d="M18 8c0 4 1.5 5.5 2 6h-6"/><path d="M4 14c.5-.5 2-2 2-6"/><path d="M10 20a2 2 0 0 0 4 0"/><path d="M3 3l18 18"/>', '🔕'],
        crown:      ['<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z"/>', '👑'],
        timer:      ['<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2"/><path d="M9 2h6"/>', '🍅'],
        square:     ['<rect x="4" y="4" width="16" height="16" rx="2"/>', '⬜'],
        ban:        ['<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>', '🚫'],
        map:        ['<path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20z"/><path d="M9 4v13.5"/><path d="M15 6.5V20"/>', '🗺️'],
        cloudBolt:  ['<path d="M7 15a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 18 7.5 3.8 3.8 0 0 1 17 15"/><path d="M12 11l-2.5 4h4L11 19"/>', '⛈️'],
        gift:       ['<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8"/><path d="M12 8v13"/><path d="M12 8c-1-3-5-4-5-1.5S10.5 8 12 8z"/><path d="M12 8c1-3 5-4 5-1.5S13.5 8 12 8z"/>', '🎁'],
        tag:        ['<path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.2" fill="currentColor" stroke="none"/>', '🏷️'],
        mouse:      ['<rect x="6" y="3" width="12" height="18" rx="6"/><path d="M12 7v4"/>', '🖱️'],
        shuffle:    ['<path d="M3 7h3c5 0 6 10 11 10h4"/><path d="M3 17h3c1.5 0 2.7-.8 3.7-2"/><path d="M14 9c.8-1 1.8-2 3.5-2H21"/><path d="M18 4l3 3-3 3"/><path d="M18 14l3 3-3 3"/>', '🔀'],
        send:       ['<path d="M21 3 3 10.5l7 2.5 2.5 7z"/><path d="M10 13 21 3"/>', '✈️'],
        skipBack:   ['<path d="M19 5v14L8 12z"/><path d="M5 5v14"/>', '⏮'],
        skipFwd:    ['<path d="M5 5v14l11-7z"/><path d="M19 5v14"/>', '⏭'],
        record:     ['<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5" fill="currentColor" stroke="none"/>', '⏺️'],
        eject:      ['<path d="M5 15 12 6l7 9z"/><path d="M5 19h14"/>', '⏏'],
        thermometer:['<path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0z"/>', '🌡️'],
        chart:      ['<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M21 20H3"/>', '📊'],
        sprout:     ['<path d="M12 21v-9"/><path d="M12 12c0-4 3-6 7-6 0 4-3 6-7 6z"/><path d="M12 14c0-3-2-5-6-5 0 3 2 5 6 5z"/>', '🌱'],
        hash:       ['<path d="M5 9h14"/><path d="M5 15h14"/><path d="M10 3 8 21"/><path d="M16 3l-2 18"/>', '🔢'],
        paw:        ['<circle cx="6" cy="10" r="1.8"/><circle cx="10" cy="6" r="1.8"/><circle cx="14" cy="6" r="1.8"/><circle cx="18" cy="10" r="1.8"/><path d="M12 12c-3 0-5 3.500-5 6 0 1.500 1.500 2 3 1.500 1.200-.4 1.800-.4 4 0 1.500.5 3-.2 3-1.500 0-2.500-2-6-5-6z"/>', '🐾'],
        landmark:   ['<path d="M3 9 12 4l9 5z"/><path d="M5 9v8"/><path d="M9.5 9v8"/><path d="M14.5 9v8"/><path d="M19 9v8"/><path d="M3 20h18"/>', '🏛️'],
        toolbox:    ['<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/><path d="M3 13h18"/><path d="M11 13v2h2v-2"/>', '🧰'],
        cards:      ['<rect x="5" y="3" width="11" height="16" rx="2"/><path d="M19 7v12a2 2 0 0 1-2 2H9"/>', '🃏'],
        medal:      ['<circle cx="12" cy="15" r="5"/><path d="M8.500 3 10 10"/><path d="M15.500 3 14 10"/><path d="M12 12.500v5"/>', '🏅'],
        spy:        ['<path d="M3 11h18"/><path d="M6 11l1.500-6h9L18 11"/><circle cx="8.500" cy="16" r="2.500"/><circle cx="15.500" cy="16" r="2.500"/><path d="M11 16h2"/>', '🕵️'],
        info2:      ['<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>', 'ℹ️'],
        fileText:   ['<path d="M6 3h8l4 4v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v4h4"/><path d="M8.500 12h7"/><path d="M8.500 16h7"/>', '📝'],
        pause2:     ['<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>', '⏸'],
        chevronLeft:['<path d="M15 5l-7 7 7 7"/>', '◀'],
        sofa:       ['<path d="M4 11V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3"/><path d="M2 14a2 2 0 0 1 4 0v2h12v-2a2 2 0 0 1 4 0v4a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z"/>', '🛋️'],
        coffee:     ['<path d="M5 8h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 9h2a2.500 2.500 0 0 1 0 5h-2"/><path d="M8 3v2"/><path d="M12 3v2"/>', '☕'],
        newspaper:  ['<path d="M4 5h13v14H6a2 2 0 0 1-2-2z"/><path d="M17 9h3v8a2 2 0 0 1-2 2"/><path d="M7 9h7"/><path d="M7 13h7"/>', '📰'],
        ruler:      ['<path d="M3 17 17 3l4 4L7 21z"/><path d="M7.5 12.5l2 2"/><path d="M10.5 9.5l2 2"/><path d="M13.5 6.5l2 2"/>', '📏'],
        flag:       ['<path d="M5 21V4"/><path d="M5 4h12l-2 4 2 4H5"/>', '🚩'],
        briefcase:  ['<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/><path d="M3 13h18"/>', '💼'],
        magnet:     ['<path d="M5 3v8a7 7 0 0 0 14 0V3h-4v8a3 3 0 0 1-6 0V3z"/><path d="M5 7h4"/><path d="M15 7h4"/>', '🧲'],
        help:       ['<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1 1-1.1 1.8"/><path d="M12 17h.01"/>', '❓'],
        minus:      ['<path d="M5 12h14"/>', '➖'],
        arrowLR:    ['<path d="M3 12h18"/><path d="M7 8l-4 4 4 4"/><path d="M17 8l4 4-4 4"/>', '↔️'],
        dotYellow:  ['<circle cx="12" cy="12" r="6" fill="#eab308" stroke="none"/>', '🟡'],
        dotBlue:    ['<circle cx="12" cy="12" r="6" fill="#3b82f6" stroke="none"/>', '🔵'],
        dotBlack:   ['<circle cx="12" cy="12" r="6" fill="#1f2937" stroke="none"/>', '⚫'],
        rewind:     ['<path d="M11 6v12L3 12z"/><path d="M21 6v12l-8-6z"/>', '⏪'],
        film:       ['<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16"/><path d="M17 4v16"/><path d="M3 9h4"/><path d="M3 15h4"/><path d="M17 9h4"/><path d="M17 15h4"/>', '🎞️'],
        snake:      ['<path d="M5 18c0-3 3-3 5-3s4-1 4-4-2-4-4-4-3-1-3-3"/><path d="M14 6c1.5-1 4-1 5 1"/><path d="M5 18h.01"/>', '🐍'],
        owl:        ['<path d="M5 6l3 2h8l3-2v8a7 7 0 0 1-14 0z"/><circle cx="9" cy="12" r="1.5"/><circle cx="15" cy="12" r="1.5"/><path d="M12 14l-1 2h2z"/>', '🦉'],
        bolt2:      ['<path d="M12 3l1.8 4.7L18 9l-4.2 1.8L12 16l-1.8-5.2L6 9l4.2-1.3z"/><path d="M5 17l1 2 2 1-2 1-1 2-1-2-2-1 2-1z"/>', '💥']
    };
    Object.keys(NEW).forEach(function (name) {
        const e = NEW[name];
        IconPacks.lucide.icons[name] = e[0];
        IconPacks.tabler.icons[name] = e[0];
        if (!IconPacks.emoji.icons[name]) IconPacks.emoji.icons[name] = e[1];
    });

    const MORE = {
        '❌': 'x', '✕': 'x', '✗': 'x', '✖️': 'x', '✖': 'x', '❎': 'x', '✅': 'check', '✓': 'check', '✔️': 'check', '✔': 'check', '☑️': 'check',
        '⚠️': 'alert', '⚠': 'alert', '❗': 'alert', '❕': 'alert', '🚫': 'ban', '⛔': 'ban',
        '⏳': 'hourglass', '⌛': 'hourglass', '↩️': 'undo', '↩': 'undo', '↶': 'undo', '↺': 'refresh', '↪️': 'redo', '↪': 'redo', '↷': 'redo',
        '⬇️': 'arrowDown', '⬇': 'arrowDown', '⬆️': 'arrowUp', '⬆': 'arrowUp', '⬅️': 'arrowLeft', '⬅': 'arrowLeft', '➡️': 'arrowRight', '➡': 'arrowRight', '🔙': 'arrowLeft',
        '◀': 'chevronLeft', '◀️': 'chevronLeft', '▶': 'play', '⏹': 'stop', '⏹️': 'stop', '⏺️': 'record', '⏺': 'record', '⏮': 'skipBack', '⏮️': 'skipBack', '⏭': 'skipFwd', '⏭️': 'skipFwd',
        '⏏': 'eject', '⏏️': 'eject', '⏸': 'pause2', '⏻': 'power', '🔀': 'shuffle', '🎲': 'shuffle', '🔁': 'refresh', '🔃': 'refresh', '♻️': 'refresh', '♻': 'refresh',
        '📃': 'file', '📜': 'file', '🗒️': 'file', '🗒': 'file', '📝': 'fileText', '📂': 'folderOpen', '🗂️': 'folder', '🗂': 'folder', '📎': 'paperclip',
        '📊': 'chart', '📈': 'chart', '📉': 'chart', '🗃️': 'database', '🗃': 'database', '💽': 'database', '💿': 'database', '🖴': 'hdd', '💾': 'save',
        '📕': 'book', '📗': 'book', '📘': 'book', '📙': 'book', '📚': 'book', '📖': 'bookOpen', '📰': 'newspaper', '🏷️': 'tag', '🏷': 'tag', '🔖': 'bookmark',
        '🔢': 'hash', '🔤': 'type', '📭': 'inbox', '📬': 'inbox', '📥': 'download', '📤': 'upload',
        '👤': 'user', '🧑': 'user', '👥': 'users', '🤝': 'users', '🧑‍💻': 'code', '👨‍💻': 'code', '👩‍💻': 'code', '📱': 'phone', '📲': 'phone', '📞': 'phone',
        '📡': 'wifi', '📶': 'signal', '🔌': 'plug', '🚪': 'logout',
        '🕵️': 'spy', '🕵': 'spy', '👁️': 'eye', '👁': 'eye', '🙈': 'eyeOff', '🔐': 'lock', '🔏': 'lock', '⚖️': 'scale', '⚖': 'scale', '🛡': 'shield',
        '🔊': 'volume', '🔉': 'volume', '🔈': 'volume', '🔇': 'volumeOff', '🎧': 'headphones', '🎙️': 'mic', '🎙': 'mic', '🎶': 'music', '📸': 'camera', '📹': 'video', '🎥': 'video', '📺': 'tv',
        '🔕': 'bellOff', '⏺': 'record',
        '🪟': 'windowIc', '⌨️': 'keyboard', '⌨': 'keyboard', '🖱️': 'mouse', '🖱': 'mouse', '🎛️': 'sliders', '🎛': 'sliders', '🎚️': 'sliders', '🧰': 'toolbox', '🔎': 'search',
        '🧠': 'brain', '🎯': 'target', '🏆': 'trophy', '🥇': 'trophy', '🥈': 'medal', '🥉': 'medal', '🏅': 'medal', '🎖️': 'medal', '🪄': 'wand', '🎁': 'gift', '👑': 'crown',
        '🧭': 'compass', '🗺️': 'map', '🗺': 'map', '📍': 'mapPin', '🏛️': 'landmark', '🏛': 'landmark', '🧪': 'flask', '🔬': 'flask', '🛒': 'cart', '🛍️': 'cart',
        '🔥': 'flame', '🌱': 'sprout', '🌿': 'sprout', '🍅': 'timer', '⏰': 'clock', '🕒': 'clock', '🕐': 'clock', '🕑': 'clock', '⏲️': 'timer', '⏲': 'timer', '☕': 'coffee',
        '🃏': 'cards', '🕹️': 'gamepad', '🕹': 'gamepad', '🐾': 'paw', '🛋️': 'sofa', '✈️': 'send', '✈': 'send', '📩': 'send', '📨': 'send', '✉️': 'send', '✉': 'send',
        '🌙': 'moon', '💤': 'moon', '🌤️': 'cloudSun', '🌤': 'cloudSun', '⛅': 'cloudSun', '🌦️': 'cloudSun', '🌦': 'cloudSun', '🌥️': 'cloud', '🌫️': 'cloud', '🌨️': 'cloud', '⛈️': 'cloudBolt', '⛈': 'cloudBolt',
        '🌡️': 'thermometer', '🌡': 'thermometer', '💧': 'droplet', '🌍': 'globe', '🌎': 'globe', '🌏': 'globe', '🌆': 'synthwave', '🌃': 'city',
        '🔴': 'dotRed', '🟢': 'dotGreen', '⚪': 'dotWhite', '⬜': 'square', '🔲': 'square', '🔳': 'square', '⬛': 'square', '🟥': 'dotRed', '🟩': 'matrix',
        '🧮': 'calculator', '💰': 'coin', '💵': 'coin', '🪙': 'coin', '🌟': 'star', '🎉': 'sparkles', '🎊': 'sparkles', '⚙': 'settings', '🔆': 'sun', '🔅': 'sun'
    };
    Object.assign(MORE, {
        '📏': 'ruler', 'ℹ': 'info', 'ℹ️': 'info', '💥': 'bolt2', '↔': 'arrowLR', '↔️': 'arrowLR', '🗜': 'archive', '🗜️': 'archive',
        '✂': 'scissors', '✂️': 'scissors', '➕': 'plus', '➖': 'minus', '📽': 'video', '📽️': 'video', '🎞': 'film', '🎞️': 'film',
        '🐍': 'snake', '🦉': 'owl', '❤': 'heart', '❤️': 'heart', '💗': 'heart', '💖': 'heart', '💕': 'heart', '📳': 'phone', '📵': 'phone', '📟': 'phone',
        '⏪': 'rewind', '🔠': 'type', '📢': 'volume', '📣': 'volume', '🚩': 'flag', '🏁': 'flag', '💼': 'briefcase', '🌀': 'spiral',
        '❓': 'help', '❔': 'help', '🛑': 'stop', '🚧': 'alert', '💭': 'message', '🗨️': 'message', '🗨': 'message', '🗓': 'calendar', '🗓️': 'calendar',
        '🧲': 'magnet', '🩺': 'gauge', '🆔': 'tag', '🧾': 'fileText', '🗣': 'mic', '🗣️': 'mic', '🎭': 'sparkles', '🔷': 'hexagon',
        '🌅': 'sun', '🌇': 'sun', '🌄': 'sun', '🌑': 'moon', '🌗': 'moon', '🌕': 'moon', '🌘': 'moon', '🔮': 'plasma', '🫧': 'bubbles',
        '🟡': 'dotYellow', '🟠': 'dotYellow', '🔵': 'dotBlue', '🟦': 'dotBlue', '⚫': 'dotBlack', '✍': 'edit', '✍️': 'edit', '✏': 'edit',
        '💡': 'bulb', '📌': 'pin', '📍': 'mapPin', '🔗': 'link', '💬': 'message', '📷': 'camera', '⚠': 'alert', '🟣': 'dotBlue',
        '🔧': 'wrench', '🛠': 'wrench', '🛠️': 'wrench', '🧑‍🔧': 'wrench', '👨‍🔧': 'wrench', '🏃': 'zap', '🎬': 'video', '🎨': 'palette',
        '🕘': 'clock', '🕐': 'clock', '♿': 'user', '🐘': 'file', '👀': 'eye', '💎': 'sparkles', '🎧': 'volume', '🎛️': 'settings', '🎛': 'settings', '◻️': 'square', '◻': 'square', '⬜': 'square',
        '☁': 'cloud', '⭕': 'dotWhite', '🔘': 'dotWhite', '🔺': 'alert', '🔻': 'arrowDown', '🔼': 'arrowUp', '🔽': 'arrowDown', '⏩': 'skipFwd',
        '⏯': 'play', '⏯️': 'play', '🔂': 'refresh', '🖨': 'file', '🖨️': 'file', '🧯': 'flame', '💳': 'tag', '🏠': 'home', '🪪': 'tag',
        '🤗': 'smile', '🧱': 'layers', '😊': 'smile', '🙂': 'smile', '😀': 'smile', '🏋️': 'dumbbell', '🏋': 'dumbbell', '🌈': 'rainbow', '🗞️': 'newspaper', '🗞': 'newspaper', '➤': 'send'
    });
    Object.assign(IconSettings.EMOJI_MAP, MORE);
    Object.assign(IconSettings.EMOJI_MAP, { '🐞': 'bug', '🐛': 'bug', '🪲': 'bug' });

    const NEW2 = {
        hand:      ['<path d="M18 11V6a2 2 0 0 0-4 0v1"/><path d="M14 10V4a2 2 0 0 0-4 0v2"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-5.7-2.4L3.4 16a2 2 0 0 1 3.2-2.4L8 15"/>', '✋'],
        lifebuoy:  ['<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/><path d="m4.93 4.93 4.24 4.24"/><path d="m14.83 9.17 4.24-4.24"/><path d="m14.83 14.83 4.24 4.24"/><path d="m9.17 14.83-4.24 4.24"/>', '🛟'],
        eraser:    ['<path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/>', '🧽'],
        wind:      ['<path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"/><path d="M9.6 4.6A2 2 0 1 1 11 8H2"/><path d="M12.6 19.4A2 2 0 1 0 14 16H2"/>', '💨'],
        chess:     ['<circle cx="12" cy="6.5" r="3"/><path d="M10 9.5c0 3-2 4-2 7.5h8c0-3.500-2-4.500-2-7.500"/><path d="M7 17h10"/><path d="M6 21h12"/>', '♟️'],
        arrowUR:   ['<path d="M7 17 17 7"/><path d="M8 7h9v9"/>', '↗']
    };
    Object.keys(NEW2).forEach(function (name) {
        const e = NEW2[name];
        IconPacks.lucide.icons[name] = e[0];
        IconPacks.tabler.icons[name] = e[0];
        if (!IconPacks.emoji.icons[name]) IconPacks.emoji.icons[name] = e[1];
    });
    Object.assign(IconSettings.EMOJI_MAP, {
        '👋': 'hand', '✋': 'hand', '🖐': 'hand', '🖐️': 'hand',
        '🛟': 'lifebuoy', '💌': 'send',
        '😄': 'smile', '😂': 'smile', '🥳': 'smile', '🤪': 'smile', '🧐': 'smile', '☺': 'smile',
        '♟': 'chess', '♟️': 'chess', '🐧': 'terminal', '🎱': 'gamepad', '⛏': 'wrench', '⛏️': 'wrench',
        '🌸': 'sakura', '🛰': 'signal', '🛰️': 'signal', '🧽': 'eraser', '🔝': 'arrowUp', '🏪': 'store',
        '🖍': 'brush', '🖍️': 'brush', '🍎': 'layout', '💨': 'wind', '🎓': 'book', '↗': 'arrowUR',
        '‼': 'alert', '⁉': 'help', '⛑': 'lifebuoy'
    });

    const LEAD_RE = /^\s*((?:[\p{Extended_Pictographic}\u2713\u2715\u2717\u23FB\u2B22\u21BA\u27A4](?:\uFE0F|\u200D[\p{Extended_Pictographic}]\uFE0F?)*))/u;
    function lookup(sym) {
        const M = IconSettings.EMOJI_MAP;
        return M[sym] || M[sym.replace(/\uFE0F/g, '')] || M[sym + '\uFE0F'] || null;
    }
    IconSettings.fromEmoji = function (text) {
        const m = LEAD_RE.exec(String(text || ''));
        if (!m) return null;
        const name = lookup(m[1]);
        return name ? { name: name, len: m[0].length } : null;
    };

    IconSettings.applyAll = function (root) {
        (root || document).querySelectorAll('[data-icon]').forEach(function (el) {
            const sz = parseFloat(el.getAttribute('data-icon-size')) || undefined;
            el.innerHTML = IconSettings.render(el.getAttribute('data-icon'), sz ? { size: sz } : undefined);
        });
    };

    const _origSet = IconSettings.set.bind(IconSettings);
    IconSettings.set = function (partial) {
        const r = _origSet(partial);
        try { scanSoon(document.body); } catch (e) { }
        return r;
    };

    const SKIP_SEL = [
        'script', 'style', 'svg', 'textarea', 'input', 'select', 'option', 'pre', 'code', 'kbd', 'samp', 'title',
        '[contenteditable="true"]', '[contenteditable=""]', '[data-no-emoji-icon]', '.no-emoji-icon',
        '[class*="msg"]', '[class*="message"]', '[class*="bubble"]', '[class*="markdown"]', '[class*="ai-md"]',
        '[class*="terminal"]', '[class*="term-"]', '[class*="xterm"]', '[class*="cm-"]', '[class*="file-name"]', '[class*="filename"]',
        '[class*="reaction"]', '[class*="emoji-picker"]', '[class*="emoji-grid"]', '[class*="sticker"]',
        '[class*="preview"]', '[class*="slide"]', '[class*="canvas"]', '[class*="doc-page"]', '[class*="note-body"]', '[class*="sn-text"]', '[class*="md-body"]', '[class*="cell"]',
        '[class*="game"]:not([class*="gamehub"]):not([class*="game-hub"]):not([class*="games-"])', '[class*="chessboard"]', '[class*="gboard"]', '[class*="frutiger"]', '[class*="chess"]', '[class*="mines"]', '[class*="pinball"]', '[class*="solitaire"]'
    ].join(',');
    const SKIP_APPS = /^(terminal|terminal-?plus|terminalplus|terminalascii|terminalpython|guvercin|anka|lodos|fener|frutiger|chess|game2048|minesweeper|solitaire|pinball|berkepet|sandbox|livepreview|webamp|devtools|berkechat|battleship|connect4|dama|tavla|rps|hangman|memory|reversi|uno|tombala|mafia|wordle|tetris|sudoku|yapboz|snake|tycoon|xox|neonkapan|neonstorm|berkecraft)$/i;
    const UI_TAGS = /^(BUTTON|A|H1|H2|H3|H4|H5|H6|LABEL|SUMMARY|LI|TH|LEGEND|DT|SMALL)$/;
    const UI_CLASS = /(^|[\s_-])(btn|button|title|tt|head|header|hd|heading|tab|tabs|menu|item|it|label|lbl|badge|chip|pill|status|section|card|hint|help|toast|notif|nav|opt|option|link|cta|act|action|ic|ico|icon|val|value|sub|desc|warn|ok|err|info|state|key|row)([\s_-]|$)/i;
    const FAST_RE = /[\u2190-\u2BFF\u{1F000}-\u{1FAFF}]/u;

    function packIsEmoji() { try { return IconSettings.get().pack === 'emoji'; } catch (e) { return false; } }

    function inSkipped(el) {
        if (!el || el.nodeType !== 1) return true;
        if (el.closest(SKIP_SEL)) return true;
        const win = el.closest('.window[data-app]');
        if (win && SKIP_APPS.test(win.getAttribute('data-app') || '')) return true;
        return false;
    }
    function uiish(el) {
        if (UI_TAGS.test(el.tagName)) return true;
        const c = typeof el.className === 'string' ? el.className : '';
        return UI_CLASS.test(c);
    }

    function convert(tn) {
        const txt = tn.nodeValue;
        if (!txt || !FAST_RE.test(txt)) return;
        const el = tn.parentElement;
        if (!el || inSkipped(el)) return;
        let hit = IconSettings.fromEmoji(txt), midIdx = -1;
        if (!hit) {
            const re = /\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic}\uFE0F?)*/gu;
            let m;
            while ((m = re.exec(txt))) {
                const h = IconSettings.fromEmoji(txt.slice(m.index));
                if (h && h.len > 0) { hit = h; midIdx = m.index; break; }
            }
            if (!hit) return;
        }
        if (midIdx > 0) {
            const mrest = txt.slice(midIdx + hit.len);
            const msize = Math.min(Math.max(parseFloat(getComputedStyle(el).fontSize) || 14, 12), 40);
            const mspan = document.createElement('span');
            mspan.className = 'app-icon emoji-swap';
            mspan.setAttribute('data-icon', hit.name);
            mspan.setAttribute('data-icon-size', String(Math.round(msize)));
            mspan.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;vertical-align:-0.15em;flex-shrink:0;line-height:1;margin:0 .2em;';
            mspan.innerHTML = IconSettings.render(hit.name, { size: Math.round(msize) });
            if (!mspan.innerHTML) return;
            tn.nodeValue = txt.slice(0, midIdx).replace(/\s+$/, '');
            const after = tn.parentNode.insertBefore(mspan, tn.nextSibling);
            if (mrest.replace(/^\s+/, '')) tn.parentNode.insertBefore(document.createTextNode(mrest.replace(/^\s+/, '')), after.nextSibling);
            return;
        }
        const rest = txt.slice(hit.len);
        const only = !rest.trim();
        let prev = tn.previousSibling;
        while (prev && prev.nodeType === 3 && !prev.nodeValue.trim()) prev = prev.previousSibling;
        if (prev) {
            if (prev.nodeType === 1 && prev.matches && prev.matches('svg,img,[data-icon],.app-icon')) {
                tn.nodeValue = rest.replace(/^\s+/, '');
                return;
            }
        }
        const cs = window.getComputedStyle ? getComputedStyle(el) : null;
        let size = cs ? parseFloat(cs.fontSize) : 16;
        const hint = el.getAttribute && parseFloat(el.getAttribute('data-emoji-size'));
        if (hint) size = hint;
        if (!size || size < 12) size = 14;
        if (size > 72) size = 72;
        if (!only && size > 20) size = Math.round(size * 0.95);
        const span = document.createElement('span');
        span.className = 'app-icon emoji-swap';
        span.setAttribute('data-icon', hit.name);
        span.setAttribute('data-icon-size', String(Math.round(size)));
        span.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;vertical-align:-0.15em;flex-shrink:0;line-height:1;' + (only ? '' : 'margin-right:.4em;');
        span.innerHTML = IconSettings.render(hit.name, { size: Math.round(size) });
        if (!span.innerHTML) return;
        tn.nodeValue = rest.replace(/^\s+/, '');
        tn.parentNode.insertBefore(span, tn);
    }

    function fillEmpty(root) {
        if (!root || !root.querySelectorAll) return;
        const list = [];
        if (root.matches && root.matches('[data-icon]')) list.push(root);
        root.querySelectorAll('[data-icon]').forEach(function (e) { list.push(e); });
        list.forEach(function (el) {
            if (el.firstChild) return;
            const sz = parseFloat(el.getAttribute('data-icon-size')) || undefined;
            el.innerHTML = IconSettings.render(el.getAttribute('data-icon'), sz ? { size: sz } : undefined);
        });
    }

    const ATTR_SEL = '[placeholder],[title],[aria-label]';
    function fixAttrs(el) {
        if (!el || el.nodeType !== 1) return;
        if (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) ? (el.parentElement && inSkipped(el.parentElement)) : inSkipped(el)) return;
        ['placeholder', 'title', 'aria-label'].forEach(function (a) {
            const v = el.getAttribute(a);
            if (!v || !FAST_RE.test(v)) return;
            const m = LEAD_RE.exec(v);
            if (!m) return;
            const rest = v.slice(m[0].length).replace(/^\s+/, '');
            if (rest) el.setAttribute(a, rest);
        });
    }

    function scan(root) {
        if (!root) return;
        if (root.nodeType === 3) { if (!packIsEmoji()) convert(root); return; }
        if (root.nodeType !== 1) return;
        fillEmpty(root);
        if (packIsEmoji()) return;
        if (inSkipped(root) && !/^(INPUT|TEXTAREA|SELECT)$/.test(root.tagName)) return;
        fixAttrs(root);
        if (root.querySelectorAll) root.querySelectorAll(ATTR_SEL).forEach(fixAttrs);
        const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
        const nodes = [];
        let n;
        while ((n = w.nextNode())) { if (n.nodeValue && FAST_RE.test(n.nodeValue)) nodes.push(n); }
        nodes.forEach(convert);
    }

    let queue = new Set(), scheduled = false;
    function flush() {
        scheduled = false;
        const q = Array.from(queue); queue.clear();
        const t0 = performance.now();
        for (let i = 0; i < q.length; i++) {
            try { scan(q[i]); } catch (e) { }
            if (performance.now() - t0 > 10 && i < q.length - 1) {
                for (let j = i + 1; j < q.length; j++) queue.add(q[j]);
                break;
            }
        }
        if (queue.size && !scheduled) { scheduled = true; requestAnimationFrame(flush); }
    }
    function scanSoon(node) {
        if (!node) return;
        queue.add(node);
        if (!scheduled) { scheduled = true; requestAnimationFrame(flush); }
    }

    function start() {
        scanSoon(document.body);
        const mo = new MutationObserver(function (muts) {
            for (let i = 0; i < muts.length; i++) {
                const m = muts[i];
                if (m.type === 'characterData') { scanSoon(m.target); continue; }
                if (m.type === 'attributes') { if (!packIsEmoji()) fixAttrs(m.target); continue; }
                m.addedNodes.forEach(function (n) {
                    if (n.nodeType === 1 || n.nodeType === 3) scanSoon(n);
                });
            }
        });
        mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title', 'aria-label'] });
        window.addEventListener('load', function () { scanSoon(document.body); });
    }
    if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);

    window.IconExtras = { scan: scanSoon, NEW: NEW, MORE: MORE };
})();
