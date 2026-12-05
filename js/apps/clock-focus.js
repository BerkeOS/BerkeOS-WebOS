
const Pomodoro = {
    KEY: 'berkeos_pomodoro',
    TODO_KEY: 'berkeos_todos',
    S: { work: 25, short: 5, long: 15, every: 4, auto: false, focus: true, sound: true },
    run: { phase: 'work', running: false, endsAt: 0, left: 0, done: 0, taskId: null },
    stats: { date: '', count: 0, total: 0 },
    todos: [],
    _tick: null,
    _loaded: false,

    _safeId: function (id) { return typeof id === 'string' && /^[\w-]{1,40}$/.test(id); },
    _num: function (v, def, min, max) {
        v = Math.round(Number(v));
        if (!isFinite(v)) return def;
        return Math.max(min, Math.min(max, v));
    },
    _load: function () {
        if (this._loaded) return;
        this._loaded = true;
        const d = LiteStore.get(this.KEY, null);
        if (d && typeof d === 'object') {
            const s = d.S || {};
            this.S.work = this._num(s.work, 25, 1, 180);
            this.S.short = this._num(s.short, 5, 1, 60);
            this.S.long = this._num(s.long, 15, 1, 120);
            this.S.every = this._num(s.every, 4, 2, 10);
            this.S.auto = !!s.auto;
            this.S.focus = s.focus !== false;
            this.S.sound = s.sound !== false;
            const r = d.run || {};
            this.run.phase = ['work', 'short', 'long'].includes(r.phase) ? r.phase : 'work';
            this.run.done = this._num(r.done, 0, 0, 99);
            this.run.taskId = this._safeId(r.taskId) ? r.taskId : null;
            const left = Number(r.left);
            this.run.left = (isFinite(left) && left > 0) ? left : 0;
            if (r.running && Number(r.endsAt) > Date.now()) {
                this.run.running = true; this.run.endsAt = Number(r.endsAt);
            } else if (r.running) {
                this.run.running = false; this.run.left = 0;
            }
            const st = d.stats || {};
            this.stats.total = this._num(st.total, 0, 0, 1e6);
            this.stats.date = typeof st.date === 'string' ? st.date : '';
            this.stats.count = this._num(st.count, 0, 0, 1e4);
        }
        const t = LiteStore.get(this.TODO_KEY, []);
        this.todos = (Array.isArray(t) ? t : []).filter(x => x && typeof x.text === 'string').slice(0, 500).map(x => ({
            id: this._safeId(x.id) ? x.id : LiteUI.uid('td'),
            text: String(x.text).slice(0, 200),
            done: !!x.done,
            pomos: this._num(x.pomos, 0, 0, 9999),
            created: Number(x.created) || Date.now()
        }));
        this._rollDay();
    },
    _save: function () {
        LiteStore.set(this.KEY, { S: this.S, run: this.run, stats: this.stats });
    },
    _saveTodos: function () { LiteStore.set(this.TODO_KEY, this.todos); },
    _rollDay: function () {
        const today = new Date().toDateString();
        if (this.stats.date !== today) { this.stats.date = today; this.stats.count = 0; }
    },

    init: function () {
        this._load();
        if (this.run.running) { this._startTick(); if (this.run.phase === 'work' && this.S.focus) FocusMode_set(true); }
        this._emit('init');
    },

    phaseMs: function (p) {
        const m = p === 'work' ? this.S.work : p === 'short' ? this.S.short : this.S.long;
        return m * 60000;
    },
    remaining: function () {
        this._load();
        if (this.run.running) return Math.max(0, this.run.endsAt - Date.now());
        return this.run.left > 0 ? this.run.left : this.phaseMs(this.run.phase);
    },
    fmt: function (ms) {
        const s = Math.max(0, Math.ceil(ms / 1000));
        return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
    },
    label: function (p) {
        return p === 'work' ? tl('l.clock_focus.focus') : p === 'short' ? tl('l.clock_focus.short_break') : tl('l.clock_focus.long_break');
    },
    icon: function (p) { return p === 'work' ? '🍅' : p === 'short' ? '☕' : '🌴'; },

    start: function () {
        this._load();
        if (this.run.running) return;
        const ms = this.run.left > 0 ? this.run.left : this.phaseMs(this.run.phase);
        this.run.endsAt = Date.now() + ms;
        this.run.left = 0;
        this.run.running = true;
        if (this.run.phase === 'work' && this.S.focus) FocusMode_set(true);
        this._startTick();
        this._save();
        this._emit('state');
    },
    pause: function () {
        this._load();
        if (!this.run.running) return;
        this.run.left = Math.max(1000, this.run.endsAt - Date.now());
        this.run.running = false;
        this._stopTick();
        FocusMode_set(false);
        this._save();
        this._emit('state');
    },
    reset: function () {
        this._load();
        this.run.running = false; this.run.left = 0; this.run.phase = 'work'; this.run.done = 0;
        this._stopTick();
        FocusMode_set(false);
        this._save();
        this._emit('state');
    },
    setPhase: function (p) {
        this._load();
        if (this.run.running || !['work', 'short', 'long'].includes(p)) return;
        this.run.phase = p; this.run.left = 0;
        this._save();
        this._emit('state');
    },
    skip: function () {
        this._load();
        this._advance(false, true);
    },

    _startTick: function () {
        this._stopTick();
        this._tick = setInterval(() => {
            if (!this.run.running) return this._stopTick();
            if (Date.now() >= this.run.endsAt) this._finish();
            else this._emit('tick');
        }, 1000);
    },
    _stopTick: function () { clearInterval(this._tick); this._tick = null; },

    _finish: function () {
        const wasWork = this.run.phase === 'work';
        this._advance(wasWork, false);
    },

    _advance: function (credit, silent) {
        const prev = this.run.phase;
        this._stopTick();
        this.run.running = false; this.run.left = 0;
        FocusMode_set(false);
        let next;
        if (prev === 'work') {
            if (credit) {
                this.run.done += 1;
                this._rollDay();
                this.stats.count += 1; this.stats.total += 1;
                const task = this.todos.find(t => t.id === this.run.taskId);
                if (task) { task.pomos += 1; this._saveTodos(); }
            }
            next = (credit && this.run.done % this.S.every === 0) ? 'long' : 'short';
        } else {
            next = 'work';
            if (prev === 'long') this.run.done = 0;
        }
        this.run.phase = next;
        this._save();
        if (!silent) {
            this._beep();
            if (typeof showNotification === 'function') {
                const msg = prev === 'work'
                    ? tl('l.clock_focus.pomodoro_done_next_v_v2_min', { v: this.label(next).toLowerCase(), v2: this.phaseMs(next) / 60000 })
                    : tl('l.clock_focus.break_is_over_ready_for_another_focu');
                showNotification(this.icon(prev) + ' ' + tl('l.clock_app.pomodoro'), msg, this.icon(prev), true, { urgent: true });
            }
        }
        this._emit('phase');
        if (this.S.auto && !silent) this.start();
    },

    _beep: function () {
        try {
            if (!this.S.sound) return;
            const C = window.AudioContext || window.webkitAudioContext;
            if (!C) return;
            const c = new C();
            [0, 0.18, 0.36].forEach((d, i) => {
                const o = c.createOscillator(), g = c.createGain();
                o.type = 'sine'; o.frequency.value = i === 2 ? 988 : 784; g.gain.value = 0.08;
                o.connect(g); g.connect(c.destination);
                o.start(c.currentTime + d); o.stop(c.currentTime + d + 0.14);
            });
            setTimeout(() => { try { c.close(); } catch (e) {} }, 1200);
        } catch (e) {  }
    },

    setSetting: function (k, v) {
        this._load();
        const lim = { work: [1, 180], short: [1, 60], long: [1, 120], every: [2, 10] };
        if (lim[k]) this.S[k] = this._num(v, this.S[k], lim[k][0], lim[k][1]);
        else if (['auto', 'focus', 'sound'].includes(k)) this.S[k] = !!v;
        else return;
        if (k === 'focus' && this.run.running && this.run.phase === 'work') FocusMode_set(this.S.focus);
        this._save();
        this._emit('state');
    },

    addTodo: function (text) {
        this._load();
        text = String(text || '').trim().slice(0, 200);
        if (!text || this.todos.length >= 500) return false;
        this.todos.unshift({ id: LiteUI.uid('td'), text, done: false, pomos: 0, created: Date.now() });
        this._saveTodos();
        return true;
    },
    toggleTodo: function (id) {
        const t = this.todos.find(x => x.id === id);
        if (!t) return;
        t.done = !t.done;
        if (t.done && this.run.taskId === id) { this.run.taskId = null; this._save(); }
        this._saveTodos();
    },
    deleteTodo: function (id) {
        this.todos = this.todos.filter(x => x.id !== id);
        if (this.run.taskId === id) { this.run.taskId = null; this._save(); }
        this._saveTodos();
    },
    clearDone: function () {
        this.todos = this.todos.filter(x => !x.done);
        if (this.run.taskId && !this.todos.some(x => x.id === this.run.taskId)) this.run.taskId = null;
        this._save(); this._saveTodos();
    },
    setTask: function (id) {
        this._load();
        this.run.taskId = (id && this.todos.some(x => x.id === id && !x.done)) ? id : null;
        this._save();
    },

    _emit: function (type) {
        document.dispatchEvent(new CustomEvent('pomodoro-change', { detail: { type } }));
    }
};
window.Pomodoro = Pomodoro;

