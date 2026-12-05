
const Automation = {
    KEY: 'lite2_automation',
    LOG_KEY: 'lite2_automation_log',
    COOLDOWN_MS: 5000,
    rules: [],
    log: [],
    started: false,
    _battery: null,
    _lastBatLevel: null,
    _lastCharging: null,
    _lastFired: {},
    _lastMinute: '',

    triggerTypes: function() {
        return {
            startup: { icon: '🚀', label: tl('l.automation.when_berkeos_starts'), params: [] },
            battery_below: { icon: '🔋', label: tl('l.automation.when_battery_drops_below'), params: [{ k: 'level', t: 'number', def: 20, min: 1, max: 99, label: '%' }] },
            charging: { icon: '🔌', label: tl('l.automation.when_charging_changes'), params: [{ k: 'state', t: 'select', def: 'off', opts: () => [['on', tl('l.automation.plugged_in')], ['off', tl('l.automation.unplugged')]] }] },
            network: { icon: '🌐', label: tl('l.automation.when_network_changes'), params: [{ k: 'state', t: 'select', def: 'offline', opts: () => [['offline', tl('l.automation.went_offline')], ['online', tl('l.automation.back_online')]] }] },
            time: { icon: '⏰', label: tl('l.automation.at_a_specific_time'), params: [{ k: 'time', t: 'time', def: '09:00' }, { k: 'days', t: 'select', def: 'daily', opts: () => [['daily', tl('l.automation.every_day')], ['weekdays', tl('l.automation.weekdays')], ['weekends', tl('l.automation.weekends')]] }] },
            app_opened: { icon: '🪟', label: tl('l.automation.when_an_app_opens'), params: [{ k: 'app', t: 'app' }] }
        };
    },
    actionTypes: function() {
        const onoff = () => [['on', tl('l.automation.on')], ['off', tl('l.automation.off')]];
        return {
            notify: { icon: '🔔', label: tl('l.automation.show_notification'), params: [{ k: 'title', t: 'text', def: 'BerkeOS' }, { k: 'message', t: 'text', def: '' }] },
            power_mode: { icon: '⚡', label: tl('l.automation.set_power_mode'), params: [{ k: 'mode', t: 'select', def: 'saver', opts: () => [['saver', '🔋 ' + tl('l.automation.power_saver')], ['balanced', '⚖️ ' + tl('l.automation.balanced')], ['performance', '⚡ ' + tl('l.automation.performance')]] }] },
            reduce_animations: { icon: '🎞️', label: tl('l.automation.reduce_animations'), params: [{ k: 'state', t: 'select', def: 'on', opts: onoff }] },
            open_app: { icon: '📂', label: tl('l.automation.open_app'), params: [{ k: 'app', t: 'app' }] },
            close_app: { icon: '✖️', label: tl('l.automation.close_app'), params: [{ k: 'app', t: 'app' }] },
            theme: { icon: '🎨', label: tl('l.automation.apply_theme'), params: [{ k: 'theme', t: 'select', def: 'BerkeDark', opts: () => Object.keys(typeof Themes !== 'undefined' ? Themes : { BerkeDark: 1 }).map(k => [k, k.replace('Berke', '')]) }] },
            night_mode: { icon: '🌙', label: tl('l.automation.night_mode'), params: [{ k: 'state', t: 'select', def: 'on', opts: onoff }] },
            dnd: { icon: '🔕', label: tl('l.automation.do_not_disturb'), params: [{ k: 'state', t: 'select', def: 'on', opts: onoff }] },
            brightness: { icon: '☀️', label: tl('l.automation.set_brightness'), params: [{ k: 'level', t: 'number', def: 60, min: 25, max: 100, label: '%' }] },
            volume: { icon: '🔊', label: tl('l.automation.set_volume'), params: [{ k: 'level', t: 'number', def: 40, min: 0, max: 100, label: '%' }] },
            load_workspace: { icon: '🧩', label: tl('l.automation.load_workspace'), params: [{ k: 'name', t: 'workspace' }] },
            launch_group: { icon: '🪟', label: tl('l.automation.launch_window_group'), params: [{ k: 'name', t: 'group' }] }
        };
    },

    load: function() {
        this.rules = LiteStore.get(this.KEY, []);
        this.log = LiteStore.get(this.LOG_KEY, []);
        if (!Array.isArray(this.rules)) this.rules = [];
        if (!Array.isArray(this.log)) this.log = [];
        const T = this.triggerTypes(), A = this.actionTypes();
        this.rules = this.rules.filter(r => r && r.id && r.when && T[r.when.type] && Array.isArray(r.do)).map(r => {
            r.do = r.do.filter(a => a && A[a.type]);
            return r;
        });
    },
    save: function() { LiteStore.set(this.KEY, this.rules); },
    _log: function(rule, ok, msg) {
        this.log.unshift({ t: Date.now(), rule: rule.name, ok, msg: msg || '' });
        this.log = this.log.slice(0, 40);
        LiteStore.set(this.LOG_KEY, this.log);
        this._refreshUI();
    },

    newRule: function() {
        return { id: LiteUI.uid('rule'), name: '', enabled: true, when: { type: 'startup', params: {} }, do: [{ type: 'notify', params: { title: 'BerkeOS', message: '' } }], runs: 0, lastRun: null };
    },
    upsert: function(rule) {
        const i = this.rules.findIndex(r => r.id === rule.id);
        if (i >= 0) this.rules[i] = rule; else this.rules.push(rule);
        this.save();
        this._refreshUI();
    },
    remove: function(id) { this.rules = this.rules.filter(r => r.id !== id); this.save(); this._refreshUI(); },
    toggle: function(id, on) { const r = this.rules.find(x => x.id === id); if (r) { r.enabled = !!on; this.save(); } },

    runAction: async function(a) {
        const p = a.params || {};
        const on = p.state !== 'off';
        switch (a.type) {
            case 'notify': LiteUI.notify(p.title || 'BerkeOS', p.message || '', '⚙️', false, { urgent: false }); break;
            case 'power_mode': if (typeof PowerModes !== 'undefined') PowerModes.set(p.mode || 'balanced'); break;
            case 'reduce_animations': LiteSys.set('reduceMotion', on); break;
            case 'open_app': if (p.app) openApp(p.app); break;
            case 'close_app': {
                const w = document.querySelector(`#window-container .window[data-app="${CSS.escape(p.app || '')}"]`);
                if (w) closeWindow(w);
                break;
            }
            case 'theme': if (p.theme && typeof applyTheme === 'function') applyTheme(p.theme); break;
            case 'night_mode': LiteSys.set('night', on); break;
            case 'dnd': if (typeof NotifDND !== 'undefined') { NotifDND.state.manual = on; NotifDND.save(); } break;
            case 'brightness': LiteSys.set('brightness', p.level); break;
            case 'volume': LiteSys.set('volume', p.level); break;
            case 'load_workspace': if (p.name) { const ok = await Workspaces.loadWorkspace(p.name); if (!ok) throw new Error(tl('l.automation.workspace_not_found') + p.name); } break;
            case 'launch_group': if (p.name) { const ok = await Workspaces.launchGroup(p.name); if (!ok) throw new Error(tl('l.automation.group_not_found') + p.name); } break;
        }
    },
    run: async function(rule, manual) {
        const now = Date.now();
        if (!manual && this._lastFired[rule.id] && now - this._lastFired[rule.id] < this.COOLDOWN_MS) return;
        this._lastFired[rule.id] = now;
        try {
            for (const a of rule.do) {
                await this.runAction(a);
                await new Promise(r => setTimeout(r, 250));
            }
            rule.runs = (rule.runs || 0) + 1;
            rule.lastRun = now;
            this.save();
            this._log(rule, true, manual ? tl('l.automation.run_manually') : '');
        } catch (e) {
            this._log(rule, false, e.message || String(e));
        }
    },
    fire: function(type, matchFn) {
        this.rules.forEach(r => {
            if (!r.enabled || r.when.type !== type) return;
            if (matchFn && !matchFn(r.when.params || {})) return;
            this.run(r, false);
        });
    },

    _batteryInfo: function() {
        if (this._battery) return { level: Math.round(this._battery.level * 100), charging: this._battery.charging };
        if (typeof hardware !== 'undefined' && hardware.battery) return { level: hardware.battery.level, charging: !!hardware.battery.charging };
        return null;
    },
    _checkBattery: function() {
        const b = this._batteryInfo();
        if (!b) return;
        if (this._lastBatLevel !== null) {
            this.fire('battery_below', p => this._lastBatLevel >= Number(p.level) && b.level < Number(p.level));
        }
        if (this._lastCharging !== null && this._lastCharging !== b.charging) {
            this.fire('charging', p => (p.state === 'on') === b.charging);
        }
        this._lastBatLevel = b.level;
        this._lastCharging = b.charging;
    },
    _checkTime: function() {
        const d = new Date();
        const hhmm = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
        const key = d.toDateString() + hhmm;
        if (key === this._lastMinute) return;
        this._lastMinute = key;
        const dow = d.getDay();
        this.fire('time', p => {
            if (p.time !== hhmm) return false;
            if (p.days === 'weekdays') return dow >= 1 && dow <= 5;
            if (p.days === 'weekends') return dow === 0 || dow === 6;
            return true;
        });
    },
    _watchApps: function() {
        const container = document.getElementById('window-container');
        if (!container) return;
        new MutationObserver(muts => {
            muts.forEach(m => m.addedNodes.forEach(n => {
                if (n.nodeType === 1 && n.classList && n.classList.contains('window')) {
                    const app = n.dataset.app;
                    this.fire('app_opened', p => p.app === app);
                }
            }));
        }).observe(container, { childList: true });
    },

    start: async function() {
        if (this.started) return;
        this.started = true;
        this.load();
        try {
            if (navigator.getBattery) {
                this._battery = await navigator.getBattery();
                this._battery.addEventListener('levelchange', () => this._checkBattery());
                this._battery.addEventListener('chargingchange', () => this._checkBattery());
            }
        } catch (e) {  }
        this._checkBattery();
        setInterval(() => { this._checkBattery(); this._checkTime(); }, 15000);
        window.addEventListener('offline', () => this.fire('network', p => p.state === 'offline'));
        window.addEventListener('online', () => this.fire('network', p => p.state === 'online'));
        this._watchApps();
        if (typeof BerkeOS !== 'undefined' && BerkeOS.store && BerkeOS.store.safeMode) return;
        setTimeout(() => this.fire('startup'), 1200);
    },

    _tab: 'rules',
    _edit: null,
    _refreshUI: function() { const b = LiteApps.body('automation'); if (b) this.render(b); },

    describe: function(list, types) {
        return list.map(x => {
            const d = types[x.type];
            if (!d) return '';
            const ps = d.params.map(pp => {
                let v = (x.params || {})[pp.k];
                if (v === undefined || v === '') return '';
                if (pp.t === 'select' && pp.opts) { const o = pp.opts().find(z => z[0] === v); if (o) v = o[1]; }
                if (pp.t === 'app') { const i = Workspaces.appInfo(v); v = i.icon + ' ' + i.name; }
                return LiteUI.esc(v) + (pp.label || '');
            }).filter(Boolean).join(', ');
            return `${d.icon} ${LiteUI.esc(d.label)}${ps ? ' <b>' + ps + '</b>' : ''}`;
        }).join(' → ');
    },

    render: function(body) {
        const E = LiteUI.esc;
        if (this._edit) return this.renderEditor(body);
        const T = this.triggerTypes(), A = this.actionTypes();
        let html = `<div class="lite-app">
            <div class="lite-tabs">
                <div class="lite-tab ${this._tab === 'rules' ? 'active' : ''}" onclick="Automation._tab='rules';Automation._refreshUI()">🎛️ ${tl('l.automation.rules')}</div>
                <div class="lite-tab ${this._tab === 'log' ? 'active' : ''}" onclick="Automation._tab='log';Automation._refreshUI()">📜 ${tl('l.automation.log')}</div>
            </div><div class="lite-scroll">`;
        if (this._tab === 'rules') {
            html += `<div class="lite-toolbar"><button class="lite-btn primary" onclick="Automation.edit()">＋ ${tl('l.automation.new_rule')}</button>
                <button class="lite-btn" onclick="Automation.addPreset('battery')">🔋 ${tl('l.automation.battery_20_preset')}</button>
                <button class="lite-btn" onclick="Automation.addPreset('startup')">🚀 ${tl('l.automation.startup_preset')}</button></div>`;
            if (!this.rules.length) html += `<div class="lite-empty">🎛️<br>${tl('l.automation.no_rules_yet_add_one_like_battery_20')}</div>`;
            this.rules.forEach(r => {
                html += `<div class="lite-row">
                    <label class="lite-switch"><input type="checkbox" ${r.enabled ? 'checked' : ''} onchange="Automation.toggle('${r.id}', this.checked)"><span></span></label>
                    <div class="grow"><div class="t">${E(r.name || tl('l.automation.unnamed_rule'))}</div>
                    <div class="s"><b>${tl('l.automation.when_2')}:</b> ${this.describe([r.when], T)}</div>
                    <div class="s"><b>${tl('l.automation.do_2')}:</b> ${this.describe(r.do, A)}</div>
                    <div class="s">${r.runs || 0}× ${r.lastRun ? '· ' + LiteUI.fmtTime(r.lastRun) : ''}</div></div>
                    <button class="lite-btn small" title="${tl('l.automation.run_now')}" onclick="Automation.runById('${r.id}')">▶</button>
                    <button class="lite-btn small" onclick="Automation.edit('${r.id}')">✏️</button>
                    <button class="lite-btn small danger" onclick="Automation.remove('${r.id}')">🗑</button></div>`;
            });
        } else {
            if (!this.log.length) html += `<div class="lite-empty">${tl('l.automation.log_is_empty')}</div>`;
            this.log.forEach(l => { html += `<div class="lite-row"><div>${l.ok ? '✅' : '❌'}</div><div class="grow"><div class="t">${E(l.rule)}</div><div class="s">${LiteUI.fmtTime(l.t)} ${E(l.msg)}</div></div></div>`; });
        }
        html += '</div></div>';
        body.innerHTML = html;
    },
    runById: function(id) { const r = this.rules.find(x => x.id === id); if (r) this.run(r, true); },
    addPreset: function(kind) {
        const r = this.newRule();
        if (kind === 'battery') {
            r.name = tl('l.automation.save_power_on_low_battery');
            r.when = { type: 'battery_below', params: { level: 20 } };
            r.do = [{ type: 'power_mode', params: { mode: 'saver' } }, { type: 'reduce_animations', params: { state: 'on' } }, { type: 'notify', params: { title: '🔋', message: tl('l.automation.battery_below_20_power_saver_enabled') } }];
        } else {
            r.name = tl('l.automation.set_up_my_environment_at_startup');
            r.when = { type: 'startup', params: {} };
            r.do = [{ type: 'open_app', params: { app: 'terminal' } }, { type: 'open_app', params: { app: 'browser' } }, { type: 'open_app', params: { app: 'codeeditor' } }];
        }
        this.upsert(r);
    },

    edit: async function(id) {
        await Workspaces.ensure();
        this._edit = id ? JSON.parse(JSON.stringify(this.rules.find(r => r.id === id))) : this.newRule();
        this._refreshUI();
    },
    _field: function(pp, val, path) {
        const E = LiteUI.esc;
        const cur = val === undefined ? pp.def : val;
        const on = `onchange="Automation.setParam('${path}','${pp.k}',this.value)"`;
        if (pp.t === 'number') return `<input class="lite-input" type="number" style="width:80px" min="${pp.min}" max="${pp.max}" value="${E(cur)}" ${on}> ${pp.label || ''}`;
        if (pp.t === 'time') return `<input class="lite-input" type="time" value="${E(cur || '09:00')}" ${on}>`;
        if (pp.t === 'text') return `<input class="lite-input" type="text" value="${E(cur || '')}" ${on}>`;
        let opts = [];
        if (pp.t === 'select') opts = pp.opts();
        if (pp.t === 'app') opts = [['', '—']].concat(BerkeDW.apps.filter(a => a.installed !== false).map(a => [a.id, a.icon + ' ' + a.name]));
        if (pp.t === 'workspace') opts = [['', '—']].concat(Workspaces.ws.map(w => [w.name, '🧩 ' + w.name]));
        if (pp.t === 'group') opts = [['', '—']].concat(Workspaces.groups.map(g => [g.name, '🪟 ' + g.name]));
        return `<select class="lite-select" ${on}>${opts.map(o => `<option value="${E(o[0])}" ${String(o[0]) === String(cur) ? 'selected' : ''}>${E(o[1])}</option>`).join('')}</select>`;
    },
    setParam: function(path, key, val) {
        const r = this._edit; if (!r) return;
        const tgt = path === 'when' ? r.when : r.do[Number(path.split(':')[1])];
        if (!tgt) return;
        tgt.params = tgt.params || {};
        tgt.params[key] = val;
    },
    setType: function(path, type) {
        const r = this._edit; if (!r) return;
        const isWhen = path === 'when';
        const defs = isWhen ? this.triggerTypes() : this.actionTypes();
        const tgt = isWhen ? r.when : r.do[Number(path.split(':')[1])];
        tgt.type = type; tgt.params = {};
        defs[type].params.forEach(pp => { if (pp.def !== undefined) tgt.params[pp.k] = pp.def; });
        this._refreshUI();
    },
    renderEditor: function(body) {
        const E = LiteUI.esc, r = this._edit;
        const T = this.triggerTypes(), A = this.actionTypes();
        const typeSel = (path, defs, cur) => `<select class="lite-select" onchange="Automation.setType('${path}',this.value)">${Object.keys(defs).map(k => `<option value="${k}" ${k === cur ? 'selected' : ''}>${defs[k].icon} ${E(defs[k].label)}</option>`).join('')}</select>`;
        const params = (def, obj, path) => def.params.map(pp => `<span style="margin-left:8px">${this._field(pp, (obj.params || {})[pp.k], path)}</span>`).join('');
        let html = `<div class="lite-app"><div class="lite-scroll">
            <div class="lite-toolbar"><b>${tl('l.automation.edit_rule')}</b></div>
            <input class="lite-input" style="width:100%;box-sizing:border-box;margin-bottom:10px" placeholder="${tl('l.automation.rule_name')}" value="${E(r.name)}" oninput="Automation._edit.name=this.value">
            <div class="lite-h">${tl('l.automation.when')}</div>
            <div class="lite-row" style="flex-wrap:wrap">${typeSel('when', T, r.when.type)}${params(T[r.when.type], r.when, 'when')}</div>
            <div class="lite-h">${tl('l.automation.do')}</div>`;
        r.do.forEach((a, i) => {
            html += `<div class="lite-row" style="flex-wrap:wrap">${typeSel('do:' + i, A, a.type)}${params(A[a.type], a, 'do:' + i)}
                <button class="lite-btn small danger" style="margin-left:auto" onclick="Automation._edit.do.splice(${i},1);Automation._refreshUI()">✕</button></div>`;
        });
        html += `<button class="lite-btn small" onclick="Automation.addAction()">＋ ${tl('l.automation.add_action')}</button>
            <div class="lite-toolbar" style="margin-top:16px"><button class="lite-btn primary" onclick="Automation.saveEdit()">💾 ${tl('l.kanban.save')}</button>
            <button class="lite-btn" onclick="Automation._edit=null;Automation._refreshUI()">${tl('l.berkestudio.cancel')}</button></div>
        </div></div>`;
        body.innerHTML = html;
    },
    addAction: function() {
        const A = this.actionTypes();
        const a = { type: 'notify', params: {} };
        A.notify.params.forEach(pp => { if (pp.def !== undefined) a.params[pp.k] = pp.def; });
        this._edit.do.push(a);
        this._refreshUI();
    },
    saveEdit: function() {
        const r = this._edit;
        if (!r.name) r.name = tl('l.automation.rule') + ' ' + (this.rules.length + 1);
        if (!r.do.length) { LiteUI.notify('🎛️', tl('l.automation.add_at_least_one_action'), '🎛️', true); return; }
        const T = this.triggerTypes(), A = this.actionTypes();
        const fill = (x, defs) => { x.params = x.params || {}; defs[x.type].params.forEach(pp => { if (x.params[pp.k] === undefined && pp.def !== undefined) x.params[pp.k] = pp.def; }); };
        fill(r.when, T); r.do.forEach(a => fill(a, A));
        this._edit = null;
        this.upsert(r);
    }
};
window.Automation = Automation;

LiteApps.register('automation', { setup: (win, body) => { Automation.load(); Workspaces.ensure().then(() => Automation.render(body)); } });

LiteBoot.onReady(() => Automation.start());

LiteBoot.onReady(() => Automation.start());
