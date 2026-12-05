const GameHub = {
    _iv: null, host: null,
    T: (k, fb, v) => (typeof t === 'function' ? t(k, fb, v) : fb),
    esc: (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    fmtTime(ms) {
        const m = Math.round(ms / 60000);
        if (m < 1) return ms > 0 ? this.T('gamehub.lt_min', '< 1 dk') : '—';
        if (m < 60) return this.T('gamehub.min', '{n} dk', { n: m });
        return this.T('gamehub.hr', '{h} sa {m} dk', { h: Math.floor(m / 60), m: m % 60 });
    },
    fmtLast(ts) {
        if (!ts) return this.T('gamehub.never', 'Henüz oynanmadı');
        try { return new Date(ts).toLocaleDateString(typeof getCurrentLocale === 'function' ? getCurrentLocale() : undefined, { day: '2-digit', month: 'short' }); } catch (e) { return ''; }
    },
    icon(app, size) {
        try { if (typeof appIconHtml === 'function') return appIconHtml(app.id, app.icon, size); } catch (e) {  }
        return '<span style="font-size:' + size + 'px;line-height:1">' + this.esc(app.icon) + '</span>';
    },
    recLine(r, inline) {
        const E = this.esc.bind(this), T = this.T.bind(this), out = [];
        if (r.best != null) out.push(`<span style="color:#ffd24d;" title="${E(T('gamehub.tip_high', 'Rekor'))}">🏆 ${E(r.best)}</span>`);
        if (r.low != null) out.push(`<span style="color:#7fe0ff;" title="${E(T('gamehub.tip_low', 'En iyi süre'))}">⏱ ${E(T('gamehub.sec', '{n} sn', { n: r.low }))}</span>`);
        if (r.wins) out.push(`<span style="color:#8affb0;" title="${E(T('gamehub.tip_wins', 'Galibiyet'))}">✔ ${E(r.wins)}</span>`);
        if (!out.length) return '';
        return inline ? out.join('') : `<div style="font-size:11px;display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">${out.join('')}</div>`;
    },
    friendsHtml() {
        const E = this.esc.bind(this), T = this.T.bind(this);
        const inRoom = (typeof Collab !== 'undefined') && Collab.inRoom && Collab.inRoom();
        const btn = 'padding:6px 14px;border:0;border-radius:8px;cursor:pointer;font-weight:700;background:#00D4FF;color:#04202a;';
        let h = `<h4 style="margin:18px 0 6px;font-size:14px;">🤝 ${E(T('gamehub.friends', 'Odadaki arkadaşlar'))}</h4>`;
        if (!inRoom) return h + `<div style="opacity:.65;font-size:12.5px;margin-bottom:8px;">${E(T('gamehub.no_room', 'Skor paylaşmak için Ortak Oda (P2P)\'da bir odaya katıl.'))}</div><button class="gh-collab" style="${btn}">${E(T('gamehub.open_collab', 'Ortak Oda\'yı aç'))}</button>`;
        const me = Collab.me, others = Object.keys(Collab.scores || {}).filter(w => w !== me);
        h += `<button class="gh-share" style="${btn}margin-bottom:10px;">📤 ${E(T('gamehub.share', 'Skorlarımı odaya gönder'))}</button>`;
        if (!others.length) return h + `<div style="opacity:.65;font-size:12.5px;">${E(T('gamehub.friends_none', 'Henüz kimse skor paylaşmadı.'))}</div>`;
        return h + others.map(w => `<div style="padding:8px 10px;margin-bottom:8px;border-radius:10px;background:rgba(255,255,255,.05);"><b>${E(w)}</b>${(Collab.scores[w].items || []).map(i => `<div style="display:flex;gap:10px;align-items:center;font-size:12.5px;padding:3px 0;"><span style="flex:1;">${E(i.name)}</span>${this.recLine({ best: i.high, low: i.low, wins: i.wins }, true)}</div>`).join('') || '<div style="opacity:.6;font-size:12px;">—</div>'}</div>`).join('');
    },
    render(body) {
        this.host = body;
        const L5 = window.Lite5 && Lite5.games, games = L5 ? L5.list() : [];
        const rows = games.map(a => { const s = L5.stat(a.id); return { a, plays: s.plays || 0, ms: s.ms || 0, last: s.last || 0, best: L5.best(a.id), low: s.low, wins: s.wins || 0 }; });
        const totalPlays = rows.reduce((n, r) => n + r.plays, 0), totalMs = rows.reduce((n, r) => n + r.ms, 0);
        const fav = rows.slice().sort((x, y) => y.ms - x.ms || y.plays - x.plays)[0];
        const E = (s) => this.esc(s), T = this.T.bind(this);
        const card = (lb, val) => `<div style="flex:1;min-width:120px;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.05);"><div style="font-size:11px;opacity:.6;">${E(lb)}</div><div style="font-size:18px;font-weight:700;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${val}</div></div>`;
        const tiles = rows.map(r => `
            <div class="gh-card" style="display:flex;flex-direction:column;align-items:center;gap:6px;padding:14px 10px;border-radius:14px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.06);">
                <div style="height:44px;display:flex;align-items:center;">${this.icon(r.a, 40)}</div>
                <b style="font-size:13px;text-align:center;">${E(r.a.name)}</b>
                <div style="font-size:11px;opacity:.65;text-align:center;">${r.plays ? E(r.plays === 1 ? T('gamehub.play_one', '{n} kez', { n: 1 }) : T('gamehub.plays_n', '{n} kez', { n: r.plays })) + ' · ' + E(this.fmtTime(r.ms)) : E(T('gamehub.never', 'Henüz oynanmadı'))}</div>
                ${this.recLine(r)}
                <button class="gh-play" data-id="${E(r.a.id)}" data-inst="${r.a.installed ? 1 : 0}" style="margin-top:2px;padding:6px 14px;border:0;border-radius:8px;cursor:pointer;font-weight:700;background:${r.a.installed ? '#00D4FF' : 'rgba(255,255,255,.12)'};color:${r.a.installed ? '#04202a' : '#ddd'};">${E(r.a.installed ? T('gamehub.play', 'Oyna') : T('gamehub.install', 'Yükle ve oyna'))}</button>
            </div>`).join('');
        const board = rows.filter(r => r.best != null || r.low != null || r.wins).sort((x, y) => y.last - x.last).map(r => `<div style="display:flex;align-items:center;gap:10px;padding:7px 4px;border-bottom:1px solid rgba(255,255,255,.06);font-size:12.5px;"><span style="flex:1;">${E(r.a.name)}</span><span style="display:flex;gap:10px;flex-wrap:wrap;justify-content:flex-end;">${this.recLine(r, true)}</span><span style="opacity:.55;min-width:62px;text-align:right;">${E(this.fmtLast(r.last))}</span></div>`).join('');
        body.innerHTML = `
            <div style="height:100%;overflow:auto;padding:16px;color:#eee;font:13px system-ui,sans-serif;box-sizing:border-box;">
                <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:16px;">
                    ${card(T('gamehub.total_plays', 'Toplam oyun'), E(totalPlays))}
                    ${card(T('gamehub.total_time', 'Toplam süre'), E(this.fmtTime(totalMs)))}
                    ${card(T('gamehub.favorite', 'Favori'), fav && (fav.plays || fav.ms) ? E(fav.a.name) : '—')}
                </div>
                <h4 style="margin:0 0 10px;font-size:14px;">${E(T('gamehub.games', 'Oyunlar'))}</h4>
                <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px;margin-bottom:18px;">${tiles || '<div style="opacity:.6;">—</div>'}</div>
                <h4 style="margin:0 0 6px;font-size:14px;">🏆 ${E(T('gamehub.records', 'Rekor tablosu'))}</h4>
                ${board || `<div style="opacity:.6;font-size:12.5px;">${E(T('gamehub.no_records', 'Henüz kayıtlı rekor yok. Oyunları kazandıkça veya skor yaptıkça burada görünür.'))}</div>`}
                ${this.friendsHtml()}
            </div>`;
        body.querySelectorAll('.gh-share').forEach(b => b.addEventListener('click', () => {
            try { if (typeof Collab !== 'undefined' && Collab.shareScores()) { if (typeof showNotification === 'function') showNotification('🤝', T('gamehub.share_sent', 'Skorların odaya gönderildi.'), '🤝'); } } catch (e) {  }
            if (this.host && this.host.isConnected) this.render(this.host);
        }));
        body.querySelectorAll('.gh-collab').forEach(b => b.addEventListener('click', () => { if (typeof openApp === 'function') openApp('collab'); }));
        body.querySelectorAll('.gh-play').forEach(b => b.addEventListener('click', () => {
            const id = b.dataset.id;
            try { if (b.dataset.inst !== '1' && typeof BerkeDW !== 'undefined') BerkeDW.install(id); } catch (e) {  }
            if (typeof openApp === 'function') openApp(id);
            setTimeout(() => { if (this.host && this.host.isConnected) this.render(this.host); }, 700);
        }));
    },
    teardown() { if (this._iv) clearInterval(this._iv); this._iv = null; this.host = null; }
};
LiteApps.register('gamehub', {
    setup: (win, body) => {
        GameHub.render(body);
        if (GameHub._iv) clearInterval(GameHub._iv);
        GameHub._iv = setInterval(() => { if (GameHub.host && GameHub.host.isConnected) GameHub.render(GameHub.host); else GameHub.teardown(); }, 5000);
    },
    teardown: () => GameHub.teardown()
});
