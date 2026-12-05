const GK = (function () {
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const btn = 'padding:6px 12px;border:0;border-radius:8px;cursor:pointer;background:rgba(255,255,255,.12);color:#fff;font:600 12.5px system-ui;';
    const btnOn = btn + 'background:rgba(0,212,255,.18);color:#7fe0ff;';
    const sel = btn;

    function frame(o) {
        return `<div style="height:100%;overflow:auto;box-sizing:border-box;padding:14px;display:flex;flex-direction:column;align-items:center;gap:10px;color:#fff;font:13px system-ui,sans-serif;background:#0d1020;">
            <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;align-items:center;">${o.ctrl || ''}</div>
            <div style="min-height:18px;font-weight:600;text-align:center;">${o.status || ''}</div>
            ${o.label ? `<div style="color:#7fe0ff;font-size:11.5px;margin-top:-4px;">${o.label}</div>` : ''}
            ${o.body || ''}
            ${o.foot ? `<div style="opacity:.8;font-size:12.5px;text-align:center;">${o.foot}</div>` : ''}
        </div>`;
    }

    function withP2P(cb) {
        if (window.GameP2P) { cb(); return; }
        if (typeof loadLazyScript === 'function') loadLazyScript('js/apps/games/game-p2p.js').then(cb).catch(() => {});
    }

    function openOnline(game, id, hooks) {
        const body = game.host; if (!body) return;
        const win = body.closest('.window') || body;
        withP2P(() => {
            if (!game.net || game.net._gone || game.net.container !== win) {
                if (game.net) { try { game.net.destroy(); } catch (e) {  } }
                game.net = GameP2P.attach(id, win, hooks);
            }
            game.net.open();
        });
    }

    async function sha(str) {
        try {
            if (window.crypto && crypto.subtle) {
                const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
                return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
            }
        } catch (e) {  }
        let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
        for (let i = 0; i < str.length; i++) {
            const ch = str.charCodeAt(i);
            h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677);
        }
        h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
        h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
        return 'f' + (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
    }
    function salt() {
        try { return Array.from(crypto.getRandomValues(new Uint8Array(8))).map(b => b.toString(16).padStart(2, '0')).join(''); }
        catch (e) { return Math.random().toString(16).slice(2, 18); }
    }
    function win(on, id) { try { if (!on && window.Lite5) Lite5.games.reportWin(id); } catch (e) {  } }

    function hero(o) {
        const chips = (o.chips || []).map(c => `<span class="gk-chip">${esc(c)}</span>`).join('');
        const steps = (o.steps || []).map((t, i) => `<div class="gk-st"><i class="gk-n">${i + 1}</i><span>${t}</span></div>`).join('');
        return `<style>.gk-hero{position:absolute;inset:0;container-type:size;background:radial-gradient(ellipse at 50% 25%,var(--a) 0%,var(--b) 80%);color:#fff;font-family:system-ui,'Segoe UI',sans-serif}
.gk-hin{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.8em;padding:1em;box-sizing:border-box;text-align:center;font-size:clamp(11px,2.1cqmin,17px);overflow:auto}
.gk-hicon{width:6em;height:6em;flex:none;border-radius:1.7em;background:rgba(255,255,255,.13);border:1px solid rgba(255,255,255,.28);display:flex;align-items:center;justify-content:center;box-shadow:0 .6em 2em rgba(0,0,0,.35)}
.gk-hicon svg{width:62%;height:62%;fill:none;stroke:#fff;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.gk-htitle{font-size:2.5em;font-weight:900;letter-spacing:-.01em;line-height:1.05;text-shadow:0 .08em .4em rgba(0,0,0,.35)}
.gk-htag{font-size:1.1em;opacity:.88;max-width:30em}
.gk-chips{display:flex;gap:.5em;flex-wrap:wrap;justify-content:center}
.gk-chip{padding:.28em .85em;border-radius:2em;background:rgba(0,0,0,.28);font-weight:700;font-size:.9em}
.gk-steps{display:flex;flex-direction:column;gap:.55em;width:min(30em,92%);text-align:left}
.gk-st{display:flex;gap:.75em;align-items:flex-start;padding:.55em .8em;border-radius:.9em;background:rgba(0,0,0,.24);line-height:1.35}
.gk-n{flex:none;width:1.7em;height:1.7em;border-radius:50%;background:#fff;color:var(--b);display:flex;align-items:center;justify-content:center;font-weight:900;font-style:normal}
.gk-cta{margin-top:.3em;padding:.8em 2.6em;border:0;border-radius:3em;cursor:pointer;background:#fff;color:var(--b);font:800 1.15em system-ui,sans-serif;box-shadow:0 .4em 1.4em rgba(0,0,0,.4);transition:transform .12s}
.gk-cta:hover{transform:scale(1.05)}
@container (max-height:520px){.gk-steps{display:none}.gk-hicon{width:4.2em;height:4.2em}}
</style><div class="gk-hero" style="--a:${o.from};--b:${o.to}"><div class="gk-hin"><div class="gk-hicon">${o.icon}</div><div class="gk-htitle">${esc(o.title)}</div><div class="gk-htag">${esc(o.tag)}</div><div class="gk-chips">${chips}</div><div class="gk-steps">${steps}</div><button class="gk-cta ${o.cls || ''}">${esc(o.cta)}</button></div></div>`;
    }

    return { esc, btn, btnOn, sel, frame, hero, withP2P, openOnline, sha, salt, win };
})();
window.GK = GK;
