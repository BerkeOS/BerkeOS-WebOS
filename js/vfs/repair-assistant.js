
const RepairAssistant = {
    problems: null, scanning: false, lastRepair: null,

    _appExists: function(id) {
        if (typeof BerkeDW !== 'undefined' && BerkeDW.apps.some(a => a.id === id)) return true;
        if (typeof FileAssociations !== 'undefined' && FileAssociations.DEFAULT_APPS && FileAssociations.DEFAULT_APPS[id]) return true;
        if (typeof InstalledGames !== 'undefined' && InstalledGames.get && InstalledGames.get(id)) return true;
        return false;
    },
    P: function(id, cat, title, detail, fix, fixDesc) { return { id, cat, title, detail, fix, fixDesc }; },

    scanVfs: function() {
        const out = [], bad = [];
        const root = VirtualFS.root;
        if (!root || root.type !== 'folder' || typeof root.children !== 'object') {
            out.push(this.P('vfs-root', 'vfs', tl('l.repair_assistant.root_directory_is_corrupt'), '', () => { VirtualFS.root = { type: 'folder', children: root && root.children && typeof root.children === 'object' ? root.children : {} }; }, tl('l.repair_assistant.root_node_is_rebuilt')));
            return out;
        }
        const walk = (node, path) => {
            Object.keys(node.children).forEach(name => {
                const n = node.children[name];
                const here = path.concat(name);
                let problem = null;
                if (!n || typeof n !== 'object') problem = 'not-object';
                else if (n.type !== 'file' && n.type !== 'folder') problem = 'no-type';
                else if (n.type === 'folder' && (!n.children || typeof n.children !== 'object')) problem = 'no-children';
                else if (name.includes('/') || name.trim() === '') problem = 'bad-name';
                else if (n.tags !== undefined && (!Array.isArray(n.tags) || n.tags.some(x => typeof x !== 'string'))) problem = 'bad-tags';
                if (problem) { bad.push({ node, name, path: here, parent: node, problem }); return; }
                if (n.type === 'folder') walk(n, here);
            });
        };
        walk(root, []);
        bad.forEach(b => {
            const label = b.path.join('/');
            out.push(this.P('vfs:' + label, 'vfs', tl('l.repair_assistant.corrupt_entry') + label,
                { 'not-object': tl('l.repair_assistant.invalid_node'), 'no-type': tl('l.repair_assistant.missing_type'), 'no-children': tl('l.repair_assistant.folder_has_no_children_table'), 'bad-name': tl('l.repair_assistant.invalid_name'), 'bad-tags': tl('l.repair_assistant.corrupt_tags') }[b.problem],
                () => {
                    const n = b.parent.children[b.name];
                    if (b.problem === 'no-children') n.children = {};
                    else if (b.problem === 'bad-tags') { n.tags = (Array.isArray(n.tags) ? n.tags.filter(x => typeof x === 'string') : []); }
                    else if (b.problem === 'no-type') { if (n && typeof n === 'object' && typeof n.content === 'string') n.type = 'file'; else delete b.parent.children[b.name]; }
                    else delete b.parent.children[b.name];
                },
                b.problem === 'no-children' ? tl('l.repair_assistant.an_empty_children_table_is_added')
                    : b.problem === 'bad-tags' ? tl('l.repair_assistant.invalid_tags_are_removed')
                    : tl('l.repair_assistant.entry_is_recovered_as_a_file_or_remo')));
        });
        const w = root.children['Windows'], sys32 = w && w.children && w.children['system32'];
        const pf = root.children['Program Files'], bo = pf && pf.children && pf.children['BerkeOS'];
        if (!sys32 || !sys32.children || !sys32.children['config'] || !bo || !bo.children || !bo.children['config.json']) {
            out.push(this.P('vfs-critical', 'vfs', tl('l.repair_assistant.critical_system_paths_missing'), 'Windows/system32/config · Program Files/BerkeOS/config.json',
                () => { if (typeof SystemRepair !== 'undefined') SystemRepair.restoreCriticalPaths(); }, tl('l.repair_assistant.missing_system_folders_files_are_rec')));
        }
        if (!this._validPath(VirtualFS.currentPath)) {
            out.push(this.P('vfs-cwd', 'vfs', tl('l.repair_assistant.working_directory_invalid'), (VirtualFS.currentPath || []).join('/'),
                () => { VirtualFS.currentPath = ['Kullanıcılar', VirtualFS.homeName(), 'Masaüstü']; if (!this._validPath(VirtualFS.currentPath)) VirtualFS.currentPath = []; }, tl('l.repair_assistant.resets_to_the_desktop_folder')));
        }
        return out;
    },
    _validPath: function(p) {
        try { let n = VirtualFS.root; for (const s of (p || [])) { n = n && n.children && n.children[s]; if (!n || n.type !== 'folder') return false; } return !!n; } catch (e) { return false; }
    },

    scanApps: function() {
        const out = [], A = this;
        if (typeof StartupApps !== 'undefined') {
            const bad = StartupApps.list().filter(id => !A._appExists(id));
            if (bad.length) out.push(A.P('apps-startup', 'apps', tl('l.repair_assistant.startup_apps_that_do_not_exist'), bad.join(', '), () => bad.forEach(id => StartupApps.set(id, false)), tl('l.repair_assistant.these_entries_are_removed_from_the_s')));
        }
        if (typeof VirtualDesktops !== 'undefined') {
            const map = VirtualDesktops.windowDesktopMap || {};
            const bad = Object.keys(map).filter(id => !A._appExists(id) || !VirtualDesktops.desktops.some(d => d.id === map[id]));
            if (bad.length) out.push(A.P('apps-vdesk', 'apps', tl('l.repair_assistant.invalid_virtual_desktop_mappings'), bad.join(', '), () => bad.forEach(id => delete VirtualDesktops.windowDesktopMap[id]), tl('l.repair_assistant.mappings_are_cleared')));
        }
        if (typeof Workspaces !== 'undefined' && Workspaces.isFresh()) {
            let n = 0;
            Workspaces.ws.forEach(w => w.state.windows.forEach(x => { if (!A._appExists(x.appId)) n++; }));
            Workspaces.groups.forEach(g => g.windows.forEach(x => { if (!A._appExists(x.appId)) n++; }));
            if (n) out.push(A.P('apps-ws', 'apps', tl('l.repair_assistant.workspaces_groups_reference_removed'), n + ' ' + tl('l.password_manager.entries'), async () => {
                Workspaces.ws.forEach(w => { w.state.windows = w.state.windows.filter(x => A._appExists(x.appId)); });
                Workspaces.groups.forEach(g => { g.windows = g.windows.filter(x => A._appExists(x.appId)); });
                Workspaces.groups = Workspaces.groups.filter(g => g.windows.length);
                await Workspaces._persist();
            }, tl('l.repair_assistant.missing_apps_are_pruned_from_the_rec')));
        }
        if (typeof Automation !== 'undefined') {
            Automation.load();
            const bad = Automation.rules.filter(r => (r.when.type === 'app_opened' && r.when.params && r.when.params.app && !A._appExists(r.when.params.app)) || r.do.some(a => (a.type === 'open_app' || a.type === 'close_app') && a.params && a.params.app && !A._appExists(a.params.app)));
            if (bad.length) out.push(A.P('apps-auto', 'apps', tl('l.repair_assistant.automation_rules_point_to_missing_ap'), bad.map(r => r.name).join(', '), () => { bad.forEach(r => { r.enabled = false; }); Automation.save(); }, tl('l.repair_assistant.these_rules_are_disabled_not_deleted')));
        }
        return out;
    },

    scanAssociations: async function() {
        const out = [];
        if (typeof FileAssociations === 'undefined') return out;
        try { await FileAssociations.load(); } catch (e) {}
        const ov = FileAssociations.overrides || {};
        const bad = Object.keys(ov).filter(ext => !this._appExists(ov[ext]));
        if (bad.length) out.push(this.P('assoc', 'assoc', tl('l.repair_assistant.broken_file_associations'), bad.map(e => '.' + e + ' → ' + ov[e]).join(', '), async () => { bad.forEach(e => FileAssociations.unregisterAssociation(e)); await FileAssociations.save(); }, tl('l.repair_assistant.extensions_fall_back_to_the_default')));
        return out;
    },

    scanCache: async function() {
        const out = [];
        try {
            if (typeof caches !== 'undefined') {
                const names = (await caches.keys()).filter(n => n.startsWith('berkeos-shell-'));
                const ver = (n) => parseInt((n.match(/-v(\d+)$/) || [0, 0])[1], 10);
                const newest = names.reduce((m, n) => Math.max(m, ver(n)), 0);
                const stale = names.filter(n => ver(n) < newest);
                if (stale.length) out.push(this.P('cache-stale', 'cache', tl('l.repair_assistant.stale_cache_versions'), stale.join(', '), async () => { for (const n of stale) await caches.delete(n); }, tl('l.repair_assistant.old_caches_are_deleted_current_cache')));
            }
        } catch (e) {}
        try {
            if (navigator.storage && navigator.storage.estimate) {
                const e = await navigator.storage.estimate();
                if (e.quota && e.usage / e.quota > 0.85) out.push(this.P('cache-quota', 'cache', tl('l.repair_assistant.storage_almost_full'), `${LiteUI.fmtSize(e.usage)} / ${LiteUI.fmtSize(e.quota)}`, async () => {
                    if (typeof caches !== 'undefined') for (const n of await caches.keys()) { if (n.startsWith('berkeos-shell-')) await caches.delete(n); }
                }, tl('l.repair_assistant.the_app_shell_cache_is_cleared_your')));
            }
        } catch (e) {}
        try {
            const s = await BerkeDB.get('session_state');
            if (s && (!Array.isArray(s.windows) || s.windows.some(w => !w || typeof w.appId !== 'string'))) out.push(this.P('cache-session', 'cache', tl('l.repair_assistant.corrupt_session_record'), '', async () => { await BerkeDB.delete('session_state'); }, tl('l.repair_assistant.session_record_is_deleted_a_new_one')));
        } catch (e) {}
        return out;
    },

    scanServiceWorker: async function() {
        const out = [];
        if (!('serviceWorker' in navigator)) return out;
        try {
            const secure = window.isSecureContext;
            const regs = await navigator.serviceWorker.getRegistrations();
            if (secure && location.protocol !== 'file:' && regs.length === 0) {
                out.push(this.P('sw-missing', 'sw', tl('l.repair_assistant.service_worker_not_registered_offlin'), '', async () => { await navigator.serviceWorker.register('service-worker.js', { scope: './' }); }, tl('l.repair_assistant.the_service_worker_is_registered_aga')));
            }
            regs.forEach((r, i) => {
                if (r.waiting) out.push(this.P('sw-waiting' + i, 'sw', tl('l.repair_assistant.a_service_worker_update_is_waiting'), r.scope, async () => { r.waiting.postMessage({ type: 'SKIP_WAITING' }); await r.update().catch(() => {}); }, tl('l.repair_assistant.the_new_version_is_activated_applies')));
            });
        } catch (e) {}
        return out;
    },

    scanPlugins: function() {
        const out = [];
        try {
            const raw = localStorage.getItem('berkeos_plugin_widgets');
            if (raw) {
                let list; let corrupt = false;
                try { list = JSON.parse(raw); } catch (e) { corrupt = true; }
                if (corrupt || !Array.isArray(list)) out.push(this.P('plug-json', 'plugins', tl('l.repair_assistant.plugin_list_is_corrupt'), '', () => { localStorage.setItem('berkeos_plugin_widgets', '[]'); }, tl('l.repair_assistant.the_list_is_reset')));
                else {
                    const bad = list.filter(w => !w || typeof w.id !== 'string' || typeof w.html !== 'string');
                    if (bad.length) out.push(this.P('plug-entries', 'plugins', tl('l.repair_assistant.malformed_plugin_entries'), bad.length + ' ' + tl('l.repair_assistant.entries'), () => { localStorage.setItem('berkeos_plugin_widgets', JSON.stringify(list.filter(w => w && typeof w.id === 'string' && typeof w.html === 'string'))); }, tl('l.repair_assistant.only_the_malformed_entries_are_dropp')));
                }
            }
        } catch (e) {}
        return out;
    },

    scanConfig: function() {
        const out = [], bad = [];
        try {
            for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                if (!k || !/(^|_)(berkeos_|lite2_)/.test(k)) continue;
                const v = localStorage.getItem(k);
                if (typeof v === 'string' && /^\s*[\[{]/.test(v)) { try { JSON.parse(v); } catch (e) { bad.push(k); } }
            }
        } catch (e) {}
        if (bad.length) out.push(this.P('cfg-json', 'config', tl('l.repair_assistant.corrupt_configuration_entries'), bad.join(', '), () => bad.forEach(k => localStorage.removeItem(k)), tl('l.repair_assistant.unreadable_settings_are_removed_defa')));
        try {
            const s = LiteSys.state;
            if (s.brightness < 25 || s.brightness > 100 || s.volume < 0 || s.volume > 100) out.push(this.P('cfg-sys', 'config', tl('l.repair_assistant.display_volume_settings_out_of_range'), '', () => { LiteSys.set('brightness', 100); LiteSys.set('volume', 80); }, tl('l.repair_assistant.reset_to_defaults')));
        } catch (e) {}
        return out;
    },

    scan: async function() {
        if (this.scanning) return;
        this.scanning = true; this.lastRepair = null; this._ui();
        await new Promise(r => setTimeout(r, 350));
        let all = [];
        const safe = async (fn) => { try { const r = await fn(); if (Array.isArray(r)) all = all.concat(r); } catch (e) { console.warn('Onarım taraması hatası', e); } };
        try { if (typeof Workspaces !== 'undefined') await Workspaces.ensure(); } catch (e) {}
        await safe(() => this.scanVfs()); await safe(() => this.scanApps()); await safe(() => this.scanAssociations());
        await safe(() => this.scanCache()); await safe(() => this.scanServiceWorker()); await safe(() => this.scanPlugins()); await safe(() => this.scanConfig());
        this.problems = all; this.scanning = false; this._ui();
        return all;
    },
    repairOne: async function(id, silent) {
        const p = (this.problems || []).find(x => x.id === id);
        if (!p) return false;
        try { await p.fix(); if (typeof VirtualFS !== 'undefined' && p.cat === 'vfs') await VirtualFS.save(); return true; }
        catch (e) { console.error('Onarım hatası', e); if (!silent) LiteUI.notify('', tl('l.repair_assistant.repair_failed') + p.title, '', true); return false; }
    },
    repairAll: async function() {
        const list = (this.problems || []).slice();
        let fixed = 0;
        for (const p of list) { if (await this.repairOne(p.id, true)) fixed++; }
        await this.scan();
        this.lastRepair = { fixed, total: list.length, left: (this.problems || []).length };
        this._ui();
        LiteUI.notify('🛠️ ' + tl('l.repair_assistant.repair_complete'), tl('l.repair_assistant.fixed_n_problems_fixed', { fixed, n: list.length }), '🛠️', true);
        return this.lastRepair;
    },

    catName: function(c) { return { vfs: tl('l.repair_assistant.file_system'), apps: tl('l.repair_assistant.app_registrations'), assoc: tl('l.repair_assistant.file_associations'), cache: tl('l.repair_assistant.cache_storage'), sw: 'Service Worker', plugins: tl('l.repair_assistant.plugins'), config: tl('l.repair_assistant.configuration') }[c] || c; },

    _ui: function() { const b = LiteApps.body('repairassistant'); if (b) this.render(b); },
    render: function(body) {
        const E = LiteUI.esc, pr = this.problems;
        let html = `<div class="lite-app"><div class="lite-scroll">`;
        if (this.scanning) html += `<div class="lite-empty">🔍 ${tl('l.repair_assistant.scanning_berkeos')}</div>`;
        else if (pr === null) html += `<div class="lite-empty">🛠️<br>${tl('l.repair_assistant.scan_the_system_corrupt_records_inva')}<br><br><button class="lite-btn primary" onclick="RepairAssistant.scan()">🔍 ${tl('l.repair_assistant.start_scan')}</button></div>`;
        else {
            if (!pr.length) html += `<div class="lite-empty" style="color:#6be3a4">✅<br>${tl('l.repair_assistant.no_problems_found_berkeos_is_healthy')}${this.lastRepair ? `<br><span style="color:var(--lt-dim);font-size:12px">${tl('l.repair_assistant.last_repair_fixed_problems_fixed', { fixed: this.lastRepair.fixed })}</span>` : ''}<br><br><button class="lite-btn" onclick="RepairAssistant.scan()">🔍 ${tl('l.repair_assistant.scan_again')}</button></div>`;
            else {
                html += `<div class="lite-toolbar"><b style="font-size:15px">${tl('l.repair_assistant.found_n_problem_v', { n: pr.length, v: pr.length > 1 ? 's' : '', v2: pr.length > 1 ? 'e' : '' })}</b>
                    <button class="lite-btn primary" onclick="RepairAssistant.repairAll()">🛠️ ${tl('l.repair_assistant.repair_all')}</button>
                    <button class="lite-btn" onclick="RepairAssistant.scan()">🔍 ${tl('l.repair_assistant.scan_again')}</button></div>`;
                pr.forEach(p => {
                    html += `<div class="lite-row"><div style="font-size:20px">⚠️</div><div class="grow"><div class="t">${E(p.title)}</div>
                        <div class="s"><span class="lite-chip">${E(this.catName(p.cat))}</span>${E(p.detail || '')}</div><div class="s">🔧 ${E(p.fixDesc || '')}</div></div>
                        <button class="lite-btn small primary" onclick="RepairAssistant.repairOne('${E(p.id).replace(/'/g, '&#39;')}').then(()=>RepairAssistant.scan())">${tl('l.repair_assistant.repair')}</button></div>`;
                });
            }
        }
        html += '</div></div>';
        body.innerHTML = html;
    }
};
window.RepairAssistant = RepairAssistant;
LiteApps.register('repairassistant', { setup: (win, body) => { RepairAssistant.problems = null; RepairAssistant.render(body); RepairAssistant.scan(); } });