function FocusMode_set(on) { if (typeof FocusMode !== 'undefined') FocusMode.setPomodoro(on); }

function _pomoBtn(label, fn, cls) {
    return `<button onclick="${fn}" class="${cls || 'btn-secondary'}" style="padding:9px 18px;font-size:13.5px;">${label}</button>`;
}

function renderPomodoroTab() {
    Pomodoro._load();
    const P = Pomodoro, r = P.run, S = P.S;
    const accent = r.phase === 'work' ? '#ff6b6b' : '#3ddc97';
    const total = P.phaseMs(r.phase);
    const rem = P.remaining();
    const pct = Math.max(0, Math.min(100, (1 - rem / total) * 100));
    const openTasks = P.todos.filter(t => !t.done);
    const cur = P.todos.find(t => t.id === r.taskId);
    const filled = r.phase === 'long' ? S.every : (r.done % S.every);
    const dots = Array.from({ length: S.every }, (_, i) => `<span style="width:9px;height:9px;border-radius:50%;display:inline-block;background:${i < filled ? accent : 'rgba(255,255,255,.15)'};"></span>`).join('');
    const phaseChip = (p) => `<button onclick="pomoSetPhase('${p}')" ${r.running ? 'disabled' : ''} style="padding:6px 12px;border-radius:8px;font-size:12px;cursor:${r.running ? 'default' : 'pointer'};background:${r.phase === p ? 'rgba(255,255,255,.14)' : 'rgba(255,255,255,.04)'};border:1px solid ${r.phase === p ? accent : 'rgba(255,255,255,.08)'};color:${r.phase === p ? '#fff' : '#aaa'};">${P.icon(p)} ${P.label(p)}</button>`;
    const numIn = (k, label, min, max) => `<label style="display:flex;flex-direction:column;gap:3px;font-size:11px;color:#999;">${label}<input type="number" min="${min}" max="${max}" value="${S[k]}" onchange="pomoSetting('${k}', this.value)" style="width:70px;padding:6px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.08);border-radius:6px;color:#fff;font-size:13px;"></label>`;
    const chk = (k, label) => `<label style="display:flex;align-items:center;gap:6px;font-size:12px;color:#ccc;cursor:pointer;"><input type="checkbox" ${S[k] ? 'checked' : ''} onchange="pomoSetting('${k}', this.checked)"> ${label}</label>`;

    return `
        <div style="display:flex;flex-direction:column;align-items:center;gap:16px;padding-top:4px;">
            <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center;">${phaseChip('work')}${phaseChip('short')}${phaseChip('long')}</div>
            <div id="pomo-display" style="font-size:56px;font-weight:700;color:${accent};font-variant-numeric:tabular-nums;line-height:1;">${P.fmt(rem)}</div>
            <div style="width:min(320px,90%);height:6px;border-radius:4px;background:rgba(255,255,255,.1);overflow:hidden;"><div id="pomo-bar" style="height:100%;width:${pct}%;background:${accent};transition:width .9s linear;"></div></div>
            <div style="display:flex;gap:6px;align-items:center;" title="${tl('l.clock_focus.focus_sessions_until_the_long_break')}">${dots}</div>
            <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;">
                ${r.running ? _pomoBtn('⏸️ ' + tl('l.clock_focus.pause'), 'pomoPause()') : _pomoBtn('▶️ ' + tl('l.clock_focus.start'), 'pomoStart()', 'btn-primary')}
                ${_pomoBtn('⏭️ ' + tl('l.clock_focus.skip'), 'pomoSkip()')}
                ${_pomoBtn('↺ ' + tl('l.clock_focus.reset'), 'pomoReset()')}
            </div>
            <div style="display:flex;gap:8px;align-items:center;font-size:12.5px;color:#bbb;flex-wrap:wrap;justify-content:center;">
                <span>🎯 ${tl('l.clock_focus.task')}:</span>
                <select onchange="pomoSetTask(this.value)" style="max-width:220px;padding:6px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.08);border-radius:6px;color:#fff;font-size:12.5px;">
                    <option value="" style="color:#000">${tl('l.clock_focus.none')}</option>
                    ${openTasks.map(t => `<option value="${t.id}" ${cur && cur.id === t.id ? 'selected' : ''} style="color:#000">${LiteUI.esc(t.text)}</option>`).join('')}
                </select>
            </div>
            <div style="font-size:12.5px;color:#999;">🍅 ${tl('l.clock_focus.today')}: <b style="color:#fff;">${P.stats.count}</b> · ${tl('l.clock_focus.total')}: <b style="color:#fff;">${P.stats.total}</b></div>
            <details style="width:min(420px,94%);background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.07);border-radius:10px;padding:10px 12px;">
                <summary style="cursor:pointer;font-size:12.5px;color:#ccc;">⚙️ ${tl('l.clock_focus.pomodoro_settings')}</summary>
                <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px;">
                    ${numIn('work', tl('l.clock_focus.focus_min'), 1, 180)}${numIn('short', tl('l.clock_focus.short_min'), 1, 60)}${numIn('long', tl('l.clock_focus.long_min'), 1, 120)}${numIn('every', tl('l.clock_focus.long_every'), 2, 10)}
                </div>
                <div style="display:flex;flex-direction:column;gap:7px;margin-top:10px;">
                    ${chk('focus', tl('l.clock_focus.turn_on_focus_mode_while_working_mut'))}
                    ${chk('auto', tl('l.clock_focus.auto_start_the_next_phase'))}
                    ${chk('sound', tl('l.clock_focus.beep_when_a_phase_ends'))}
                </div>
            </details>
        </div>`;
}

