const L6MiniPlayer = (function () {
    'use strict';
    let el = null, timer = 0, pipWin = null, styleEl = null;
    const E = (s) => Lite6.esc(s);

    const css = `
    #l6-mini{position:fixed;right:16px;bottom:92px;width:310px;z-index:99000;color:#fff;border-radius:18px;padding:10px 12px 10px;user-select:none;
        background:linear-gradient(160deg,rgba(40,46,64,.82),rgba(16,20,32,.88));border:1px solid rgba(255,255,255,.2);
        backdrop-filter:blur(20px) saturate(1.5);-webkit-backdrop-filter:blur(20px) saturate(1.5);box-shadow:inset 0 1px 0 rgba(255,255,255,.28),0 16px 40px rgba(0,0,0,.5);font:13px system-ui,sans-serif}
    #l6-mini .m-top{display:flex;align-items:center;gap:10px;cursor:grab}
    #l6-mini .m-art{width:42px;height:42px;border-radius:11px;background:linear-gradient(135deg,#00b4ff,#7a5cff);display:flex;align-items:center;justify-content:center;font-size:21px;flex:none}
    #l6-mini .m-meta{flex:1;min-width:0}
    #l6-mini .m-title{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    #l6-mini .m-sub{opacity:.6;font-size:11.5px;margin-top:2px}
    #l6-mini .m-x{opacity:.55;cursor:pointer;padding:2px 6px;border-radius:6px}
    #l6-mini .m-x:hover{opacity:1;background:rgba(255,255,255,.12)}
    #l6-mini .m-ctl{display:flex;align-items:center;justify-content:center;gap:14px;margin-top:8px}
    #l6-mini .m-b{width:34px;height:34px;border-radius:50%;border:0;color:#fff;cursor:pointer;background:rgba(255,255,255,.1);font-size:15px;display:flex;align-items:center;justify-content:center}
    #l6-mini .m-b:hover{background:rgba(255,255,255,.2)}
    #l6-mini .m-b.main{width:42px;height:42px;background:linear-gradient(135deg,#00b4ff,#6a5cff);font-size:17px;box-shadow:0 6px 16px rgba(0,140,255,.4)}
    #l6-mini .m-bar{height:4px;border-radius:99px;background:rgba(255,255,255,.15);margin-top:9px;cursor:pointer;overflow:hidden}
    #l6-mini .m-bar>i{display:block;height:100%;width:0;background:linear-gradient(90deg,#00d4ff,#7a5cff);border-radius:inherit}
    #l6-mini .m-empty{text-align:center;opacity:.8;padding:6px 0 2px}
    `;

    function audio() { return (typeof MusicState !== 'undefined' && MusicState.audioEl) ? MusicState.audioEl : null; }
    function cur() { try { return MusicState.playlist[MusicState.index] || null; } catch (e) { return null; } }
    const fmt = (s) => { if (!isFinite(s)) return '0:00'; s = Math.floor(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

    function build() {
        if (!styleEl) { styleEl = document.createElement('style'); styleEl.id = 'l6-mini-style'; styleEl.textContent = css; document.head.appendChild(styleEl); }
        el = document.createElement('div'); el.id = 'l6-mini';
        const pipOk = ('documentPictureInPicture' in window);
        el.innerHTML = `
            <div class="m-top"><div class="m-art">🎵</div>
                <div class="m-meta"><div class="m-title"></div><div class="m-sub"></div></div>
                ${pipOk ? `<span class="m-x" data-a="pip" title="${E(tl('l.miniplayer.float_outside_the_app'))}">⧉</span>` : ''}
                <span class="m-x" data-a="close" title="${E(tl('l.airdrop.close'))}">✕</span></div>
            <div class="m-bar" data-a="seek"><i></i></div>
            <div class="m-ctl">
                <button class="m-b" data-a="prev" title="${E(tl('l.miniplayer.previous'))}">⏮</button>
                <button class="m-b main" data-a="toggle"></button>
                <button class="m-b" data-a="next" title="${E(tl('l.miniplayer.next'))}">⏭</button>
                <button class="m-b" data-a="open" title="${E(tl('l.miniplayer.open_music_player'))}">♫</button>
            </div>`;
        document.body.appendChild(el);

        el.addEventListener('click', (e) => {
            const b = e.target.closest('[data-a]'); if (!b) return;
            const a = b.dataset.a, au = audio();
            if (a === 'close') hide();
            else if (a === 'prev') { if (typeof musicPrev === 'function') musicPrev(); }
            else if (a === 'next') { if (typeof musicNext === 'function') musicNext(); }
            else if (a === 'open') { if (typeof openApp === 'function') openApp('music'); }
            else if (a === 'pip') togglePip();
            else if (a === 'toggle') {
                if (!MusicState.playlist.length) { if (typeof openApp === 'function') openApp('music'); return; }
                if (typeof musicToggle === 'function') musicToggle();
            } else if (a === 'seek' && au && isFinite(au.duration)) {
                const r = b.getBoundingClientRect(); au.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * au.duration;
            }
            setTimeout(paint, 60);
        });
        const top = el.querySelector('.m-top');
        top.addEventListener('pointerdown', (e) => {
            if (e.target.closest('.m-x')) return;
            const r = el.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
            el.style.right = 'auto'; el.style.bottom = 'auto'; el.style.left = r.left + 'px'; el.style.top = r.top + 'px';
            top.setPointerCapture(e.pointerId); top.style.cursor = 'grabbing';
            const mv = (ev) => {
                el.style.left = Math.max(0, Math.min(window.innerWidth - el.offsetWidth, ev.clientX - dx)) + 'px';
                el.style.top = Math.max(0, Math.min(window.innerHeight - 60, ev.clientY - dy)) + 'px';
            };
            const up = () => { top.removeEventListener('pointermove', mv); top.removeEventListener('pointerup', up); top.style.cursor = ''; Lite6.set('mini_pos', { l: el.style.left, t: el.style.top }); };
            top.addEventListener('pointermove', mv); top.addEventListener('pointerup', up);
        });
        const pos = Lite6.get('mini_pos', null);
        if (pos && pos.l) { el.style.right = 'auto'; el.style.bottom = 'auto'; el.style.left = pos.l; el.style.top = pos.t; }
    }

    function paint() {
        if (!el) return;
        const c = cur(), au = audio(), playing = !!(au && !au.paused);
        const root = el;
        root.querySelector('.m-title').textContent = c ? String(c.name || '').replace(/\.[^.]+$/, '') : tl('l.miniplayer.nothing_playing');
        root.querySelector('.m-sub').textContent = c ? (fmt(au && au.currentTime) + ' / ' + fmt(au && au.duration)) : tl('l.miniplayer.add_a_song_from_music_player');
        root.querySelector('.m-b.main').textContent = playing ? '⏸' : '▶';
        const bar = root.querySelector('.m-bar>i'); if (bar) bar.style.width = (au && isFinite(au.duration) && au.duration > 0 ? (au.currentTime / au.duration * 100) : 0) + '%';
    }

    async function togglePip() {
        if (pipWin) { try { pipWin.close(); } catch (e) {} return; }
        try {
            pipWin = await window.documentPictureInPicture.requestWindow({ width: 330, height: 150 });
            const st = pipWin.document.createElement('style');
            st.textContent = css + '#l6-mini{position:static !important;width:auto !important;box-shadow:none !important;border-radius:0 !important;height:100vh;box-sizing:border-box} body{margin:0;background:#121624}';
            pipWin.document.head.appendChild(st);
            pipWin.document.body.appendChild(el);
            pipWin.addEventListener('pagehide', () => { pipWin = null; if (el) document.body.appendChild(el); });
        } catch (e) { pipWin = null; LiteUI.notify('⧉', tl('l.miniplayer.could_not_open_the_floating_window')); }
    }

    function show() {
        if (!el) build();
        Lite6.set('miniplayer_on', true);
        paint(); clearInterval(timer); timer = setInterval(() => { if (!document.hidden) paint(); }, 500);
    }
    function hide() {
        Lite6.set('miniplayer_on', false);
        clearInterval(timer); timer = 0;
        if (pipWin) { try { pipWin.close(); } catch (e) {} pipWin = null; }
        if (el) { el.remove(); el = null; }
    }
    return { show, hide, toggle: function () { el ? hide() : show(); return !!el; }, isOn: () => !!el };
})();
window.L6MiniPlayer = L6MiniPlayer;
