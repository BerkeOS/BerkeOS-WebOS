const TaskbarContext = (function () {
    'use strict';
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    let menu = null;

    const OWN = '.taskbar-app, .pin-icon, .taskbar-start, .taskbar-search, input, textarea, #taskbar-desktops .vd-taskview-btn,' +
        '.b2-btn, .w11-btn, .w11-start, #w11-start, #b2-start2, #b2-grid, #b2-addmenu, .b2-search, .a3-b, #a3-pop, [data-app]';

    const SVG = (p) => `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
    const IC = {
        settings: SVG('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
        pulse: SVG('<path d="M3 12h4l3-8 4 16 3-8h4"/>'),
        taskview: SVG('<rect x="8" y="3.5" width="12.5" height="12.5" rx="3"/><path d="M16 20.5H7a3.5 3.5 0 0 1-3.5-3.5V8"/>'),
        desktop: SVG('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>'),
        hide: SVG('<path d="M4 15l8 5 8-5"/><path d="M4 9l8 5 8-5-8-5z"/>'),
        user: SVG('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
        lock: SVG('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
        check: SVG('<path d="M5 12.5l4.5 4.5L19 7.5"/>')
    };

    function style() { try { const v = localStorage.getItem('berkeos_taskbar_style'); return (v === 'apple' || v === 'win11' || v === 'bar2' || v === 'aurora') ? v : 'berke'; } catch (e) { return 'berke'; } }
    function autohideOn() { try { return !!(BarOptions.getCfg().autohide); } catch (e) { return false; } }

    function injectCss() {
        if (document.getElementById('tbctx-style')) return;
        const s = document.createElement('style'); s.id = 'tbctx-style';
        s.textContent = `
        /* Görünüm Alt Bar ayarlarını izler: Alt Bar 2'de "Alt bara sabitle" menüsüyle AYNI değişkenler (--b2-panel / --b2-blur / --b2-r),
           diğer alt barlarda alt bar rengi, saydamlığı ve bulanıklığı (--taskbar-bg / --taskbar-blur). Liquid Glass açıksa alt barla aynı cam. */
        #tbctx{--tbp:var(--taskbar-bg,rgba(30,34,44,.95));--tbb:var(--taskbar-blur,16px);--tbr:12px;--tbs:rgba(255,255,255,.14);
            position:fixed;z-index:100001;min-width:232px;padding:6px;border-radius:var(--tbr);color:#fff;font-size:13px;user-select:none;
            background:var(--tbp);border:1px solid var(--tbs);
            backdrop-filter:blur(var(--tbb)) saturate(140%);-webkit-backdrop-filter:blur(var(--tbb)) saturate(140%);
            box-shadow:0 14px 40px rgba(0,0,0,.55);transform-origin:bottom center;animation:tbctx-in .16s cubic-bezier(.3,1.3,.5,1) both}
        body.taskbar-bar2 #tbctx{--tbp:var(--b2-panel,rgba(30,34,44,.95));--tbb:var(--b2-blur,22px);--tbr:calc(var(--b2-r,18px) * .8);--tbs:var(--b2-stroke,rgba(255,255,255,.10))}
        @keyframes tbctx-in{from{opacity:0;transform:translateY(8px) scale(.96)}to{opacity:1;transform:none}}
        #tbctx .tbi{display:flex;align-items:center;gap:11px;padding:9px 12px;border-radius:9px;cursor:pointer;transition:background .12s}
        #tbctx .tbi:hover{background:rgba(255,255,255,.14)}
        #tbctx .tbi .ic{display:inline-flex;width:18px;justify-content:center;opacity:.9}
        #tbctx .tbi .lb{flex:1;white-space:nowrap}
        #tbctx .tbi .ck{display:inline-flex;color:#37e0ff}
        #tbctx .tbi.dis{opacity:.4;pointer-events:none}
        #tbctx .tbsep{height:1px;margin:5px 6px;background:rgba(255,255,255,.12)}`;
        document.head.appendChild(s);
    }

    function close() { if (menu) { menu.remove(); menu = null; } }

    function openSettings() {
        if (typeof openApp === 'function') openApp('settings');
        setTimeout(() => { if (typeof switchSettingsTab === 'function') switchSettingsTab('personalization'); }, 150);
    }

    function rows() {
        const r = [];
        r.push({ ic: IC.settings, lb: tl('l.taskbar_context.taskbar_settings'), fn: openSettings });
        r.push({ sep: 1 });
        r.push({ ic: IC.pulse, lb: tl('l.taskbar_context.task_manager'), fn: () => { if (typeof openApp === 'function') openApp('taskmgr'); } });
        r.push({ ic: IC.taskview, lb: tl('l.taskbar_context.task_view'), fn: () => { if (typeof toggleTaskView === 'function') toggleTaskView(null); } });
        r.push({ ic: IC.desktop, lb: tl('l.taskbar_context.show_desktop'), fn: () => { if (typeof showDesktop === 'function') showDesktop(); } });
        if (style() !== 'apple' && typeof BarOptions !== 'undefined' && BarOptions.setCfg) {
            const on = autohideOn();
            r.push({ sep: 1 });
            r.push({ ic: IC.hide, lb: tl('l.taskbar_context.auto_hide_taskbar'), ck: on, fn: () => BarOptions.setCfg({ autohide: !on }) });
        }
        r.push({ sep: 1 });
        r.push({ ic: IC.user, lb: tl('l.taskbar_context.switch_user'), fn: () => { if (typeof openSwitchUserScreen === 'function') openSwitchUserScreen(); } });
        return r;
    }

    function open(e) {
        close(); injectCss();
        const m = document.createElement('div'); m.id = 'tbctx';
        const list = rows();
        m.innerHTML = list.map((x, i) => x.sep ? '<div class="tbsep"></div>'
            : `<div class="tbi" data-i="${i}"><span class="ic">${x.ic}</span><span class="lb">${esc(x.lb)}</span>${x.ck ? `<span class="ck">${IC.check}</span>` : ''}</div>`).join('');
        m.addEventListener('click', (ev) => {
            const it = ev.target.closest('.tbi'); if (!it) return;
            const row = list[+it.dataset.i]; close();
            try { row.fn(); } catch (err) { console.warn('[TaskbarContext]', err); }
        });
        m.addEventListener('contextmenu', (ev) => ev.preventDefault());
        m.style.visibility = 'hidden';
        if (style() !== 'bar2') {
            try {
                const c = getComputedStyle(document.documentElement).getPropertyValue('--taskbar-bg').trim();
                const mm = /rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:[ ,/]+([\d.]+))?/.exec(c);
                if (mm) { const a = mm[4] === undefined ? 1 : parseFloat(mm[4]); m.style.setProperty('--tbp', `rgba(${mm[1]}, ${mm[2]}, ${mm[3]}, ${Math.min(0.97, 0.5 + a / 2).toFixed(2)})`); }
            } catch (e) {  }
        }
        document.body.appendChild(m); menu = m;
        const w = m.offsetWidth, h = m.offsetHeight;
        const x = Math.max(6, Math.min(e.clientX, window.innerWidth - w - 6));
        const y = (e.clientY > window.innerHeight / 2) ? Math.max(6, e.clientY - h - 8) : Math.min(window.innerHeight - h - 6, e.clientY + 8);
        m.style.left = x + 'px'; m.style.top = y + 'px';
        if (e.clientY <= window.innerHeight / 2) m.style.transformOrigin = 'top center';
        m.style.visibility = '';
    }

    document.addEventListener('contextmenu', (e) => {
        const t = e.target;
        if (!t || !t.closest) return;
        if (!t.closest('#taskbar')) { close(); return; }
        if (t.closest('#apple-dock, #tbctx')) return;
        if (t.closest(OWN)) return;
        e.preventDefault(); e.stopPropagation();
        open(e);
    }, true);

    document.addEventListener('pointerdown', (e) => { if (menu && !menu.contains(e.target)) close(); }, true);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    window.addEventListener('blur', close);
    window.addEventListener('resize', close);

    return { open, close };
})();
window.TaskbarContext = TaskbarContext;
