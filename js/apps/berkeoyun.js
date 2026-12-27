const BerkeOyun = {
    host: null, q: '', filter: 'all', busy: {},

    META: {
        guvercin: ['l.berkeoyun.meta_guvercin', 'multi'],
        anka: ['l.berkeoyun.meta_anka', 'solo'],
        lodos: ['l.berkeoyun.meta_lodos', 'solo'],
        vurgun: ['l.berkeoyun.meta_vurgun', 'solo'],
        kaportaball: ['l.berkeoyun.meta_kaportaball', 'solo'],
        fener:       ['l.berkeoyun.meta_fener', 'solo'],
        chess:       ['l.berkeoyun.meta_chess', 'duo'],
        frutiger:    ['l.berkeoyun.meta_frutiger', 'solo'],
        game2048:    ['l.berkeoyun.meta_game2048', 'solo'],
        minesweeper: ['l.berkeoyun.meta_minesweeper', 'solo'],
        berkeretro:  ['l.berkeoyun.meta_berkeretro', 'retro'],
        solitaire:   ['l.berkeoyun.meta_solitaire', 'solo'],
        pinball:     ['l.berkeoyun.meta_pinball', 'solo'],
        xox:         ['l.berkeoyun.meta_xox', 'duo'],
        battleship:  ['l.berkeoyun.meta_battleship', 'duo'],
        connect4:    ['l.berkeoyun.meta_connect4', 'duo'],
        dama:        ['l.berkeoyun.meta_dama', 'duo'],
        tavla:       ['l.berkeoyun.meta_tavla', 'duo'],
        rps:         ['l.berkeoyun.meta_rps', 'duo'],
        hangman:     ['l.berkeoyun.meta_hangman', 'solo'],
        memory:      ['l.berkeoyun.meta_memory', 'solo'],
        reversi:     ['l.berkeoyun.meta_reversi', 'duo'],
        uno:         ['l.berkeoyun.meta_uno', 'party'],
        tombala:     ['l.berkeoyun.meta_tombala', 'party'],
        mafia:       ['l.berkeoyun.meta_mafia', 'party'],
        wordle:      ['l.berkeoyun.meta_wordle', 'party'],
        neonkapan:   ['l.berkeoyun.meta_neonkapan', 'party'],
        tetris:      ['l.berkeoyun.meta_tetris', 'solo'],
        sudoku:      ['l.berkeoyun.meta_sudoku', 'solo'],
        yapboz:      ['l.berkeoyun.meta_yapboz', 'party'],
        snake:       ['l.berkeoyun.meta_snake', 'solo'],
        tycoon:      ['l.berkeoyun.meta_tycoon', 'solo'],
        berkecraft:  ['l.berkeoyun.meta_berkecraft', 'solo'],
        vektor:      ['l.berkeoyun.meta_vektor', 'party'],
        neonstorm:   ['l.berkeoyun.meta_neonstorm', 'solo']
    },
    TYPES: { solo: 'l.berkeoyun.type_solo', duo: 'l.berkeoyun.type_duo',
             party: 'l.berkeoyun.type_party', retro: 'l.berkeoyun.type_retro' },

    PAL: {
        guvercin: ['#ff8a5f', '#2f2463'], anka: ['#ff8a1f', '#3a1150'], lodos: ['#fa9966', '#3f2b75'], vurgun: ['#ff2e93', '#1b0b3a'], kaportaball: ['#ff9d24', '#0b1a33'], fener: ['#ffb347', '#0b2a4a'], chess: ['#6366f1', '#0ea5e9'], frutiger: ['#22d3ee', '#4ade80'], game2048: ['#f59e0b', '#ef4444'], minesweeper: ['#64748b', '#334155'],
        berkeretro: ['#f43f5e', '#7c3aed'], solitaire: ['#16a34a', '#064e3b'], pinball: ['#a855f7', '#ec4899'], xox: ['#06b6d4', '#6366f1'],
        battleship: ['#0284c7', '#1e3a8a'], connect4: ['#facc15', '#dc2626'], dama: ['#d97706', '#78350f'], tavla: ['#b45309', '#7f1d1d'],
        rps: ['#fb7185', '#f59e0b'], hangman: ['#8b5cf6', '#0f172a'], memory: ['#2dd4bf', '#8b5cf6'], reversi: ['#10b981', '#0f766e'],
        uno: ['#ef4444', '#f59e0b'], tombala: ['#f472b6', '#8b5cf6'], mafia: ['#7f1d1d', '#111827'], wordle: ['#22c55e', '#ca8a04'], neonkapan: ['#0ea5e9', '#d946ef'], neonstorm: ['#06b6d4', '#7c3aed'], vektor: ['#0ea5e9', '#ea580c'], tetris: ['#22d3ee', '#7c3aed'], sudoku: ['#38bdf8', '#4f46e5'], yapboz: ['#ef6a63', '#f2a33a'], snake: ['#34d399', '#0e7490'], tycoon: ['#fbbf24', '#ea580c'], berkecraft: ['#5fb23a', '#2e6b8f']
    },
    FEATURED: ['guvercin', 'anka', 'lodos', 'vurgun', 'kaportaball', 'fener', 'vektor', 'tycoon', 'berkecraft', 'neonstorm', 'tetris', 'snake', 'sudoku', 'chess', 'uno', 'pinball', 'game2048', 'mafia', 'wordle', 'berkeretro'],
    TAGLINES: {
        guvercin: 'l.berkeoyun.tagline_guvercin', anka: 'l.berkeoyun.tagline_anka', lodos: 'l.berkeoyun.tagline_lodos', vurgun: 'l.berkeoyun.tagline_vurgun', kaportaball: 'l.berkeoyun.tagline_kaportaball', fener: 'l.berkeoyun.tagline_fener', chess: 'l.berkeoyun.tagline_chess', uno: 'l.berkeoyun.tagline_uno', pinball: 'l.berkeoyun.tagline_pinball',
        game2048: 'l.berkeoyun.tagline_game2048', mafia: 'l.berkeoyun.tagline_mafia', wordle: 'l.berkeoyun.tagline_wordle', neonkapan: 'l.berkeoyun.tagline_neonkapan', neonstorm: 'l.berkeoyun.tagline_neonstorm',
        tetris: 'l.berkeoyun.tagline_tetris', sudoku: 'l.berkeoyun.tagline_sudoku', yapboz: 'l.berkeoyun.tagline_yapboz', snake: 'l.berkeoyun.tagline_snake', tycoon: 'l.berkeoyun.tagline_tycoon',
        berkecraft: 'l.berkeoyun.tagline_berkecraft',
        vektor: 'l.berkeoyun.tagline_vektor',
        berkeretro: 'l.berkeoyun.tagline_berkeretro'
    },
    type: 'discover', q: '', heroIdx: 0, _hero: null,

    pal: function (id) {
        if (this.PAL[id]) return this.PAL[id];
        let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) % 360;
        return ['hsl(' + h + ',70%,55%)', 'hsl(' + ((h + 50) % 360) + ',65%,30%)'];
    },
    esc: (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    games: function () { return (typeof BerkeDW !== 'undefined' ? BerkeDW.apps : []).filter(a => a.store === 'berkeoyun'); },
    meta: function (a) { const m = this.META[a.id]; return m ? { d: tl(m[0]), type: m[1] } : { d: '', type: 'solo' }; },
    typeLabel: function (k) { const x = this.TYPES[k] || this.TYPES.solo; return tl(x); },
    icon: function (a, px) { return typeof appIconHtml === 'function' ? appIconHtml(a.id, a.icon, px) : a.icon; },
    stat: function (id) { try { return (window.Lite5 && Lite5.games) ? Lite5.games.stat(id) : { plays: 0, ms: 0 }; } catch (e) { return { plays: 0, ms: 0 }; } },
    fmtTime: function (ms) { const m = Math.round(ms / 60000); if (!ms) return '—'; if (m < 1) return '< 1 ' + tl('l.berkeoyun.min'); if (m < 60) return m + ' ' + tl('l.berkeoyun.min'); return Math.floor(m / 60) + ' ' + tl('l.berkeoyun.h') + ' ' + (m % 60) + ' ' + tl('l.berkeoyun.min'); },

    logo: function (px, uid) {
        const u = 'bol' + (uid || '0');
        return `<svg class="bo-logo" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="${px}" height="${px}" aria-hidden="true"><defs>
<linearGradient id="${u}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5b21b6"/><stop offset=".55" stop-color="#c026d3"/><stop offset="1" stop-color="#fb7185"/></linearGradient>
<linearGradient id="${u}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="${u}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#ead7ff"/></linearGradient>
<radialGradient id="${u}d" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
<rect x="4" y="4" width="120" height="120" rx="28" fill="url(#${u}a)"/><circle cx="64" cy="66" r="46" fill="url(#${u}d)"/><rect x="4" y="4" width="120" height="120" rx="28" fill="url(#${u}b)"/>
<rect x="4.75" y="4.75" width="118.5" height="118.5" rx="27.5" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1.5"/>
<g transform="translate(64 67) scale(.66) translate(-63.5 -73)"><path fill="url(#${u}c)" d="M40 44h48c11 0 20 7.5 22.5 18l6 25c1.8 7.5-4 14.5-11.700 14.500-4 0-7.700-2-10-5.300L90 84H38l-5.800 12.200c-2.300 3.300-6 5.300-10 5.300-7.700 0-13.500-7-11.700-14.500l6-25C20 51.500 29 44 40 44z"/>
<g fill="#6d28d9"><rect x="30.500" y="61" width="15" height="6.500" rx="3"/><rect x="34.750" y="56.750" width="6.500" height="15" rx="3"/></g>
<circle cx="88" cy="58" r="4.300" fill="#f43f5e"/><circle cx="97" cy="66" r="4.300" fill="#f59e0b"/><circle cx="79" cy="66" r="4.300" fill="#22c55e"/><circle cx="88" cy="74" r="4.300" fill="#38bdf8"/></g>
<path d="M101 20l2.600 7 7 2.600-7 2.600-2.600 7-2.600-7-7-2.600 7-2.600z" fill="#fff" fill-opacity=".95"/></svg>`;
    },
    ico: function (n) {
        const P = {
            compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
            lib: '<rect x="3" y="4" width="4" height="16" rx="1"/><rect x="9" y="4" width="4" height="16" rx="1"/><path d="M15.5 5.5l3.600-1 3 14.500-3.600 1z"/>',
            solo: '<circle cx="12" cy="8" r="3.500"/><path d="M5 20c0-3.900 3.100-6.500 7-6.500s7 2.600 7 6.500"/>',
            duo: '<circle cx="8" cy="9" r="3"/><circle cx="17" cy="10" r="2.500"/><path d="M2.500 19c0-3.200 2.500-5.200 5.500-5.200s5.500 2 5.500 5.200M15 14.200c3.500-.6 6.500 1.200 6.500 4.800"/>',
            party: '<path d="M12 3l1.800 4.700L18.500 9.500l-4.700 1.800L12 16l-1.800-4.700L5.500 9.500l4.700-1.800z"/><path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
            retro: '<rect x="3" y="6" width="18" height="12" rx="3"/><path d="M8 10v4M6 12h4"/><circle cx="16" cy="11" r="1"/><circle cx="18" cy="13" r="1"/>',
            dl: '<path d="M12 4v11M7.500 10.500L12 15l4.500-4.500M5 19.500h14"/>',
            play: '<path d="M7 4.500v15l12-7.500z" fill="currentColor"/>',
            trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
            check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
            search: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>'
        };
        return `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;
    },

    CSS: `
.bo-root{--bo-bg:transparent;--bo-panel:rgba(255,255,255,.045);--bo-line:rgba(255,255,255,.08);--bo-txt:#f3f1ff;--bo-sub:#a39fc2;--bo-acc:#a855f7;height:100%;display:flex;color:var(--bo-txt);font:14px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;background:radial-gradient(900px 500px at 85% -10%,rgba(168,85,247,.22),transparent 60%),radial-gradient(700px 420px at 0% 110%,rgba(244,63,94,.16),transparent 60%),var(--bo-bg);container-type:inline-size;container-name:bo;overflow:hidden;position:relative}
.bo-root *{box-sizing:border-box}
.bo-side{width:216px;flex:none;padding:16px 12px;display:flex;flex-direction:column;gap:4px;background:rgba(255,255,255,.025);border-right:1px solid var(--bo-line);overflow:auto}
.bo-brand{display:flex;align-items:center;gap:10px;padding:2px 6px 14px}
.bo-brand b{font-size:17px;letter-spacing:.2px;display:block;background:linear-gradient(90deg,#fff,#e9d5ff 60%,#fda4af);-webkit-background-clip:text;background-clip:text;color:transparent}
.bo-brand small{color:var(--bo-sub);font-size:11px}
.bo-logo{filter:drop-shadow(0 6px 14px rgba(192,38,211,.5));flex:none}
.bo-sec{font-size:10.5px;letter-spacing:1px;text-transform:uppercase;color:var(--bo-sub);opacity:.75;padding:12px 10px 4px}
.bo-nav{display:flex;align-items:center;gap:10px;width:100%;padding:9px 10px;border:0;border-radius:11px;background:transparent;color:#cfcbe6;cursor:pointer;font:inherit;font-size:13px;text-align:left;transition:background .15s,color .15s,transform .1s}
.bo-nav:hover{background:rgba(255,255,255,.07);color:#fff}
.bo-nav:active{transform:scale(.98)}
.bo-nav.on{background:linear-gradient(90deg,rgba(168,85,247,.32),rgba(168,85,247,.08));color:#fff;box-shadow:inset 2px 0 0 var(--bo-acc)}
.bo-nav .n{margin-left:auto;font-size:11px;color:var(--bo-sub);background:rgba(255,255,255,.08);padding:1px 8px;border-radius:10px}
.bo-sidefoot{margin-top:auto;padding:12px 8px 0;border-top:1px solid var(--bo-line)}
.bo-meter{height:6px;border-radius:6px;background:rgba(255,255,255,.1);overflow:hidden;margin:6px 0 10px}
.bo-meter i{display:block;height:100%;background:linear-gradient(90deg,#a855f7,#f43f5e);border-radius:6px;transition:width .4s}
.bo-main{flex:1;min-width:0;display:flex;flex-direction:column}
.bo-top{display:flex;align-items:center;gap:12px;padding:14px 20px 8px}
.bo-search{flex:1;display:flex;align-items:center;gap:8px;max-width:460px;padding:0 14px;height:38px;border-radius:19px;background:rgba(255,255,255,.07);border:1px solid var(--bo-line);color:var(--bo-sub);transition:border-color .15s,box-shadow .15s}
.bo-search:focus-within{border-color:rgba(168,85,247,.7);box-shadow:0 0 0 3px rgba(168,85,247,.2)}
.bo-search input{flex:1;min-width:0;background:none;border:0;outline:0;color:#fff;font:inherit;font-size:13.5px}
.bo-body{flex:1;overflow:auto;padding:8px 20px 24px;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.2) transparent}
.bo-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:9px 16px;border:0;border-radius:12px;font:inherit;font-size:13px;font-weight:650;cursor:pointer;color:#fff;transition:transform .12s,filter .15s,box-shadow .2s}
.bo-btn:hover{filter:brightness(1.12)}.bo-btn:active{transform:scale(.96)}
.bo-btn.get{background:linear-gradient(135deg,#8b5cf6,#d946ef);box-shadow:0 6px 18px rgba(168,85,247,.4)}
.bo-btn.play{background:linear-gradient(135deg,#22c55e,#16a34a);box-shadow:0 6px 18px rgba(34,197,94,.35)}
.bo-btn.ghost{background:rgba(255,255,255,.09);border:1px solid var(--bo-line)}
.bo-btn.del{background:rgba(244,63,94,.14);color:#fda4af;border:1px solid rgba(244,63,94,.25);padding:9px 11px}
.bo-btn.sm{padding:7px 12px;font-size:12px;border-radius:10px}
.bo-btn[disabled]{opacity:.4;cursor:default;filter:none}
.bo-hero{position:relative;border-radius:22px;overflow:hidden;min-height:230px;padding:26px 28px;display:flex;align-items:center;gap:20px;border:1px solid rgba(255,255,255,.14);box-shadow:0 18px 50px rgba(0,0,0,.4);isolation:isolate;animation:bo-in .45s ease}
.bo-hero::before{content:"";position:absolute;inset:0;background:linear-gradient(120deg,var(--c1),var(--c2));opacity:.92;z-index:-2}
.bo-hero::after{content:"";position:absolute;inset:0;z-index:-1;background:radial-gradient(420px 260px at 82% 40%,rgba(255,255,255,.28),transparent 70%),linear-gradient(90deg,rgba(8,6,20,.62),rgba(8,6,20,.05) 70%)}
.bo-hero-t{flex:1;min-width:0;max-width:520px}
.bo-tag{display:inline-block;font-size:10.5px;letter-spacing:1.200px;text-transform:uppercase;padding:3px 10px;border-radius:20px;background:rgba(255,255,255,.18);backdrop-filter:blur(6px);margin-bottom:10px}
.bo-hero h2{margin:0 0 4px;font-size:32px;line-height:1.1;text-shadow:0 2px 18px rgba(0,0,0,.4)}
.bo-hero .sub{font-size:15px;opacity:.95;margin-bottom:6px;font-weight:600}
.bo-hero p{margin:0 0 16px;color:rgba(255,255,255,.82);font-size:13px;max-width:440px}
.bo-hero .bo-act .bo-btn{flex:none;padding:11px 22px;font-size:14px}.bo-hero .bo-prog{max-width:300px}
.bo-hero-art{flex:none;width:170px;height:170px;display:flex;align-items:center;justify-content:center;animation:bo-float 5s ease-in-out infinite;filter:drop-shadow(0 18px 30px rgba(0,0,0,.45))}
.bo-hero-art img,.bo-hero-art svg{width:150px;height:150px;object-fit:contain}
.bo-hero-art .emo{font-size:110px;line-height:1}
.bo-dots{position:absolute;left:28px;bottom:12px;display:flex;gap:6px}
.bo-dots button{width:8px;height:8px;border-radius:8px;border:0;padding:0;background:rgba(255,255,255,.4);cursor:pointer;transition:width .25s,background .25s}
.bo-dots button.on{width:24px;background:#fff}
.bo-h{display:flex;align-items:baseline;gap:10px;margin:22px 0 12px}
.bo-h h3{margin:0;font-size:17px}.bo-h span{color:var(--bo-sub);font-size:12px}
.bo-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(205px,1fr));gap:14px}
.bo-card{position:relative;border-radius:18px;overflow:hidden;background:var(--bo-panel);border:1px solid var(--bo-line);display:flex;flex-direction:column;transition:transform .2s,box-shadow .25s,border-color .2s;animation:bo-in .4s ease both}
.bo-card:hover{transform:translateY(-4px);border-color:rgba(255,255,255,.22);box-shadow:0 16px 36px rgba(0,0,0,.45),0 0 0 1px color-mix(in srgb,var(--c1) 50%,transparent)}
.bo-card.inst{border-color:rgba(34,197,94,.28)}
.bo-art{position:relative;height:104px;display:flex;align-items:center;justify-content:center;background:radial-gradient(120px 80px at 50% 60%,rgba(255,255,255,.25),transparent 70%),linear-gradient(135deg,var(--c1),var(--c2))}
.bo-art img,.bo-art svg{width:62px;height:62px;object-fit:contain;filter:drop-shadow(0 8px 12px rgba(0,0,0,.4));transition:transform .25s}
.bo-art .emo{font-size:46px;line-height:1}
.bo-card:hover .bo-art img,.bo-card:hover .bo-art svg,.bo-card:hover .bo-art .emo{transform:scale(1.12) rotate(-3deg)}
.bo-badge{position:absolute;top:8px;left:8px;font-size:10.5px;padding:2px 9px;border-radius:20px;background:rgba(8,6,20,.55);backdrop-filter:blur(6px);color:#fff}
.bo-ok{position:absolute;top:8px;right:8px;width:22px;height:22px;border-radius:50%;background:#22c55e;display:flex;align-items:center;justify-content:center;color:#fff;box-shadow:0 4px 10px rgba(34,197,94,.5)}
.bo-ok svg{width:14px;height:14px;stroke-width:3}
.bo-cb{padding:12px 14px 14px;display:flex;flex-direction:column;gap:6px;flex:1}
.bo-cb b{font-size:14.5px}
.bo-cb p{margin:0;color:var(--bo-sub);font-size:12px;min-height:32px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.bo-act{display:flex;gap:8px;margin-top:auto;padding-top:6px}.bo-act .bo-btn{flex:1}.bo-act .bo-btn.del{flex:none}
.bo-prog{margin-top:auto;padding-top:6px}
.bo-bar{height:8px;border-radius:8px;background:rgba(255,255,255,.1);overflow:hidden}
.bo-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#8b5cf6,#f43f5e);border-radius:8px;transition:width .15s;position:relative;overflow:hidden}
.bo-bar i::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.5),transparent);animation:bo-shim 1s linear infinite}
.bo-pt{font-size:11px;color:var(--bo-sub);margin-top:4px}
.bo-row{display:flex;align-items:center;gap:14px;padding:10px 12px;border-radius:16px;background:var(--bo-panel);border:1px solid var(--bo-line);margin-bottom:10px;transition:background .15s,transform .15s;animation:bo-in .35s ease both}
.bo-row:hover{background:rgba(255,255,255,.075);transform:translateX(3px)}
.bo-row .ic{width:56px;height:56px;border-radius:15px;flex:none;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,var(--c1),var(--c2))}
.bo-row .ic img,.bo-row .ic svg{width:36px;height:36px;filter:drop-shadow(0 4px 6px rgba(0,0,0,.4))}
.bo-row .ic .emo{font-size:28px}
.bo-row .tx{flex:1;min-width:0}.bo-row .tx b{display:block;font-size:14.5px}.bo-row .tx span{color:var(--bo-sub);font-size:12px}
.bo-stats{display:flex;gap:18px;color:var(--bo-sub);font-size:12px}.bo-stats strong{display:block;color:#fff;font-size:14px}
.bo-empty{text-align:center;padding:50px 20px;color:var(--bo-sub)}
.bo-empty .bo-logo{opacity:.9;margin-bottom:12px}
.bo-empty h4{margin:0 0 6px;color:#fff;font-size:17px}
.bo-banner{display:flex;align-items:center;gap:16px;padding:18px 20px;border-radius:18px;margin-bottom:6px;background:linear-gradient(120deg,rgba(168,85,247,.22),rgba(244,63,94,.12));border:1px solid var(--bo-line)}
.bo-banner .ic{width:46px;height:46px;border-radius:14px;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.1);flex:none}
.bo-banner .ic svg{width:24px;height:24px}.bo-banner h2{margin:0;font-size:20px}.bo-banner span{color:var(--bo-sub);font-size:12.5px}
@keyframes bo-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes bo-float{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-10px) rotate(2deg)}}
@keyframes bo-shim{from{transform:translateX(-100%)}to{transform:translateX(100%)}}
@container bo (max-width:760px){.bo-side{width:64px;padding:12px 8px}.bo-brand div,.bo-nav span:not(.ico),.bo-nav .n,.bo-sec,.bo-sidefoot .t{display:none}.bo-nav{justify-content:center;padding:10px}.bo-brand{justify-content:center;padding:2px 0 12px}.bo-hero-art{display:none}.bo-hero{min-height:200px}.bo-sidefoot .bo-btn span{display:none}}
@media (prefers-reduced-motion:reduce){.bo-root *{animation:none!important;transition:none!important}}
`,

    ensureStyle: function () {
        if (document.getElementById('bo-style')) return;
        const st = document.createElement('style'); st.id = 'bo-style'; st.textContent = this.CSS; document.head.appendChild(st);
    },

    render: function (body) {
        this.host = body; this.ensureStyle();
        body.style.padding = '0';
        body.innerHTML = '<div class="bo-root"><aside class="bo-side"></aside><main class="bo-main"><div class="bo-top"></div><div class="bo-body"></div></main></div>';
        this.root = body.querySelector('.bo-root');
        const top = body.querySelector('.bo-top');
        top.innerHTML = `<label class="bo-search">${this.ico('search')}<input class="bo-q" value="${this.esc(this.q)}" placeholder="${this.esc(tl('l.berkeoyun.search_games'))}" autocomplete="off" spellcheck="false"></label>`;
        const q$ = top.querySelector('.bo-q');
        q$.addEventListener('keydown', (e) => e.stopPropagation());
        q$.oninput = () => { this.q = q$.value; this.paint(); };
        this.paintSide(); this.paint();
    },

    paintSide: function () {
        const side = this.root && this.root.querySelector('.bo-side'); if (!side) return;
        const all = this.games(), inst = all.filter(a => a.installed).length, E = this.esc;
        const nav = (id, ic, label, n) => `<button class="bo-nav ${this.type === id ? 'on' : ''}" data-nav="${id}" title="${E(label)}"><span class="ico">${this.ico(ic)}</span><span>${E(label)}</span>${n != null ? `<em class="n" style="font-style:normal">${n}</em>` : ''}</button>`;
        const cnt = (k) => all.filter(a => this.meta(a).type === k).length;
        side.innerHTML = `<div class="bo-brand">${this.logo(40, 'side')}<div><b>BerkeOyun</b><small>${E(tl('l.berkeoyun.game_store'))}</small></div></div>
            ${nav('discover', 'compass', tl('l.berke_dw.discover'))}
            ${nav('library', 'lib', tl('l.berkeoyun.library'), inst)}
            <div class="bo-sec">${E(tl('l.berkeoyun.genres'))}</div>
            ${nav('solo', 'solo', this.typeLabel('solo'), cnt('solo'))}${nav('duo', 'duo', this.typeLabel('duo'), cnt('duo'))}${nav('party', 'party', this.typeLabel('party'), cnt('party'))}${nav('retro', 'retro', this.typeLabel('retro'), cnt('retro'))}
            <div class="bo-sidefoot"><div class="t" style="font-size:12px;color:var(--bo-sub)">${inst}/${all.length} ${E(tl('l.berkeoyun.installed'))}</div>
                <div class="bo-meter t"><i style="width:${all.length ? Math.round(inst / all.length * 100) : 0}%"></i></div>
                <button class="bo-btn ghost sm bo-all" style="width:100%" ${inst === all.length ? 'disabled' : ''} title="${E(tl('l.berkeoyun.download_all'))}">${this.ico('dl')}<span>${E(tl('l.berkeoyun.download_all'))}</span></button></div>`;
        side.querySelectorAll('[data-nav]').forEach(b => b.onclick = () => { this.type = b.dataset.nav; this.q = ''; const i = this.root.querySelector('.bo-q'); if (i) i.value = ''; this.paintSide(); this.paint(); });
        const all$ = side.querySelector('.bo-all'); if (all$) all$.onclick = () => this.games().filter(a => !a.installed).forEach(a => this.download(a.id));
    },

    actions: function (a, big) {
        const E = this.esc, busy = this.busy[a.id];
        if (busy != null) return `<div class="bo-prog" data-prog="${a.id}"><div class="bo-bar"><i style="width:${busy}%"></i></div><div class="bo-pt">${E(tl('l.berkeoyun.downloading'))} <span>${busy}%</span></div></div>`;
        if (a.installed) return `<div class="bo-act"><button class="bo-btn play ${big ? '' : 'sm'}" data-play="${a.id}">${this.ico('play')}${E(tl('l.berkeoyun.play'))}</button><button class="bo-btn del ${big ? '' : 'sm'}" data-del="${a.id}" title="${E(tl('l.berkeoyun.remove'))}">${this.ico('trash')}</button></div>`;
        return `<div class="bo-act"><button class="bo-btn get ${big ? '' : 'sm'}" data-get="${a.id}">${this.ico('dl')}${E(tl('l.berkeoyun.download'))}</button></div>`;
    },
    card: function (a, i) {
        const E = this.esc, m = this.meta(a), [c1, c2] = this.pal(a.id);
        return `<div class="bo-card ${a.installed ? 'inst' : ''}" style="--c1:${c1};--c2:${c2};animation-delay:${Math.min(i, 14) * 28}ms">
            <div class="bo-art"><span class="bo-badge">${E(this.typeLabel(m.type))}</span>${a.installed ? `<span class="bo-ok">${this.ico('check')}</span>` : ''}${this.icon(a, 62)}</div>
            <div class="bo-cb"><b>${E(a.name)}</b><p>${E(m.d)}</p>${this.actions(a)}</div></div>`;
    },
    row: function (a, i) {
        const E = this.esc, s = this.stat(a.id), [c1, c2] = this.pal(a.id), m = this.meta(a);
        return `<div class="bo-row" style="--c1:${c1};--c2:${c2};animation-delay:${Math.min(i, 12) * 30}ms"><div class="ic">${this.icon(a, 36)}</div>
            <div class="tx"><b>${E(a.name)}</b><span>${E(this.typeLabel(m.type))}</span></div>
            <div class="bo-stats"><div><strong>${s.plays || 0}</strong>${E(tl('l.berkeoyun.plays'))}</div><div><strong>${E(this.fmtTime(s.ms || 0))}</strong>${E(tl('l.berkeoyun.time'))}</div></div>
            <div style="width:150px">${this.actions(a)}</div></div>`;
    },
    heroHtml: function (list) {
        const E = this.esc, f = list[this.heroIdx % list.length]; if (!f) return '';
        const [c1, c2] = this.pal(f.id), m = this.meta(f), tg = this.TAGLINES[f.id];
        return `<section class="bo-hero" style="--c1:${c1};--c2:${c2}"><div class="bo-hero-t"><span class="bo-tag">★ ${E(tl('l.berke_dw.featured'))}</span>
            <h2>${E(f.name)}</h2><div class="sub">${E(tg ? tl(tg) : this.typeLabel(m.type))}</div><p>${E(m.d)}</p>${this.actions(f, true)}</div>
            <div class="bo-hero-art">${this.icon(f, 150)}</div>
            <div class="bo-dots">${list.map((x, i) => `<button data-hero="${i}" class="${i === this.heroIdx % list.length ? 'on' : ''}" aria-label="${E(x.name)}"></button>`).join('')}</div></section>`;
    },
    empty: function (title, sub) { return `<div class="bo-empty">${this.logo(72, 'e' + Math.random().toString(36).slice(2, 6))}<h4>${this.esc(title)}</h4><div>${this.esc(sub)}</div></div>`; },

    paint: function () {
        const bodyEl = this.root && this.root.querySelector('.bo-body'); if (!bodyEl) return;
        const E = this.esc, all = this.games(), q = this.q.trim().toLowerCase();
        let html = '';
        const grid = (list) => `<div class="bo-grid">${list.map((a, i) => this.card(a, i)).join('')}</div>`;
        this._stopHero();
        if (q) {
            const list = all.filter(a => String(a.name).toLowerCase().includes(q) || this.meta(a).d.toLowerCase().includes(q));
            html = `<div class="bo-h"><h3>${E(tl('l.berke_dw.search_results'))}</h3><span>${list.length}</span></div>` + (list.length ? grid(list) : this.empty(tl('l.berkeoyun.no_results'), tl('l.berkeoyun.try_something_else')));
        } else if (this.type === 'library') {
            const list = all.filter(a => a.installed);
            html = `<div class="bo-banner"><div class="ic">${this.ico('lib')}</div><div><h2>${E(tl('l.berkeoyun.library'))}</h2><span>${list.length} ${E(tl('l.berkeoyun.installed_games'))}</span></div></div><div style="height:12px"></div>` +
                (list.length ? list.map((a, i) => this.row(a, i)).join('') : this.empty(tl('l.berkeoyun.no_games_yet'), tl('l.berkeoyun.grab_a_game_from_discover')));
        } else if (['solo', 'duo', 'party', 'retro'].includes(this.type)) {
            const list = all.filter(a => this.meta(a).type === this.type);
            html = `<div class="bo-banner"><div class="ic">${this.ico(this.type)}</div><div><h2>${E(this.typeLabel(this.type))}</h2><span>${list.length} ${E(tl('l.berkeoyun.games'))}</span></div></div><div style="height:14px"></div>` + grid(list);
        } else {
            const feat = this.FEATURED.map(id => all.find(a => a.id === id)).filter(Boolean);
            const fresh = all.filter(a => !a.installed);
            html = this.heroHtml(feat.length ? feat : all) +
                (fresh.length ? `<div class="bo-h"><h3>${E(tl('l.berkeoyun.new_games'))}</h3><span>${E(tl('l.berkeoyun.not_downloaded_yet'))}</span></div>${grid(fresh.slice(0, 8))}` : '') +
                `<div class="bo-h"><h3>${E(tl('l.berkeoyun.all_games'))}</h3><span>${all.length}</span></div>${grid(all)}`;
            this._feat = feat.length ? feat : all;
        }
        bodyEl.innerHTML = html;
        this.wire(bodyEl);
        if (!q && this.type === 'discover') this._startHero();
    },
    wire: function (el) {
        el.querySelectorAll('[data-get]').forEach(b => b.onclick = () => this.download(b.dataset.get));
        el.querySelectorAll('[data-play]').forEach(b => b.onclick = () => openApp(b.dataset.play));
        el.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { BerkeDW.uninstall(b.dataset.del); this.refresh(); });
        el.querySelectorAll('[data-hero]').forEach(b => b.onclick = () => { this.heroIdx = +b.dataset.hero; this._swapHero(); });
    },
    _swapHero: function () {
        const old = this.root && this.root.querySelector('.bo-hero'); if (!old || !this._feat) return;
        const tmp = document.createElement('div'); tmp.innerHTML = this.heroHtml(this._feat);
        old.replaceWith(tmp.firstElementChild); this.wire(this.root.querySelector('.bo-hero'));
        this._startHero();
    },
    _startHero: function () {
        this._stopHero();
        if (!this._feat || this._feat.length < 2) return;
        this._hero = setInterval(() => {
            if (!this.root || !this.root.isConnected) return this._stopHero();
            if (this.root.querySelector('.bo-hero:hover')) return;
            this.heroIdx = (this.heroIdx + 1) % this._feat.length; this._swapHero();
        }, 6500);
    },
    _stopHero: function () { if (this._hero) { clearInterval(this._hero); this._hero = null; } },

    refresh: function () { if (this.host && this.host.isConnected && this.root) { this.paintSide(); this.paint(); } },

    download: function (id) {
        if (this.busy[id] != null) return;
        const app = BerkeDW.apps.find(a => a.id === id); if (!app || app.installed) return;
        this.busy[id] = 0; this.paint();
        const tick = () => {
            this.busy[id] += 12 + Math.floor(Math.random() * 18);
            if (this.busy[id] >= 100) { delete this.busy[id]; BerkeDW.install(id); this.refresh(); return; }
            if (this.root) this.root.querySelectorAll('[data-prog="' + id + '"]').forEach(p => { p.querySelector('i').style.width = this.busy[id] + '%'; p.querySelector('.bo-pt span').textContent = this.busy[id] + '%'; });
            setTimeout(tick, 120);
        };
        setTimeout(tick, 120);
    },
    teardown: function () { this._stopHero(); this.host = null; this.root = null; }
};
window.BerkeOyun = BerkeOyun;
LiteApps.register('berkeoyun', { setup: (win, body) => BerkeOyun.render(body), teardown: () => BerkeOyun.teardown() });