function renderTasksTab() {
    Pomodoro._load();
    const P = Pomodoro;
    const open = P.todos.filter(t => !t.done), done = P.todos.filter(t => t.done);
    const row = (t) => `
        <div style="display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:8px;background:rgba(255,255,255,.04);margin-bottom:5px;${t.done ? 'opacity:.55;' : ''}">
            <input type="checkbox" ${t.done ? 'checked' : ''} onchange="todoToggle('${t.id}')" style="cursor:pointer;">
            <div style="flex:1;font-size:13.5px;color:#e8eaf0;word-break:break-word;${t.done ? 'text-decoration:line-through;' : ''}">${LiteUI.esc(t.text)}${P.run.taskId === t.id ? ' <span style="color:#ff6b6b;font-size:11px;">● ' + tl('l.clock_focus.focused') + '</span>' : ''}</div>
            ${t.pomos ? `<span title="${tl('l.clock_focus.completed_pomodoros')}" style="font-size:12px;color:#ff8a94;">🍅×${t.pomos}</span>` : ''}
            ${t.done ? '' : `<button onclick="todoFocus('${t.id}')" title="${tl('l.clock_focus.start_a_pomodoro_for_this_task')}" style="background:none;border:none;cursor:pointer;font-size:15px;">▶️</button>`}
            <button onclick="todoDelete('${t.id}')" title="${tl('l.clock_focus.delete')}" style="background:none;border:none;cursor:pointer;font-size:14px;opacity:.7;">🗑️</button>
        </div>`;
    return `
        <div>
            <div style="display:flex;gap:8px;margin-bottom:12px;">
                <input id="todo-input" type="text" maxlength="200" placeholder="${tl('l.clock_focus.new_task')}" onkeydown="if(event.key==='Enter')todoAdd()" style="flex:1;padding:9px 11px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.08);border-radius:8px;color:#fff;font-size:13.5px;">
                <button onclick="todoAdd()" class="btn-primary" style="padding:9px 16px;">＋ ${tl('l.clock_focus.add')}</button>
            </div>
            ${open.length ? open.map(row).join('') : `<div style="color:#777;text-align:center;padding:26px 0;font-size:13px;">${tl('l.clock_focus.nothing_to_do')}</div>`}
            ${done.length ? `<div style="display:flex;justify-content:space-between;align-items:center;margin:14px 2px 6px;font-size:11.5px;color:#888;text-transform:uppercase;letter-spacing:.5px;"><span>${tl('l.clock_focus.completed')} (${done.length})</span><button onclick="todoClearDone()" style="background:none;border:none;color:#ff8a94;cursor:pointer;font-size:11.5px;">${tl('l.clock_focus.clear')}</button></div>${done.map(row).join('')}` : ''}
        </div>`;
}

