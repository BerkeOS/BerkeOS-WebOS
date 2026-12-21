Aga.wallpaper = (() => {
  const PAL = {
    neon: { sky: ['#04051c', '#0d1660', '#32198a', '#5b2bc4'], glow: '#4aa8ff', planet: ['#7fd0ff', '#2a45d8', '#130a58'], ring: '#a8dcff', mount: ['#0a0f4a', '#060931'], water: ['#142073', '#04061f'], star: '#d4e4ff' },
    sunset: { sky: ['#190a2c', '#561a5c', '#cc4569', '#ff9a56'], glow: '#ffb36b', planet: ['#ffe0a8', '#ff6f61', '#6e1d58'], ring: '#ffd6a8', mount: ['#2a0e3b', '#14061f'], water: ['#3a1250', '#0e0320'], star: '#ffeadb' },
    aurora: { sky: ['#02111a', '#06344a', '#0a6a6a', '#12b488'], glow: '#59ffd0', planet: ['#b0ffec', '#1fa3a0', '#06344a'], ring: '#bafff2', mount: ['#04202a', '#02111a'], water: ['#073945', '#02111a'], star: '#dcfff6' },
    mono: { sky: ['#07080c', '#141722', '#232940', '#3a4159'], glow: '#aab4d6', planet: ['#eef1fb', '#8b94b3', '#2a2f44'], ring: '#d8def2', mount: ['#0c0e16', '#06070b'], water: ['#141722', '#050609'], star: '#eef1fb' }
  };
  const cache = {};

  const rng = seed => {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  };

  const ridge = (r, base, amp, step, w) => {
    let d = 'M0 1080 L0 ' + base;
    let y = base;
    for (let x = 0; x <= w + step; x += step) {
      y = Aga.clamp(y + (r() - 0.5) * amp, base - amp * 2.2, base + amp * 0.9);
      d += ' L' + x + ' ' + Math.round(y);
    }
    return d + ' L' + (w + step) + ' 1080 Z';
  };

  const svg = name => {
    const p = PAL[name] || PAL.neon;
    const r = rng(name.length * 977 + 13);
    let stars = '';
    for (let i = 0; i < 170; i++) {
      const x = Math.round(r() * 1920);
      const y = Math.round(r() * 620);
      const rad = (0.5 + r() * 1.5).toFixed(1);
      stars += '<circle cx="' + x + '" cy="' + y + '" r="' + rad + '" opacity="' + (0.25 + r() * 0.75).toFixed(2) + '"/>';
    }
    let streaks = '';
    for (let i = 0; i < 46; i++) {
      const x = Math.round(1180 + r() * 640);
      const y = Math.round(820 + r() * 230);
      const w = Math.round(40 + r() * 160);
      streaks += '<rect x="' + (x - w / 2) + '" y="' + y + '" width="' + w + '" height="2.5" rx="1.2" opacity="' + (0.12 + r() * 0.4).toFixed(2) + '"/>';
    }
    const far = ridge(r, 700, 90, 70, 1920);
    const near = ridge(r, 790, 70, 50, 1920);
    return [
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">',
      '<defs>',
      '<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + p.sky[0] + '"/><stop offset=".42" stop-color="' + p.sky[1] + '"/><stop offset=".72" stop-color="' + p.sky[2] + '"/><stop offset="1" stop-color="' + p.sky[3] + '"/></linearGradient>',
      '<radialGradient id="pl" cx=".34" cy=".3" r=".78"><stop offset="0" stop-color="' + p.planet[0] + '"/><stop offset=".55" stop-color="' + p.planet[1] + '"/><stop offset="1" stop-color="' + p.planet[2] + '"/></radialGradient>',
      '<radialGradient id="gl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="' + p.glow + '" stop-opacity=".5"/><stop offset="1" stop-color="' + p.glow + '" stop-opacity="0"/></radialGradient>',
      '<linearGradient id="m1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + p.mount[0] + '"/><stop offset="1" stop-color="' + p.mount[1] + '"/></linearGradient>',
      '<linearGradient id="m2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + p.mount[1] + '"/><stop offset="1" stop-color="#000"/></linearGradient>',
      '<linearGradient id="wt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + p.water[0] + '"/><stop offset="1" stop-color="' + p.water[1] + '"/></linearGradient>',
      '<filter id="bl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="70"/></filter>',
      '<filter id="bs" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14"/></filter>',
      '</defs>',
      '<rect width="1920" height="1080" fill="url(#sky)"/>',
      '<g fill="' + p.star + '">' + stars + '</g>',
      '<ellipse cx="520" cy="420" rx="520" ry="200" fill="' + p.glow + '" opacity=".16" filter="url(#bl)"/>',
      '<ellipse cx="1400" cy="560" rx="560" ry="180" fill="' + p.sky[3] + '" opacity=".28" filter="url(#bl)"/>',
      '<circle cx="1500" cy="330" r="520" fill="url(#gl)"/>',
      '<g transform="rotate(-18 1500 330)"><ellipse cx="1500" cy="330" rx="430" ry="88" fill="none" stroke="' + p.ring + '" stroke-opacity=".5" stroke-width="7"/></g>',
      '<circle cx="1500" cy="330" r="238" fill="url(#pl)"/>',
      '<g transform="rotate(-18 1500 330)"><path d="M1070 330 A430 88 0 0 0 1930 330" fill="none" stroke="' + p.ring + '" stroke-opacity=".75" stroke-width="7"/><path d="M1100 330 A400 74 0 0 0 1900 330" fill="none" stroke="' + p.ring + '" stroke-opacity=".3" stroke-width="3"/></g>',
      '<circle cx="380" cy="230" r="58" fill="url(#pl)" opacity=".92"/>',
      '<path d="' + far + '" fill="url(#m1)"/>',
      '<path d="' + near + '" fill="url(#m2)"/>',
      '<rect y="800" width="1920" height="280" fill="url(#wt)"/>',
      '<ellipse cx="1500" cy="930" rx="260" ry="46" fill="' + p.glow + '" opacity=".42" filter="url(#bs)"/>',
      '<ellipse cx="1500" cy="900" rx="120" ry="22" fill="' + p.planet[0] + '" opacity=".35" filter="url(#bs)"/>',
      '<g fill="' + p.glow + '">' + streaks + '</g>',
      '<rect y="798" width="1920" height="3" fill="' + p.glow + '" opacity=".25"/>',
      '</svg>'
    ].join('');
  };

  const uri = name => {
    if (!cache[name]) cache[name] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg(name));
    return cache[name];
  };

  const online = [
    'https://picsum.photos/seed/agaos-one/1920/1080',
    'https://picsum.photos/seed/agaos-two/1920/1080',
    'https://picsum.photos/seed/agaos-three/1920/1080'
  ];

  const resolve = wp => {
    if (wp.mode === 'url' && wp.value) return wp.value;
    if (wp.mode === 'vfs' && wp.value && Aga.fs.exists(wp.value)) return Aga.fs.url(wp.value);
    return uri(PAL[wp.value] ? wp.value : 'neon');
  };

  let token = 0;
  const apply = () => {
    const wp = Aga.settings.get('wallpaper');
    const el = document.getElementById('wallpaper');
    const dim = document.getElementById('wp-dim');
    dim.style.opacity = wp.dim;
    el.style.filter = wp.blur ? 'blur(' + wp.blur + 'px)' : 'none';
    el.style.transform = wp.blur ? 'scale(1.06)' : 'none';
    const src = resolve(wp);
    const my = ++token;
    if (wp.mode === 'url' && wp.value) {
      const img = new Image();
      img.onload = () => { if (my === token) el.style.backgroundImage = 'url("' + src.replace(/"/g, '%22') + '")'; };
      img.onerror = () => {
        if (my !== token) return;
        el.style.backgroundImage = 'url("' + uri('neon') + '")';
        Aga.toast(Aga.t('wp.loadFail'), 'info');
      };
      img.src = src;
    } else {
      el.style.backgroundImage = 'url("' + src + '")';
    }
  };

  return { names: Object.keys(PAL), svg, uri, online, apply, resolve };
})();
