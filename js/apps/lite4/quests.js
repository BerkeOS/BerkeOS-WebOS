const Quests = {
    host: null,
    POOL: [
        { id: 'open5',  icon: '🪟', key: 'opens',      n: 5, coin: 10, nm: 'l.quests.q_open5' },
        { id: 'focus1', icon: '🎯', key: 'focus_done', n: 1, coin: 25, nm: 'l.quests.q_focus1' },
        { id: 'file3',  icon: '📄', key: 'files',      n: 3, coin: 15, nm: 'l.quests.q_file3' },
        { id: 'share2', icon: '📤', key: 'shares',     n: 2, coin: 15, nm: 'l.quests.q_share2' },
        { id: 'pin1',   icon: '📌', key: 'pins',       n: 1, coin: 10, nm: 'l.quests.q_pin1' },
        { id: 'room1',  icon: '🚪', key: 'rooms',      n: 1, coin: 20, nm: 'l.quests.q_room1' },
        { id: 'gen1',   icon: '🪄', key: 'appgen',     n: 1, coin: 40, nm: 'l.quests.q_gen1' }
    ],
    SHOP: [
        { id: 'b_rocket', icon: '🚀', price: 50, nm: 'l.quests.badge_b_rocket' },
        { id: 'b_crown',  icon: '👑', price: 150, nm: 'l.quests.badge_b_crown' },
        { id: 'b_fire',   icon: '🔥', price: 80, nm: 'l.quests.badge_b_fire' },
        { id: 'b_robot',  icon: '🤖', price: 120, nm: 'l.quests.badge_b_robot' },
        { id: 'b_gem',    icon: '💎', price: 300, nm: 'l.quests.badge_b_gem' }
    ],
    WEEKLY: [
        { id: 'w_open40', icon: '🪟', key: 'opens',      n: 40, coin: 100, nm: 'l.quests.q_w_open40' },
        { id: 'w_focus5', icon: '🎯', key: 'focus_done', n: 5,  coin: 120, nm: 'l.quests.q_w_focus5' },
        { id: 'w_file15', icon: '📄', key: 'files',      n: 15, coin: 100, nm: 'l.quests.q_w_file15' },
        { id: 'w_py10',   icon: '🐍', key: 'python',     n: 10, coin: 120, nm: 'l.quests.q_w_py10' },
        { id: 'w_room5',  icon: '🚪', key: 'rooms',      n: 5,  coin: 100, nm: 'l.quests.q_w_room5' }
    ],
    week: function () {
        const now = Date.now(), idx = (new Date(now).getUTCDay() + 6) % 7;
        const days = []; for (let i = 0; i < 7; i++) days.push(new Date(now - (idx - i) * 864e5).toISOString().slice(0, 10));
        let seed = 0; for (const c of days[0]) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return { id: days[0], days: days, ch: this.WEEKLY[seed % this.WEEKLY.length] };
    },
    weekProgress: function (w) { const c = Lite4.get('counters', {}); let t = 0; w.days.forEach(d => { t += ((c[d] || {})[w.ch.key]) || 0; }); return Math.min(w.ch.n, t); },
    claimWeek: function () {
        const w = this.week(), s = this.state(), k = 'W' + w.id + ':' + w.ch.id;
        if (s.claimed[k] || this.weekProgress(w) < w.ch.n) return;
        s.claimed[k] = 1; Lite4.set('quests', s);
        if (typeof BerkeCoin !== 'undefined') BerkeCoin.add(w.ch.coin);
        if (typeof Achievements !== 'undefined') Achievements.unlock('quests_week');
        this.draw();
    },
    nm: function (o) { return tl(o.nm); },

    today: function () {
        const day = new Date().toISOString().slice(0, 10);
        let seed = 0; for (const c of day) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
        const pool = this.POOL.filter(q => q.key !== 'pins' || (Lite4.pinConf && Lite4.pinConf().on)), out = [];
        while (out.length < 3) { seed = (seed * 1664525 + 1013904223) >>> 0; out.push(pool.splice(seed % pool.length, 1)[0]); }
        return { day, quests: out };
    },
    state: () => Lite4.get('quests', { claimed: {}, streak: 0, lastDay: '', badges: [], equipped: '' }),
    progress: function (q, day) { const c = Lite4.get('counters', {}); return Math.min(q.n, ((c[day] || {})[q.key]) || 0); },
    claim: function (q, day) {
        const s = this.state(), k = day + ':' + q.id;
        if (s.claimed[k] || this.progress(q, day) < q.n) return;
        s.claimed[k] = 1;
        if (s.lastDay !== day) {
            const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
            s.streak = s.lastDay === y ? s.streak + 1 : 1; s.lastDay = day;
        }
        Lite4.set('quests', s);
        if (typeof BerkeCoin !== 'undefined') BerkeCoin.add(q.coin);
        const left = this.today().quests.filter(x => !s.claimed[day + ':' + x.id]).length;
        if (left === 0 && typeof Achievements !== 'undefined') Achievements.unlock('quests_day');
        if (s.streak >= 3 && typeof Achievements !== 'undefined') Achievements.unlock('quests_streak3');
        this.draw();
    },
    buy: function (b) {
        const s = this.state();
        if (s.badges.includes(b.id)) { s.equipped = s.equipped === b.id ? '' : b.id; Lite4.set('quests', s); this.draw(); return; }
        if (typeof BerkeCoin === 'undefined' || !BerkeCoin.spend(b.price)) { LiteUI.notify('🏅', tl('l.quests.not_enough_berkecoin'), '⚠️'); return; }
        s.badges.push(b.id); s.equipped = b.id; Lite4.set('quests', s); this.draw();
    },

    render: function (body) {
        this.host = body;
        this._on = () => this.draw();
        Lite4.on('count', this._on); window.addEventListener('berkecoin:change', this._on);
        this.draw();
    },
    draw: function () {
        const body = this.host; if (!body) return;
        const { day, quests } = this.today(), s = this.state();
        const coin = typeof BerkeCoin !== 'undefined' ? BerkeCoin.get() : 0;
        const eq = this.SHOP.find(b => b.id === s.equipped);
        body.innerHTML = `<div class="l4"><div class="l4-row"><h3>🏅 ${tl('l.quests.quests_rewards')}</h3><span class="l4-grow"></span>
            <span class="l4-card" style="padding:4px 10px">${eq ? eq.icon + ' ' : ''}🪙 <b>${coin}</b></span><span class="l4-card" style="padding:4px 10px">🔥 ${s.streak} ${tl('l.quests.day_streak')}</span></div>
            <div class="l4-mut">${tl('l.quests.quests_change_daily_and_progress_as')}</div>
            <div class="qs-list"></div><h3 style="margin-top:8px">🏆 ${tl('l.quests.weekly_challenge')}</h3><div class="qs-week"></div><h3 style="margin-top:8px">🛍️ ${tl('l.quests.badge_shop')}</h3><div class="qs-shop l4-row"></div></div>`;
        const list = body.querySelector('.qs-list');
        quests.forEach(q => {
            const p = this.progress(q, day), done = p >= q.n, cl = !!s.claimed[day + ':' + q.id];
            const d = document.createElement('div'); d.className = 'l4-card l4-row'; d.style.margin = '4px 0';
            d.innerHTML = `<span style="font-size:22px">${q.icon}</span><div class="l4-grow"><div>${this.nm(q)}</div><div style="height:6px;border-radius:4px;background:rgba(255,255,255,.12);margin-top:5px"><div style="height:100%;width:${p / q.n * 100}%;border-radius:4px;background:var(--accent-color,#00D4FF)"></div></div></div><span class="l4-mut">${p}/${q.n}</span>
                <button class="${done && !cl ? 'pri' : ''}" ${done && !cl ? '' : 'disabled'}>${cl ? '✓' : '🪙 +' + q.coin}</button>`;
            d.querySelector('button').onclick = () => this.claim(q, day);
            list.appendChild(d);
        });
        const wk = this.week(), wp = this.weekProgress(wk), wdone = wp >= wk.ch.n, wcl = !!s.claimed['W' + wk.id + ':' + wk.ch.id];
        const wd = document.createElement('div'); wd.className = 'l4-card l4-row'; wd.style.margin = '4px 0';
        wd.innerHTML = `<span style="font-size:22px">${wk.ch.icon}</span><div class="l4-grow"><div>${this.nm(wk.ch)}</div><div style="height:6px;border-radius:4px;background:rgba(255,255,255,.12);margin-top:5px"><div style="height:100%;width:${wp / wk.ch.n * 100}%;border-radius:4px;background:#00d2ff"></div></div></div><span class="l4-mut">${wp}/${wk.ch.n}</span>
            <button class="${wdone && !wcl ? 'pri' : ''}" ${wdone && !wcl ? '' : 'disabled'}>${wcl ? '✓' : '🪙 +' + wk.ch.coin}</button>`;
        wd.querySelector('button').onclick = () => this.claimWeek();
        body.querySelector('.qs-week').appendChild(wd);
        const shop = body.querySelector('.qs-shop');
        this.SHOP.forEach(b => {
            const own = s.badges.includes(b.id);
            const c = document.createElement('div'); c.className = 'l4-card'; c.style.cssText = 'text-align:center;min-width:110px';
            c.innerHTML = `<div style="font-size:28px">${b.icon}</div><div class="l4-mut">${this.nm(b)}</div><button style="margin-top:6px">${own ? (s.equipped === b.id ? '✓ ' + tl('l.quests.equipped') : tl('l.quests.equip')) : '🪙 ' + b.price}</button>`;
            c.querySelector('button').onclick = () => this.buy(b);
            shop.appendChild(c);
        });
    },
    teardown: function () {
        if (this._on) { const h = Lite4._h.count || []; const i = h.indexOf(this._on); if (i >= 0) h.splice(i, 1); window.removeEventListener('berkecoin:change', this._on); }
        this.host = null;
    }
};
if (typeof Achievements !== 'undefined') {
    Object.assign(Achievements.DEFS, {
        quests_day: { icon: '📅', tr: 'Günün Şampiyonu', en: 'Daily Champion', desc_tr: 'Bir günün tüm görevlerini tamamla', desc_en: 'Complete all quests in a day' },
        quests_week: { icon: '🏆', tr: 'Haftanın Şampiyonu', en: 'Weekly Champion', desc_tr: 'Bir haftalık meydan okumayı tamamla', desc_en: 'Complete a weekly challenge' },
        quests_streak3: { icon: '🔥', tr: '3 Günlük Seri', en: '3-Day Streak', desc_tr: '3 gün üst üste görev ödülü al', desc_en: 'Claim quest rewards 3 days in a row' }
    });
}
LiteApps.register('quests', { setup: (win, body) => Quests.render(body), teardown: () => Quests.teardown() });
