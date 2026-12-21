(() => {
  const P = {
    back: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
    forward: '<path d="M5 12h14M12 5l7 7-7 7"/>',
    up: '<path d="M12 19V5M5 12l7-7 7 7"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    close: '<path d="M18 6L6 18M6 6l12 12"/>',
    min: '<path d="M5 12h14"/>',
    max: '<rect x="5" y="5" width="14" height="14" rx="2"/>',
    restore: '<rect x="4" y="8" width="12" height="12" rx="2"/><path d="M8 8V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    folderPlus: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 10.5v5M9.5 13h5"/>',
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
    filePlus: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M12 12v6M9 15h6"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
    download: '<path d="M12 4v12M7 11l5 5 5-5"/><path d="M4 18v1a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
    home: '<path d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10"/>',
    desktop: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-9 9"/>',
    music: '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
    video: '<rect x="3" y="5" width="13" height="14" rx="2"/><path d="M16 10l5-3v10l-5-3"/>',
    code: '<path d="M8 8l-5 4 5 4M16 8l5 4-5 4M14 5l-4 14"/>',
    terminal: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3-3 3M13 15h4"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>',
    pause: '<rect x="6" y="4.5" width="4" height="15" rx="1" fill="currentColor"/><rect x="14" y="4.5" width="4" height="15" rx="1" fill="currentColor"/>',
    next: '<path d="M6 5l10 7-10 7z" fill="currentColor"/><path d="M19 5v14"/>',
    prev: '<path d="M18 5L8 12l10 7z" fill="currentColor"/><path d="M5 5v14"/>',
    shuffle: '<path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
    repeat: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
    heart: '<path d="M20.8 5.6a5.5 5.5 0 0 0-7.8 0L12 6.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 22l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
    wifi: '<path d="M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0"/><circle cx="12" cy="19.5" r="1" fill="currentColor"/>',
    volume: '<path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
    battery: '<rect x="2" y="7" width="17" height="10" rx="2"/><path d="M22 11v2"/><rect x="4.5" y="9.5" width="9" height="5" rx="1" fill="currentColor"/>',
    chevUp: '<path d="M6 15l6-6 6 6"/>',
    chevDown: '<path d="M6 9l6 6 6-6"/>',
    chevRight: '<path d="M9 6l6 6-6 6"/>',
    chevLeft: '<path d="M15 6l-6 6 6 6"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5"/>',
    save: '<path d="M5 3h11l4 4v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M8 3v5h7V3M8 21v-7h8v7"/>',
    run: '<path d="M7 4.5v15l12-7.5z"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
    cut: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4L8.1 15.9M14.5 14.5L20 20M8.1 8.1L12 12"/>',
    paste: '<rect x="6" y="5" width="12" height="16" rx="2"/><path d="M9 5V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1"/>',
    zip: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M10 8h2M10 11h2M10 14h2"/><rect x="9.5" y="15.5" width="3" height="3" rx=".8"/>',
    cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9.5" y="9.5" width="5" height="5"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    cloud: '<path d="M7 18a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 17.9 8.6 4.7 4.7 0 0 1 17 18z"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    power: '<path d="M12 3v9M6.5 6.5a8 8 0 1 0 11 0"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    calculator: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/>',
    note: '<path d="M5 4h14v12l-5 5H5z"/><path d="M14 21v-5h5M8 9h8M8 13h4"/>',
    palette: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2.2-.5-1.2.3-2.3 1.6-2.3H17a4 4 0 0 0 4-4A9 9 0 0 0 12 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7" r="1"/>',
    translate: '<path d="M4 5h9M8.5 3v2M6 5c0 4 3 7 7 8M12 5c0 4-3 7-7 8M13 21l4-10 4 10M14.5 17.5h5"/>',
    hdd: '<rect x="3" y="13" width="18" height="7" rx="2"/><path d="M5 13l2.5-8h9L19 13M7 16.5h.01M10 16.5h.01"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    pin: '<path d="M12 17v5M9 3h6l-1 6 3 4H7l3-4z"/>',
    more: '<path d="M5 12h.01M12 12h.01M19 12h.01"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5"/>',
    monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    pointer: '<path d="M5 3l14 7-6 2-2 6z"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 17l.8 2.2L22 20l-2.2.8L19 23l-.8-2.2L16 20l2.2-.8z"/>'
  };

  Aga.icon = (name, size) => {
    const s = size || 20;
    return '<svg class="ic" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[name] || P.file) + '</svg>';
  };

  let gid = 0;
  const grad = (a, b) => {
    const id = 'ag' + (++gid);
    return { id, def: '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient>' };
  };

  const sheet = (inner, size, defs) => '<svg class="tile" width="' + size + '" height="' + size + '" viewBox="0 0 64 64"><defs>' + (defs || '') + '</defs>' + inner + '</svg>';

  const glyphTile = (a, b, glyph, size, text) => {
    const g = grad(a, b);
    const inner = '<rect x="3" y="3" width="58" height="58" rx="16" fill="url(#' + g.id + ')"/>' +
      '<path d="M19 3h26a16 16 0 0 1 16 16v4C47 27 17 27 3 23v-4A16 16 0 0 1 19 3z" fill="#fff" opacity=".16"/>' +
      (text
        ? '<text x="32" y="40" text-anchor="middle" font-family="Inter,Segoe UI,sans-serif" font-size="26" font-weight="700" fill="#fff">' + Aga.esc(text) + '</text>'
        : '<g transform="translate(16 16) scale(1.333)" stroke="#fff" fill="none" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + (P[glyph] || '') + '</g>') +
      '<rect x="3.6" y="3.6" width="56.8" height="56.8" rx="15.4" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1.2"/>';
    return sheet(inner, size, g.def);
  };

  const folderTile = size => {
    const back = grad('#e9a92a', '#c9831a');
    const front = grad('#ffe08a', '#ffbf3d');
    return sheet(
      '<path d="M6 14a5 5 0 0 1 5-5h14l6 6h22a5 5 0 0 1 5 5v31a5 5 0 0 1-5 5H11a5 5 0 0 1-5-5z" fill="url(#' + back.id + ')"/>' +
      '<rect x="9" y="19" width="46" height="12" rx="3" fill="#fff" opacity=".85"/>' +
      '<path d="M4 25a5 5 0 0 1 5-5h46a5 5 0 0 1 5 5v27a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" fill="url(#' + front.id + ')"/>' +
      '<path d="M9 20h46a5 5 0 0 1 5 5v3H4v-3a5 5 0 0 1 5-5z" fill="#fff" opacity=".32"/>',
      size, back.def + front.def);
  };

  const computerTile = size => {
    const scr = grad('#5fd0ff', '#2a46e0');
    const bez = grad('#e8efff', '#9fb0e0');
    return sheet(
      '<rect x="5" y="8" width="54" height="37" rx="6" fill="url(#' + bez.id + ')"/>' +
      '<rect x="9" y="12" width="46" height="29" rx="3" fill="url(#' + scr.id + ')"/>' +
      '<path d="M9 30c10-8 22-8 46 2v6a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3z" fill="#fff" opacity=".18"/>' +
      '<rect x="26" y="45" width="12" height="7" fill="#aebbe6"/>' +
      '<rect x="17" y="51" width="30" height="5" rx="2.5" fill="url(#' + bez.id + ')"/>',
      size, scr.def + bez.def);
  };

  const trashTile = size => {
    const b = grad('#9fe3ff', '#3f7cff');
    return sheet(
      '<path d="M14 18h36l-3 36a5 5 0 0 1-5 4.6H22a5 5 0 0 1-5-4.6z" fill="url(#' + b.id + ')" opacity=".9"/>' +
      '<path d="M14 18h36" stroke="#e6f1ff" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M26 10h12l2 5H24z" fill="#e6f1ff"/>' +
      '<g transform="translate(23.5 24) scale(.7)" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M18 4l5 8h-10M10 20l-4-7 4-7M22 24H10l4-6"/></g>',
      size, b.def);
  };

  const TILES = {
    files: s => folderTile(s),
    projects: s => folderTile(s),
    folder: s => folderTile(s),
    computer: s => computerTile(s),
    trash: s => trashTile(s),
    browser: s => glyphTile('#37c6ff', '#2457f0', 'globe', s),
    editor: s => glyphTile('#6a7bff', '#3b2fd0', 'code', s),
    terminal: s => glyphTile('#2a3358', '#0b1030', 'terminal', s),
    settings: s => glyphTile('#9aa7c8', '#4c577a', 'settings', s),
    music: s => glyphTile('#ff6aa8', '#8a3cff', 'music', s),
    photos: s => glyphTile('#ffb347', '#ff4f8b', 'image', s),
    notes: s => glyphTile('#ffd75a', '#ff9f1c', 'note', s),
    calc: s => glyphTile('#4a5578', '#1b2142', 'calculator', s),
    apps: s => glyphTile('#8f6bff', '#4a2fd8', 'play', s),
    generic: s => glyphTile('#6f8cff', '#3b4fd0', 'layers', s)
  };

  Aga.tile = (id, size) => (TILES[id] || TILES.generic)(size || 48);

  Aga.customTile = (name, color, size) => {
    const c = color || '#6f8cff';
    return glyphTile(c, '#2a2f78', null, size || 48, (name || '?').trim().slice(0, 1).toUpperCase());
  };

  const KIND = {
    html: ['#ff8a4c', 'HTML'], css: ['#3b8cff', 'CSS'], js: ['#f2c316', 'JS'], json: ['#19c3a6', '{ }'],
    md: ['#8d9bc4', 'MD'], text: ['#a9b4d6', 'TXT'], code: ['#8b6cff', '</>'], zip: ['#ff6b6b', 'ZIP'],
    audio: ['#ff4f9a', '♪'], video: ['#a15cff', '▶'], image: ['#2fd0a0', 'IMG'], other: ['#8794b8', 'FILE']
  };

  Aga.fileIcon = (kind, size) => {
    if (kind === 'dir') return folderTile(size || 48);
    const k = KIND[kind] || KIND.other;
    const g = grad('#ffffff', '#d5def5');
    const fs = k[1].length > 3 ? 11 : 13;
    return sheet(
      '<path d="M14 4h24l14 14v36a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6V10a6 6 0 0 1 6-6z" fill="url(#' + g.id + ')"/>' +
      '<path d="M38 4l14 14H42a4 4 0 0 1-4-4z" fill="#b6c3e8"/>' +
      '<rect x="8" y="34" width="44" height="17" rx="4" fill="' + k[0] + '"/>' +
      '<text x="30" y="46.6" text-anchor="middle" font-family="Inter,Segoe UI,sans-serif" font-size="' + fs + '" font-weight="800" fill="' + (kind === 'js' ? '#2a2200' : '#fff') + '">' + Aga.esc(k[1]) + '</text>',
      size || 48, g.def);
  };

  Aga.logo = size => {
    const g = grad('#6cc0ff', '#7a4dff');
    return '<svg class="logo" width="' + size + '" height="' + size + '" viewBox="0 0 64 64"><defs>' + g.def + '</defs>' +
      '<rect x="2" y="2" width="60" height="60" rx="17" fill="url(#' + g.id + ')"/>' +
      '<path d="M32 12L52 52H42.4L32 30.5 21.6 52H12z" fill="#fff"/>' +
      '<rect x="22.5" y="41" width="19" height="5" rx="2.5" fill="#6a63ff"/></svg>';
  };

  Aga.weatherIcon = (kind, size) => {
    const s = size || 56;
    const sun = '<circle cx="24" cy="24" r="11" fill="#ffd54a"/><g stroke="#ffd54a" stroke-width="3" stroke-linecap="round"><path d="M24 4v5M24 39v5M4 24h5M39 24h5M9.9 9.9l3.5 3.5M34.6 34.6l3.5 3.5M9.9 38.1l3.5-3.5M34.6 13.4l3.5-3.5"/></g>';
    const cloud = '<path d="M20 52a10 10 0 0 1-1.5-19.9A14 14 0 0 1 45.6 28 11 11 0 0 1 46 52z" fill="#f1f5ff"/><path d="M20 52a10 10 0 0 1-1.5-19.9A14 14 0 0 1 45.6 28 11 11 0 0 1 46 52z" fill="#8fa6e8" opacity=".25"/>';
    const dark = cloud.replace(/#f1f5ff/, '#cdd6f2');
    let inner;
    if (kind === 'clear') inner = '<g transform="translate(4 4) scale(1.25)">' + sun + '</g>';
    else if (kind === 'partly') inner = '<g transform="translate(-6 -6) scale(.95)">' + sun + '</g>' + cloud;
    else if (kind === 'rain') inner = dark + '<g stroke="#5ab4ff" stroke-width="3.5" stroke-linecap="round"><path d="M22 56l-3 6M32 56l-3 6M42 56l-3 6"/></g>';
    else if (kind === 'snow') inner = dark + '<g fill="#fff"><circle cx="22" cy="59" r="2.4"/><circle cx="32" cy="61" r="2.4"/><circle cx="42" cy="59" r="2.4"/></g>';
    else if (kind === 'storm') inner = dark + '<path d="M34 50l-7 10h6l-3 8 10-12h-6l3-6z" fill="#ffd54a"/>';
    else if (kind === 'fog') inner = cloud + '<g stroke="#cdd6f2" stroke-width="3.5" stroke-linecap="round"><path d="M16 58h34M22 64h26"/></g>';
    else inner = cloud;
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 64 72" aria-hidden="true">' + inner + '</svg>';
  };
})();
