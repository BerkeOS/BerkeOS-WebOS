
const Workspaces = {
    DB_WS: 'workspaces',
    DB_GRP: 'window_groups',
    ws: [],
    groups: [],
    activeWsId: null,
    loaded: false,

    _user: function() { return (typeof SystemUsers !== 'undefined' && SystemUsers.getActiveUsername) ? SystemUsers.getActiveUsername() : ''; },
    isFresh: function() { return this.loaded && this._loadedFor === this._user(); },
    ensure: async function() { if (!this.isFresh()) await this.load(); return this; },
    load: async function() {
        this.ws = await LiteDB.get(this.DB_WS, []);
        this.groups = await LiteDB.get(this.DB_GRP, []);
        this.activeWsId = LiteStore.get('lite2_active_ws', null);
        if (!Array.isArray(this.ws)) this.ws = [];
        if (!Array.isArray(this.groups)) this.groups = [];
        this.loaded = true;
        this._loadedFor = this._user();
        return this;
    },
    _persist: async function() {
        await LiteDB.set(this.DB_WS, this.ws);
        await LiteDB.set(this.DB_GRP, this.groups);
        LiteStore.set('lite2_active_ws', this.activeWsId);
    },

    appInfo: function(appId) {
        const a = (typeof BerkeDW !== 'undefined') ? BerkeDW.apps.find(x => x.id === appId) : null;
        return { icon: a ? a.icon : '📱', iconHtml: (typeof AppIcons !== 'undefined' && AppIcons.has(appId)) ? AppIcons.html(appId, a && a.icon, 14) : '', name: a ? a.name : appId };
    },

    _slimTabs: function(tabStates) {
        ['notepad', 'codeeditor'].forEach(appId => {
            const ts = tabStates && tabStates[appId];
            if (!ts) return;
            ts.tabs.forEach(tab => {
                if (tab.filename && tab.folderPath) { tab.content = ''; tab.__ref = true; }
            });
        });
        return tabStates;
    },
    _wallpaper: function() {
        const g = (n) => { try { return localStorage.getItem(wpKey(n)); } catch (e) { return null; } };
        const url = g('wallpaper_url');
        return {
            url: url && url.length < 3 * 1024 * 1024 ? url : null,
            urlTooLarge: !!(url && url.length >= 3 * 1024 * 1024),
            solid: g('wallpaper_solid'),
            fit: g('wallpaper_fit')
        };
    },
    captureWorkspace: function() {
        const st = SessionRestore.captureState();
        if (!st) return null;
        st.tabStates = this._slimTabs(st.tabStates);
        delete st.savedAt;
        return {
            state: st,
            wallpaper: this._wallpaper(),
            theme: (BerkeOS.store && BerkeOS.store.theme) || localStorage.getItem('berkeos_theme') || 'BerkeDark'
        };
    },
    captureGroup: function(appIds) {
        const st = SessionRestore.captureState();
        if (!st) return null;
        const set = appIds ? new Set(appIds) : null;
        const wins = st.windows.filter(w => !set || set.has(w.appId));
        return { windows: wins };
    },

    saveWorkspace: async function(name, icon) {
        await this.ensure();
        const cap = this.captureWorkspace();
        if (!cap || !cap.state.windows.length) {
            LiteUI.notify('🧩 Workspace', tl('l.workspaces.no_open_windows_to_save'), '🧩');
            return null;
        }
        const ws = { id: LiteUI.uid('ws'), name: name || tl('l.workspaces.workspace'), icon: icon || '🧩', createdAt: Date.now(), updatedAt: Date.now(), ...cap };
        this.ws.push(ws);
        this.activeWsId = ws.id;
        await this._persist();
        LiteUI.notify('🧩 Workspace', tl('l.workspaces.name_saved_n_apps', { name: ws.name, n: ws.state.windows.length }), '🧩', true);
        this._refreshUI();
        return ws;
    },
    updateWorkspace: async function(id) {
        await this.ensure();
        const ws = this.ws.find(w => w.id === id);
        if (!ws) return false;
        const cap = this.captureWorkspace();
        if (!cap) return false;
        Object.assign(ws, cap, { updatedAt: Date.now() });
        await this._persist();
        LiteUI.notify('🧩 Workspace', tl('l.workspaces.name_updated', { name: ws.name }), '🧩', true);
        this._refreshUI();
        return true;
    },
    loadWorkspace: async function(idOrName) {
        await this.ensure();
        const ws = this.find(idOrName);
        if (!ws) return false;

        try {
            const wp = ws.wallpaper || {};
            if (wp.url && typeof applyWallpaperImage === 'function') applyWallpaperImage(wp.url, true);
            else if (wp.solid && typeof applySolidBackground === 'function') applySolidBackground(wp.solid, true);
            if (wp.fit && typeof applyWallpaperFit === 'function') applyWallpaperFit(wp.fit, true);
        } catch (e) { console.warn('Workspace duvar kağıdı uygulanamadı', e); }
        if (ws.theme && typeof applyTheme === 'function' && typeof Themes !== 'undefined' && Themes[ws.theme]) applyTheme(ws.theme);

        const stateCopy = JSON.parse(JSON.stringify(ws.state));
        const n = await SessionRestore.applyState(stateCopy, { closeOthers: true, silent: true });
        this.activeWsId = ws.id;
        await this._persist();
        LiteUI.notify('🧩 ' + ws.name, tl('l.workspaces.workspace_restored_with_n_apps', { n }), ws.icon || '🧩', true);
        this._refreshUI();
        return true;
    },
    find: function(idOrName) {
        const q = String(idOrName || '').toLowerCase();
        return this.ws.find(w => w.id === idOrName) || this.ws.find(w => w.name.toLowerCase() === q) || null;
    },
    rename: async function(id, name, list) {
        const arr = list === 'groups' ? this.groups : this.ws;
        const x = arr.find(w => w.id === id);
        if (!x || !name) return;
        x.name = name;
        await this._persist();
        this._refreshUI();
    },
    remove: async function(id, list) {
        if (list === 'groups') this.groups = this.groups.filter(g => g.id !== id);
        else { this.ws = this.ws.filter(w => w.id !== id); if (this.activeWsId === id) this.activeWsId = null; }
        await this._persist();
        this._refreshUI();
    },

    saveGroup: async function(name, appIds) {
        await this.ensure();
        const cap = this.captureGroup(appIds);
        if (!cap || !cap.windows.length) {
            LiteUI.notify('🪟 ' + tl('l.workspaces.window_group'), tl('l.workspaces.select_windows_for_the_group'), '🪟');
            return null;
        }
        const g = { id: LiteUI.uid('grp'), name: name || tl('l.task_manager.group'), icon: '🪟', createdAt: Date.now(), windows: cap.windows };
        this.groups.push(g);
        await this._persist();
        LiteUI.notify('🪟 ' + g.name, tl('l.workspaces.group_of_n_windows_saved', { n: g.windows.length }), '🪟', true);
        this._refreshUI();
        return g;
    },
    launchGroup: async function(idOrName) {
        await this.ensure();
        const q = String(idOrName || '').toLowerCase();
        const g = this.groups.find(x => x.id === idOrName) || this.groups.find(x => x.name.toLowerCase() === q);
        if (!g) return false;
        const wins = g.windows.map(w => ({ ...w, desktopId: (typeof VirtualDesktops !== 'undefined') ? VirtualDesktops.activeId : w.desktopId, minimized: false }));
        const n = await SessionRestore.applyState({ windows: wins, activeDesktopId: (typeof VirtualDesktops !== 'undefined') ? VirtualDesktops.activeId : 1 }, { silent: true });
        LiteUI.notify('🪟 ' + g.name, tl('l.workspaces.n_windows_arranged', { n }), '🪟', true);
        return true;
    },

    _tab: 'ws',
    _draftGroup: null,
    _refreshUI: function() { const b = LiteApps.body('workspaces'); if (b) this.render(b); },

    _appChips: function(windows) {
        return windows.map(w => { const i = this.appInfo(w.appId); return `<span class="lite-chip" title="${LiteUI.esc(i.name)}">${i.iconHtml || i.icon} ${LiteUI.esc(i.name)}</span>`; }).join('');
    },

    render: function(body) {
        if (!this.isFresh()) { this.ensure().then(() => this.render(body)); return; }
        const E = LiteUI.esc;
        let html = `<div class="lite-app">
            <div class="lite-tabs">
                <div class="lite-tab ${this._tab === 'ws' ? 'active' : ''}" onclick="Workspaces._tab='ws';Workspaces._refreshUI()">🧩 ${tl('l.workspaces.workspaces')}</div>
                <div class="lite-tab ${this._tab === 'grp' ? 'active' : ''}" onclick="Workspaces._tab='grp';Workspaces._refreshUI()">🪟 ${tl('l.workspaces.window_groups')}</div>
            </div><div class="lite-scroll">`;

        if (this._tab === 'ws') {
            html += `<div class="lite-toolbar">
                <button class="lite-btn primary" onclick="Workspaces.uiSaveWorkspace()">＋ ${tl('l.workspaces.save_current_layout')}</button>
                <span class="s" style="color:var(--lt-dim);font-size:11.5px;">${tl('l.workspaces.apps_positions_open_files_wallpaper')}</span>
            </div>`;
            if (!this.ws.length) html += `<div class="lite-empty">🧩<br>${tl('l.workspaces.no_workspaces_yet_arrange_your_windo')}</div>`;
            this.ws.forEach(w => {
                const active = w.id === this.activeWsId;
                html += `<div class="lite-row" style="${active ? 'border-color:rgba(0,212,255,.45)' : ''}">
                    <div style="font-size:24px">${E(w.icon || '🧩')}</div>
                    <div class="grow"><div class="t">${E(w.name)} ${active ? `<span class="lite-chip" style="color:#00D4FF">${tl('l.workspaces.active')}</span>` : ''}</div>
                    <div class="s">${this._appChips(w.state.windows)}</div>
                    <div class="s">${E((w.theme || '').replace('Berke', ''))} · ${LiteUI.fmtTime(w.updatedAt)}</div></div>
                    <button class="lite-btn primary small" onclick="Workspaces.loadWorkspace('${w.id}')">▶ ${tl('l.berke_dw.open')}</button>
                    <button class="lite-btn small" title="${tl('l.workspaces.update_with_current_layout')}" onclick="Workspaces.updateWorkspace('${w.id}')">⟳</button>
                    <button class="lite-btn small" onclick="Workspaces.uiRename('${w.id}','ws')">✏️</button>
                    <button class="lite-btn small danger" onclick="Workspaces.remove('${w.id}','ws')">🗑</button>
                </div>`;
            });
        } else {
            const open = Array.from(document.querySelectorAll('#window-container .window')).map(w => w.dataset.app).filter(a => a !== 'workspaces');
            html += `<div class="lite-toolbar">
                <button class="lite-btn primary" onclick="Workspaces._draftGroup = Workspaces._draftGroup ? null : []; Workspaces._refreshUI()">＋ ${tl('l.workspaces.create_group_from_open_windows')}</button></div>`;
            if (this._draftGroup) {
                html += `<div class="lite-row" style="flex-direction:column;align-items:stretch"><div class="t">${tl('l.workspaces.windows_in_the_group')}</div><div>`;
                if (!open.length) html += `<div class="s">${tl('l.mission.no_open_windows')}</div>`;
                open.forEach(a => {
                    const i = this.appInfo(a);
                    html += `<label style="display:inline-flex;gap:6px;align-items:center;margin:4px 12px 4px 0;cursor:pointer"><input type="checkbox" ${this._draftGroup.includes(a) ? 'checked' : ''} onchange="Workspaces.toggleDraft('${a}')"> ${i.icon} ${E(i.name)}</label>`;
                });
                html += `</div><div><button class="lite-btn primary" onclick="Workspaces.uiSaveGroup()">💾 ${tl('l.workspaces.save_group')}</button></div></div>`;
            }
            if (!this.groups.length && !this._draftGroup) html += `<div class="lite-empty">🪟<br>${tl('l.workspaces.no_groups_e_g_open_code_editor_termi')}</div>`;
            this.groups.forEach(g => {
                html += `<div class="lite-row">
                    <div style="font-size:24px">🪟</div>
                    <div class="grow"><div class="t">${E(g.name)}</div><div class="s">${this._appChips(g.windows)}</div></div>
                    <button class="lite-btn primary small" onclick="Workspaces.launchGroup('${g.id}')">▶ ${tl('l.berke_dw.open')}</button>
                    <button class="lite-btn small" onclick="Workspaces.uiRename('${g.id}','groups')">✏️</button>
                    <button class="lite-btn small danger" onclick="Workspaces.remove('${g.id}','groups')">🗑</button>
                </div>`;
            });
        }
        html += '</div></div>';
        body.innerHTML = html;
    },
    toggleDraft: function(a) {
        if (!this._draftGroup) this._draftGroup = [];
        const i = this._draftGroup.indexOf(a);
        if (i >= 0) this._draftGroup.splice(i, 1); else this._draftGroup.push(a);
    },
    uiSaveWorkspace: async function() {
        const name = await LiteUI.ask({ title: tl('l.workspaces.workspace_name'), input: '', placeholder: tl('l.workspaces.e_g_school_coding'), okLabel: tl('l.kanban.save') });
        if (name) this.saveWorkspace(name);
    },
    uiSaveGroup: async function() {
        const sel = this._draftGroup || [];
        if (!sel.length) { LiteUI.notify('🪟', tl('l.workspaces.select_at_least_one_window'), '🪟', true); return; }
        const name = await LiteUI.ask({ title: tl('l.workspaces.group_name'), input: '', placeholder: tl('l.workspaces.e_g_coding_group'), okLabel: tl('l.kanban.save') });
        if (!name) return;
        await this.saveGroup(name, sel);
        this._draftGroup = null;
        this._refreshUI();
    },
    uiRename: async function(id, list) {
        const arr = list === 'groups' ? this.groups : this.ws;
        const x = arr.find(a => a.id === id);
        if (!x) return;
        const name = await LiteUI.ask({ title: tl('l.workspaces.rename'), input: x.name });
        if (name) this.rename(id, name, list);
    }
};
window.Workspaces = Workspaces;

LiteApps.register('workspaces', { setup: (win, body) => Workspaces.render(body) });