function pomoStart() { Pomodoro.start(); }
function pomoPause() { Pomodoro.pause(); }
function pomoReset() { Pomodoro.reset(); }
function pomoSkip() { Pomodoro.skip(); }
function pomoSetPhase(p) { Pomodoro.setPhase(p); }
function pomoSetTask(id) { Pomodoro.setTask(id); }
function pomoSetting(k, v) { Pomodoro.setSetting(k, v); }
function _clockRerender() { if (typeof renderClockApp === 'function') renderClockApp(); }
function todoAdd() {
    const inp = document.getElementById('todo-input');
    if (inp && Pomodoro.addTodo(inp.value)) { _clockRerender(); const n = document.getElementById('todo-input'); if (n) n.focus(); }
}
function todoToggle(id) { Pomodoro.toggleTodo(id); _clockRerender(); }
function todoDelete(id) { Pomodoro.deleteTodo(id); _clockRerender(); }
function todoClearDone() { Pomodoro.clearDone(); _clockRerender(); }
function todoFocus(id) {
    Pomodoro.setTask(id);
    if (typeof clockSwitchTab === 'function') clockSwitchTab('pomodoro');
}

document.addEventListener('pomodoro-change', (e) => {
    const type = e.detail && e.detail.type;
    const win = document.querySelector('.window[data-app="clock"]');
    if (!win || typeof ClockApp === 'undefined') return;
    if (type === 'tick') {
        if (ClockApp.activeTab !== 'pomodoro') return;
        const rem = Pomodoro.remaining(), total = Pomodoro.phaseMs(Pomodoro.run.phase);
        const d = win.querySelector('#pomo-display'), b = win.querySelector('#pomo-bar');
        if (d) d.textContent = Pomodoro.fmt(rem);
        if (b) b.style.width = Math.max(0, Math.min(100, (1 - rem / total) * 100)) + '%';
        return;
    }
    if (ClockApp.activeTab === 'pomodoro') _clockRerender();
    else if (ClockApp.activeTab === 'tasks') {
        const inp = win.querySelector('#todo-input');
        if (!inp || !inp.value) _clockRerender();
    }
});

document.addEventListener('DOMContentLoaded', () => { setTimeout(() => Pomodoro.init(), 2600); });
