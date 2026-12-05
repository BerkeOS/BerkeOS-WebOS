const UpdatesApp = {
    host: null,
    ver: (txt) => { const m = /CACHE_VERSION\s*=\s*'v(\d+)'/.exec(txt || ''); return m ? +m[1] : null; },
    render: function (body) {
        this.host = body;
        body.innerHTML = `<div class="l4"><h3>⬆️ ${tl('l.updates.update_center')}</h3>
          <div class="l4-card up-info">…</div>
          <div class="l4-row"><button class="pri up-chk">🔄 ${tl('l.updates.check')}</button><button class="up-apply" disabled>⬇️ ${tl('l.updates.update')}</button><button class="dng up-repair">🧹 ${tl('l.updates.clean_reload_reset_cache')}</button></div>
          <h3>🕘 ${tl('l.updates.restore_points_data')}</h3><div class="up-bk"></div></div>`;
        body.querySelector('.up-chk').onclick = () => this.check();
        body.querySelector('.up-apply').onclick = () => this.apply();
        body.querySelector('.up-repair').onclick = () => this.repair();
        this.check(); this.backups();
    },
    info: function (h) { const e = this.host && this.host.querySelector('.up-info'); if (e) e.innerHTML = h; },
    check: async function () {
        this.info('⏳');
        try {
            const keys = ('caches' in window) ? (await caches.keys()).filter(k => k.startsWith('berkeos-shell-v')) : [];
            const local = keys.map(k => +k.replace('berkeos-shell-v', '')).sort((a, b) => b - a)[0] || null;
            const txt = await (await fetch('service-worker.js', { cache: 'no-store' })).text();
            const remote = this.ver(txt); this.remote = remote;
            const has = remote && local && remote > local;
            this.info(`${tl('l.updates.running_version')}: <b>${local ? 'v' + local : '—'}</b><br>${tl('l.updates.server_version')}: <b>${remote ? 'v' + remote : '—'}</b><br>${has ? '🟢 ' + tl('l.updates.update_available') : '✅ ' + tl('l.updates.up_to_date')}`);
            this.host.querySelector('.up-apply').disabled = !has;
        } catch (e) { this.info('❌ ' + (e.message || e)); }
    },
    apply: async function () {
        try {
            if (typeof BackupManager !== 'undefined') await BackupManager.create(tl('l.updates.before_update') + ' v' + (this.remote || ''), 'pre-action');
            const reg = await navigator.serviceWorker.getRegistration(); if (reg) await reg.update();
            this.info('⏳ ' + tl('l.updates.downloading_page_will_reload'));
            setTimeout(() => location.reload(), 2500);
        } catch (e) { this.info('❌ ' + (e.message || e)); }
    },
    repair: async function () {
        if (!confirm(tl('l.updates.clear_cache_and_reload_your_data_is'))) return;
        try { const rs = await navigator.serviceWorker.getRegistrations(); for (const r of rs) await r.unregister(); for (const k of await caches.keys()) if (k.startsWith('berkeos-')) await caches.delete(k); } catch (e) {}
        location.reload();
    },
    backups: async function () {
        const box = this.host && this.host.querySelector('.up-bk'); if (!box) return;
        let list = []; try { list = (await BackupManager.listIndex()).slice().reverse(); } catch (e) {}
        box.innerHTML = list.length ? '' : '<div class="l4-mut">—</div>';
        list.slice(0, 15).forEach(b => {
            const r = document.createElement('div'); r.className = 'l4-card l4-row'; r.style.margin = '3px 0';
            r.innerHTML = `<span class="l4-grow">${LiteUI.esc(b.label)} <span class="l4-mut">${LiteUI.esc(new Date(b.date).toLocaleString())}</span></span><button>↩️ ${tl('l.updates.restore')}</button>`;
            r.querySelector('button').onclick = async () => { if (confirm(tl('l.updates.restore_this_point'))) { await BackupManager.restore(b.id); location.reload(); } };
            box.appendChild(r);
        });
    },
    teardown: function () { this.host = null; }
};
LiteApps.register('updates', { setup: (win, body) => UpdatesApp.render(body), teardown: () => UpdatesApp.teardown() });
