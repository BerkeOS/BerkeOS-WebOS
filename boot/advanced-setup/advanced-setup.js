
(function () {
    'use strict';
    var T = ASI18n.t, R = SettingsRegistry, Core = BootCore;
    var CONFIRM_SECONDS = 10;
    var ICONS = { display: '▭', appearance: '◐', windows: '❐', taskbar: '▁', desktop: '▦', input: '⌨', sounds: '♪', boot: '⏻', power: '⚡', accessibility: '☺', advanced: '⚙', recovery: '⛑' };
    var $ = function (id) { return document.getElementById(id); };

    var S = { cat: 'display', rowIdx: 0, pending: {}, page: null, dialog: false, savedFlash: false, lastRowId: null };

    function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
    function label(o) { return o.labelKey ? T(o.labelKey) : String(o.label); }
    function curVal(it) { return (it.id in S.pending) ? S.pending[it.id] : it.get(); }
    function pendingCount() { return Object.keys(S.pending).length; }
    function debugOn() { return ('debugInfo' in S.pending) ? S.pending.debugInfo : R.get('debugInfo'); }
    function toast(msg) {
        var t = $('as-toast'); t.textContent = msg; t.hidden = false;
        clearTimeout(toast._t); toast._t = setTimeout(function () { t.hidden = true; }, 2600);
    }
    function logError(it, err) {
        try { var o = Core.readNs('advanced'); o.lastError = (it ? it.id + ': ' : '') + String(err && err.message || err).slice(0, 160); Core.writeNs('advanced', o); } catch (e) {  }
    }

    function applyPreview() {
        try {
            Core.applyPrefObject(document.documentElement, R.prefsFrom(S.pending));
            ASI18n.setLang(('language' in S.pending) ? S.pending.language : R.get('language'));
            var th = ('theme' in S.pending) ? S.pending.theme : null;
            var acc = (th && typeof Themes !== 'undefined' && Themes[th]) ? Themes[th].accent : null;
            if (acc && /^#[0-9a-f]{6}$/i.test(acc)) document.documentElement.style.setProperty('--accent', acc);
            else document.documentElement.style.removeProperty('--accent');
        } catch (e) { logError(null, e); }
    }

    function dialog(opts) {
        return new Promise(function (resolve) {
            var overlay = $('as-overlay'), prevFocus = document.activeElement;
            overlay.textContent = '';
            var box = el('div', 'as-dialog'); box.setAttribute('role', 'alertdialog'); box.setAttribute('aria-modal', 'true');
            if (opts.title) { var h = el('h2', null, opts.title); h.id = 'as-dlg-title'; box.appendChild(h); box.setAttribute('aria-labelledby', 'as-dlg-title'); }
            if (opts.body) box.appendChild(el('p', null, opts.body));
            var countEl = null; if (opts.tick) { countEl = el('p', 'as-count', ''); box.appendChild(countEl); }
            if (opts.node) box.appendChild(opts.node);
            if (opts.note) box.appendChild(el('p', 'as-note', opts.note));
            if (opts.detail) box.appendChild(el('div', 'as-detail', opts.detail));
            var bar = el('div', 'as-dlg-btns' + (opts.stack ? ' stack' : '')), btns = [];
            var timer = null;
            function done(v) {
                clearInterval(timer); document.removeEventListener('keydown', onKey, true);
                overlay.hidden = true; overlay.textContent = ''; S.dialog = false;
                if (prevFocus && prevFocus.focus && document.contains(prevFocus)) prevFocus.focus(); else focusZone();
                resolve(v);
            }
            opts.buttons.forEach(function (b) {
                var bt = el('button', 'as-btn' + (b.primary ? ' as-btn-primary' : '') + (b.danger ? ' as-btn-danger' : ''), b.label);
                bt.type = 'button'; bt.addEventListener('click', function () { done(b.value); });
                bar.appendChild(bt); btns.push(bt);
            });
            box.appendChild(bar); overlay.appendChild(box); overlay.hidden = false; S.dialog = true;
            function onKey(e) {
                if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(opts.cancelValue); return; }
                if (e.key === 'F1' || e.key === 'F9' || e.key === 'F10') { e.preventDefault(); e.stopPropagation(); return; }
                var i = btns.indexOf(document.activeElement);
                if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); btns[(i + 1) % btns.length].focus(); }
                else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); btns[(i - 1 + btns.length) % btns.length].focus(); }
                else if (e.key === 'Tab') { e.preventDefault(); btns[(i + (e.shiftKey ? -1 : 1) + btns.length) % btns.length].focus(); }
                e.stopPropagation();
            }
            document.addEventListener('keydown', onKey, true);
            var fi = opts.focus != null ? opts.focus : Math.max(0, opts.buttons.findIndex(function (b) { return b.primary; }));
            btns[fi].focus();
            if (opts.tick) {
                var left = CONFIRM_SECONDS; countEl.textContent = opts.tick(left);
                timer = setInterval(function () { left--; if (left <= 0) { done(opts.cancelValue); return; } countEl.textContent = opts.tick(left); }, 1000);
            }
        });
    }

    function confirmCritical(ids) {
        var names = ids.map(function (id) { return T(R.byId[id].nameKey); }).join(', ');
        return dialog({
            title: T('dlg.confirm.title'), body: names, tick: function (s) { return T('dlg.confirm.body', { s: s }); },
            buttons: [{ label: T('btn.keep'), value: true, primary: true }, { label: T('btn.revert'), value: false }],
            cancelValue: false
        });
    }
    function failureDialog(it, err) {
        return dialog({
            title: T('dlg.error.title'), body: T('dlg.error.body', { name: T(it.nameKey) }),
            detail: debugOn() ? String(err && err.message || err) : null,
            buttons: [{ label: T('btn.retry'), value: 'retry', primary: true }, { label: T('btn.keepPrev'), value: 'keep' }],
            cancelValue: 'keep'
        });
    }
    async function persist() {
        var ids = Object.keys(S.pending), failed = 0;
        for (var i = 0; i < ids.length; i++) {
            var it = R.byId[ids[i]];
            for (;;) {
                try { R.set(it.id, S.pending[it.id]); delete S.pending[it.id]; break; }
                catch (err) {
                    logError(it, err);
                    if (err && err.code === 'security') { toast(T('dlg.idlelock')); delete S.pending[it.id]; failed++; break; }
                    var c = await failureDialog(it, err);
                    if (c === 'retry') continue;
                    delete S.pending[it.id]; failed++; break;
                }
            }
        }
        Core.migrate();
        return failed;
    }
    async function save(exitAfter) {
        if (S.dialog) return false;
        var ids = Object.keys(S.pending);
        if (!ids.length) { if (exitAfter) go('boot'); return true; }
        var critical = ids.filter(function (id) { return R.byId[id].critical; });
        if (critical.length && !(await confirmCritical(critical))) {
            critical.forEach(function (id) { delete S.pending[id]; });
            applyPreview(); renderAll(); toast(T('btn.revert')); return false;
        }
        var failed = await persist();
        applyPreview(); renderAll();
        S.savedFlash = true; updateStatus(); setTimeout(function () { S.savedFlash = false; updateStatus(); }, 2500);
        toast(T('status.saved'));
        if (exitAfter && !failed) go('boot');
        return !failed;
    }

    function go(target) {
        try {
            sessionStorage.setItem('berkeos_boot_resume', '1');
            if (target === 'recovery' || target === 'options') sessionStorage.setItem('berkeos_boot_target', target);
            else sessionStorage.removeItem('berkeos_boot_target');
        } catch (e) {  }
        toast(T(target === 'recovery' ? 'app.entering' : 'app.exiting'));
        setTimeout(function () { location.replace('../../index.html'); }, 250);
    }
    async function leave(target) {
        if (S.dialog) return;
        if (pendingCount()) {
            var c = await dialog({
                title: T('dlg.exit.title'), body: T('dlg.exit.body'), stack: true, cancelValue: 'cancel', focus: 0,
                buttons: [{ label: T('btn.save'), value: 'save', primary: true }, { label: T('btn.discard'), value: 'discard' }, { label: T('btn.cancel'), value: 'cancel' }]
            });
            if (c === 'cancel') return;
            if (c === 'save') { if (!(await persistThenOk())) return; }
        }
        go(target);
    }
    async function persistThenOk() {
        var ids = Object.keys(S.pending);
        var critical = ids.filter(function (id) { return R.byId[id].critical; });
        if (critical.length && !(await confirmCritical(critical))) { critical.forEach(function (id) { delete S.pending[id]; }); applyPreview(); renderAll(); return false; }
        return (await persist()) === 0;
    }

    async function restoreFlow(scope) {
        if (S.dialog) return;
        var it = currentItem();
        if (!scope) {
            var btns = [];
            if (it && (it.type === 'choice' || it.type === 'toggle')) btns.push({ label: T('scope.setting') + ' — ' + T(it.nameKey), value: 'setting' });
            btns.push({ label: T('scope.category') + ' — ' + T('cat.' + S.cat), value: 'category' }, { label: T('scope.ui'), value: 'ui' }, { label: T('scope.all'), value: 'all' }, { label: T('btn.cancel'), value: null });
            scope = await dialog({ title: T('dlg.restore.title'), note: T('dlg.restore.note'), buttons: btns, stack: true, cancelValue: null, focus: 0 });
            if (!scope) return;
        }
        var body = scope === 'all' ? T('dlg.restoreAll.body') : scope === 'ui' ? T('dlg.restoreUi.body') :
            scope === 'category' ? T('dlg.restoreCat.body', { name: T('cat.' + S.cat) }) : T('dlg.restoreOne.body', { name: it ? T(it.nameKey) : '' });
        var ok = await dialog({
            title: T('btn.restore'), body: body, note: T('dlg.restore.note'), cancelValue: false, focus: 0,
            buttons: [{ label: T('btn.cancel'), value: false }, { label: T('btn.restore'), value: true, danger: true }]
        });
        if (!ok) return;
        try {
            if (scope === 'all') R.restoreAll(); else if (scope === 'ui') R.restoreUi();
            else if (scope === 'category') R.restoreCategory(S.cat); else if (it) R.restoreItem(it.id);
            S.pending = {};
        } catch (e) { logError(it, e); toast(T('dlg.error.title')); return; }
        applyPreview(); renderAll(); toast(T('dlg.restored'));
    }

    function showHelp() {
        if (S.dialog) return;
        var dl = el('dl', 'as-help');
        [['↑ ↓ ← →', 'help.nav.d'], ['Enter', 'help.enter.d'], ['Esc', 'help.esc.d'], ['Tab / Shift+Tab', 'help.tab.d'], ['F1', 'help.f1.d'], ['F9', 'help.f9.d'], ['F10', 'help.f10.d']].forEach(function (p) {
            var dt = el('dt'); dt.appendChild(el('kbd', null, p[0])); dl.appendChild(dt); dl.appendChild(el('dd', null, T(p[1])));
        });
        dialog({ title: T('help.title'), node: dl, buttons: [{ label: T('btn.close'), value: true, primary: true }], cancelValue: true });
    }

    function guessBrowser() {
        var u = navigator.userAgent || '';
        var m = u.match(/(Edg|OPR|Firefox|Chrome|Safari)\/([\d.]+)/);
        var n = m ? ({ Edg: 'Edge', OPR: 'Opera' }[m[1]] || m[1]) : (u.slice(0, 40) || '—');
        return m ? n + ' ' + m[2].split('.')[0] : n;
    }
    function kvRows(rows) {
        var dl = el('dl', 'as-kv'); rows.forEach(function (r) { dl.appendChild(el('dt', null, r[0])); var dd = el('dd'); if (r[1] && r[1].nodeType) dd.appendChild(r[1]); else dd.textContent = r[1]; dl.appendChild(dd); r[2] && (r[2].ref = dd); });
        return dl;
    }
    function sysPage(host) {
        host.appendChild(el('p', 'as-panel-sub', T('i.browserNote')));
        var refs = {};
        function row(k, v) { var o = {}; refs[k] = o; return [T(k), v, o]; }
        var rows = [
            row('i.version', '7.0.0 (V7 Ultimate Lite)'), row('i.build', 'Lite / lazy'), row('i.engine', guessBrowser()),
            row('i.viewport', window.innerWidth + ' × ' + window.innerHeight), row('i.screen', screen.width + ' × ' + screen.height),
            row('i.dpr', String(window.devicePixelRatio || 1)), row('i.storage', '…'), row('i.sw', '…'),
            row('i.pwa', T((window.matchMedia && matchMedia('(display-mode: standalone)').matches) ? 'o.yes' : 'o.no')),
            row('i.schema', String(Core.getSchemaVersion()) + ' / ' + Core.SCHEMA_VERSION), row('i.idb', '…')
        ];
        if (debugOn()) rows.push(row('i.lastError', Core.readNs('advanced').lastError || T('i.none')));
        host.appendChild(kvRows(rows));
        function setRef(k, text) { if (refs[k] && refs[k].ref) refs[k].ref.textContent = text; }
        var unk = T('o.unknown');
        try {
            if (navigator.storage && navigator.storage.estimate) {
                navigator.storage.estimate().then(function (e) { setRef('i.storage', Math.round((e.usage || 0) / 1048576) + ' MB / ' + Math.round((e.quota || 0) / 1048576) + ' MB'); }).catch(function () { setRef('i.storage', unk); });
            } else setRef('i.storage', unk);
        } catch (e) { setRef('i.storage', unk); }
        try {
            if (navigator.serviceWorker) {
                navigator.serviceWorker.getRegistrations().then(function (r) { setRef('i.sw', T('o.supported') + ' (' + r.length + ')'); }).catch(function () { setRef('i.sw', unk); });
            } else setRef('i.sw', T('o.unsupported'));
        } catch (e) { setRef('i.sw', unk); }
        try {
            if (window.indexedDB && indexedDB.databases) {
                indexedDB.databases().then(function (d) { setRef('i.idb', d.map(function (x) { return x.name; }).join(', ') || T('i.none')); }).catch(function () { setRef('i.idb', unk); });
            } else setRef('i.idb', unk);
        } catch (e) { setRef('i.idb', unk); }
        fetch('../../js/core/berkeos.js').then(function (r) { return r.text(); }).then(function (t) { var m = t.match(/version:\s*'([^']+)'/); if (m) setRef('i.version', m[1] + ' (V7 Ultimate Lite)'); }).catch(function () {  });
    }
    function diagPage(host) {
        host.appendChild(el('p', 'as-panel-sub', T('d.diag')));
        var n = 0, bytes = 0, own = 0;
        try {
            for (var i = 0; i < localStorage.length; i++) {
                var k = localStorage.key(i); n++;
                bytes += (k.length + (localStorage.getItem(k) || '').length) * 2;
                if (k.indexOf('berkeos.settings.') === 0) own++;
            }
        } catch (e) {  }
        var attempts = '0'; try { attempts = localStorage.getItem('berkeos_boot_attempts') || '0'; } catch (e) {  }
        var scripts = [].slice.call(document.scripts).map(function (s) { return (s.getAttribute('src') || '').split('/').pop(); }).filter(Boolean);
        host.appendChild(kvRows([
            [T('i.lsKeys'), String(n)], [T('i.lsBytes'), (bytes / 1024).toFixed(1) + ' KB'],
            [T('i.settingsKeys'), String(own)], [T('i.bootAttempts'), attempts],
            [T('i.scripts'), String(scripts.length)], [T('i.scriptList'), scripts.join(', ')]
        ]));
    }
    function capsPage(host) {
        host.appendChild(el('p', 'as-panel-sub', T('d.caps')));
        var W = window, N = navigator;
        var list = [
            ['cap.fsa', 'showOpenFilePicker' in W ? 'perm' : 'no'], ['cap.bt', N.bluetooth ? 'perm' : 'no'], ['cap.serial', N.serial ? 'perm' : 'no'],
            ['cap.usb', N.usb ? 'perm' : 'no'], ['cap.media', (N.mediaDevices && N.mediaDevices.getUserMedia) ? 'perm' : 'no'],
            ['cap.fs', (document.fullscreenEnabled || document.documentElement.requestFullscreen) ? 'ok' : 'no'], ['cap.wake', 'wakeLock' in N ? 'ok' : 'no'],
            ['cap.notif', 'Notification' in W ? (Notification.permission === 'granted' ? 'ok' : 'perm') : 'no'],
            ['cap.sw', 'serviceWorker' in N ? 'ok' : 'no'], ['cap.idb', W.indexedDB ? 'ok' : 'no'], ['cap.crypto', (W.crypto && W.crypto.subtle) ? 'ok' : 'no'],
            ['cap.speech', ('speechSynthesis' in W || 'SpeechRecognition' in W || 'webkitSpeechRecognition' in W) ? 'ok' : 'no']
        ];
        var dl = el('dl', 'as-kv');
        list.forEach(function (c) {
            dl.appendChild(el('dt', null, T(c[0])));
            var dd = el('dd'); dd.appendChild(el('span', 'as-badge ' + c[1], T(c[1] === 'ok' ? 'o.supported' : c[1] === 'perm' ? 'o.permission' : 'o.unsupported')));
            dl.appendChild(dd);
        });
        host.appendChild(dl);
    }

    function currentItems() { return R.itemsOf(S.cat); }
    function currentItem() { return currentItems()[S.rowIdx] || null; }

    function renderCats() {
        var nav = $('as-cats'); nav.textContent = ''; nav.setAttribute('role', 'tablist'); nav.setAttribute('aria-orientation', 'vertical');
        R.CATEGORIES.forEach(function (c) {
            var b = el('button', 'as-cat'); b.type = 'button'; b.dataset.cat = c; b.setAttribute('role', 'tab');
            b.setAttribute('aria-selected', c === S.cat ? 'true' : 'false'); b.tabIndex = c === S.cat ? 0 : -1;
            b.appendChild(el('span', 'as-ico', ICONS[c])); b.appendChild(el('span', null, T('cat.' + c)));
            b.addEventListener('click', function () { selectCat(c, true); });
            nav.appendChild(b);
        });
    }
    function valueText(it, v) {
        if (it.type === 'toggle') return T(v ? 'o.on' : 'o.off');
        var o = (it.options || []).filter(function (x) { return x.v === v; })[0];
        if (o) return label(o);
        if (v === 0 && it.zeroLabelKey) return T(it.zeroLabelKey);
        return String(v);
    }
    function buildRow(it, idx) {
        var row = el('div', 'as-row'); row.dataset.id = it.id; row.dataset.type = it.type; row.tabIndex = idx === S.rowIdx ? 0 : -1; row.setAttribute('role', 'button');
        if (it.critical) row.classList.add('critical');
        if (it.id in S.pending) row.classList.add('changed');
        row.appendChild(el('span', 'as-row-name', T(it.nameKey)));
        var val = el('span', 'as-row-val'), txt = '';
        if (it.type === 'choice' || it.type === 'toggle') {
            var v = curVal(it); txt = valueText(it, v);
            val.appendChild(el('span', 'as-arrow', '◀'));
            if (it.id === 'theme' && typeof Themes !== 'undefined' && Themes[v]) { var sw = el('span'); sw.style.cssText = 'display:inline-block;width:12px;height:12px;border-radius:3px;background:' + Themes[v].accent; val.appendChild(sw); }
            if (it.type === 'toggle') { var swt = el('span', 'as-switch' + (v ? ' on' : '')); swt.setAttribute('aria-hidden', 'true'); val.appendChild(swt); }
            val.appendChild(el('span', it.type === 'toggle' ? (v ? 'as-on' : 'as-off') : null, txt)); val.appendChild(el('span', 'as-arrow', '▶'));
        } else if (it.type === 'info') {
            if (it.live) { txt = it.liveBool ? T(it.live() === 'on' ? 'o.on' : 'o.off') : it.live(); } else txt = T(it.valueKey);
            val.textContent = txt; if (it.valueKey === 'o.unavailable') row.classList.add('unavailable');
        } else if (it.type === 'action') { txt = it.nav || it.restore ? T('btn.open') : T('btn.run'); val.textContent = txt; }
        else { txt = T('btn.open') + ' ▸'; val.textContent = txt; }
        row.appendChild(val);
        if (it.descKey) row.appendChild(el('span', 'as-row-desc', T(it.descKey)));
        row.setAttribute('aria-label', T(it.nameKey) + ': ' + txt);
        row.addEventListener('click', function () { S.rowIdx = idx; activate(it); });
        return row;
    }
    function renderPanel() {
        var p = $('as-panel'); p.textContent = '';
        p.appendChild(el('h2', 'as-panel-title', T('cat.' + S.cat)));
        if (S.page) {
            var it = S.page; p.appendChild(el('p', 'as-panel-sub', T(it.nameKey)));
            var host = el('div'); host.tabIndex = 0; host.id = 'as-page'; p.appendChild(host);
            (it.page === 'sys' ? sysPage : it.page === 'diag' ? diagPage : capsPage)(host); return;
        }
        var notes = { display: 'd.virtualRes', input: 'd.hwInput', sounds: 'd.hwAudio' };
        p.appendChild(el('p', 'as-panel-sub', (S.cat === 'power') ? T('d.hwPower') : (S.cat === 'recovery') ? T('d.factoryNote') : (notes[S.cat] ? '' : T('app.notice'))));
        var rows = el('div', 'as-rows'); p.appendChild(rows);
        currentItems().forEach(function (it, i) { rows.appendChild(buildRow(it, i)); });
    }
    function updateStatus() {
        var s = $('as-status'), n = pendingCount();
        s.className = 'as-status' + (n ? ' dirty' : S.savedFlash ? ' saved' : '');
        s.textContent = n ? T('status.unsaved') + ' (' + n + ')' : (S.savedFlash ? T('status.saved') : T('status.clean'));
    }
    function renderChrome() {
        document.documentElement.lang = ASI18n.lang; document.title = T('app.title');
        $('as-title').textContent = T('help.title'); $('as-notice').textContent = T('app.notice');
        $('as-btn-save').textContent = T('btn.save'); $('as-btn-discard').textContent = T('btn.discard');
        var lg = $('as-langs'); lg.textContent = '';
        ASI18n.LANGS.forEach(function (l) {
            var b = el('button', 'as-lang', l.toUpperCase()); b.type = 'button'; b.setAttribute('aria-pressed', l === ASI18n.lang ? 'true' : 'false'); b.title = T('o.lang.' + l);
            b.addEventListener('click', function () { setLanguage(l); }); lg.appendChild(b);
        });
        var h = $('as-hints'); h.textContent = '';
        [['↑↓', 'hint.nav'], ['Enter', 'hint.select'], ['◀▶', 'hint.change'], ['Esc', 'hint.back'], ['F1', 'hint.help'], ['F9', 'hint.defaults'], ['F10', 'hint.save']].forEach(function (p) {
            var s = el('span'); s.appendChild(el('kbd', null, p[0])); var txt = T(p[1]).replace(/^(F\d+|Esc|Enter|◀ ▶|Ok tuşları|Arrows|Pfeile|Flèches)[:\s]*/, ''); s.appendChild(document.createTextNode(' ' + (txt || T(p[1])))); h.appendChild(s);
        });
        updateStatus();
    }
    function renderAll() { renderChrome(); renderCats(); renderPanel(); focusZone(); }

    function focusCat() { var b = document.querySelector('.as-cat[data-cat="' + S.cat + '"]'); if (b) b.focus(); }
    function focusRow() {
        var rows = document.querySelectorAll('.as-row'); if (!rows.length) return;
        S.rowIdx = Math.max(0, Math.min(S.rowIdx, rows.length - 1));
        rows.forEach(function (r, i) { r.tabIndex = i === S.rowIdx ? 0 : -1; });
        rows[S.rowIdx].focus();
    }
    var zone = 'cats';
    function focusZone() { if (S.page) { var pg = $('as-page'); pg && pg.focus(); } else if (zone === 'items') focusRow(); else focusCat(); }
    function selectCat(c, andFocus) { S.cat = c; S.rowIdx = 0; S.page = null; zone = 'cats'; renderCats(); renderPanel(); if (andFocus !== false) focusCat(); }
    function enterItems() { S.page = null; zone = 'items'; renderPanel(); focusRow(); }

    function setLanguage(l) {
        var it = R.byId.language; if (l === R.get('language')) delete S.pending.language; else S.pending.language = l;
        applyPreview(); renderAll();
    }
    function change(it, dir) {
        if (it.type !== 'choice' && it.type !== 'toggle') return false;
        var opts = it.options, cur = curVal(it), i = -1;
        for (var k = 0; k < opts.length; k++) if (opts[k].v === cur) { i = k; break; }
        var next = null;
        for (var step = 1; step <= opts.length; step++) {
            var cand = opts[((i + dir * step) % opts.length + opts.length) % opts.length].v;
            if (it.validate(cand) === true) { next = cand; break; }
        }
        if (next === null) { toast(T(it.blockKey || it.descKey || 'dlg.error.title')); return true; }
        if (next === it.get()) delete S.pending[it.id]; else S.pending[it.id] = next;
        S.lastRowId = it.id; applyPreview(); renderPanel(); updateStatus(); focusRow();
        return true;
    }
    async function runAction(it) {
        if (it.nav) { await leave(it.nav); return; }
        if (it.restore) { await restoreFlow(it.restore); return; }
        if (it.confirmKey) {
            var ok = await dialog({ title: T(it.nameKey), body: T(it.confirmKey), cancelValue: false, focus: 0, buttons: [{ label: T('btn.cancel'), value: false }, { label: T('btn.run'), value: true, danger: true }] });
            if (!ok) return;
        }
        for (;;) {
            try { it.run(); toast(T(it.doneKey)); return; }
            catch (e) { logError(it, e); var c = await failureDialog(it, e); if (c !== 'retry') return; }
        }
    }
    function activate(it) {
        if (!it) return;
        if (it.type === 'choice' || it.type === 'toggle') change(it, 1);
        else if (it.type === 'action') runAction(it);
        else if (it.type === 'page') { S.page = it; zone = 'page'; renderPanel(); focusZone(); }
    }
    function back() {
        if (S.page) { S.page = null; zone = 'items'; renderPanel(); focusRow(); }
        else if (zone === 'items') { zone = 'cats'; renderPanel(); focusCat(); }
        else leave('boot');
    }

    function onKey(e) {
        if (S.dialog) return;
        if (e.ctrlKey || e.altKey || e.metaKey) return;
        var k = e.key;
        if (k === 'F1') { e.preventDefault(); showHelp(); return; }
        if (k === 'F9') { e.preventDefault(); restoreFlow(null); return; }
        if (k === 'F10') { e.preventDefault(); save(true); return; }
        if (k === 'Escape') { e.preventDefault(); back(); return; }
        var a = document.activeElement, inCats = a && a.classList && a.classList.contains('as-cat'), inRow = a && a.classList && a.classList.contains('as-row'), inPage = a && a.id === 'as-page';
        if (!inCats && !inRow && !inPage) return;
        if (inPage) { if (k === 'ArrowLeft' || k === 'Backspace') { e.preventDefault(); back(); } return; }
        if (inCats) {
            var i = R.CATEGORIES.indexOf(S.cat);
            if (k === 'ArrowDown') { e.preventDefault(); selectCat(R.CATEGORIES[(i + 1) % R.CATEGORIES.length]); }
            else if (k === 'ArrowUp') { e.preventDefault(); selectCat(R.CATEGORIES[(i - 1 + R.CATEGORIES.length) % R.CATEGORIES.length]); }
            else if (k === 'Home') { e.preventDefault(); selectCat(R.CATEGORIES[0]); }
            else if (k === 'End') { e.preventDefault(); selectCat(R.CATEGORIES[R.CATEGORIES.length - 1]); }
            else if (k === 'ArrowRight' || k === 'Enter' || k === ' ') { e.preventDefault(); enterItems(); }
            return;
        }
        var n = currentItems().length, it = currentItem();
        if (k === 'ArrowDown') { e.preventDefault(); S.rowIdx = (S.rowIdx + 1) % n; focusRow(); }
        else if (k === 'ArrowUp') { e.preventDefault(); S.rowIdx = (S.rowIdx - 1 + n) % n; focusRow(); }
        else if (k === 'Home') { e.preventDefault(); S.rowIdx = 0; focusRow(); }
        else if (k === 'End') { e.preventDefault(); S.rowIdx = n - 1; focusRow(); }
        else if (k === 'ArrowRight') { e.preventDefault(); if (!change(it, 1)) activate(it); }
        else if (k === 'ArrowLeft') { e.preventDefault(); if (!change(it, -1)) back(); }
        else if (k === 'Enter' || k === ' ') { e.preventDefault(); activate(it); }
    }

    function init() {
        Core.migrate();
        $('as-btn-save').addEventListener('click', function () { save(true); });
        $('as-btn-discard').addEventListener('click', function () { if (pendingCount()) { S.pending = {}; applyPreview(); } go('boot'); });
        document.addEventListener('keydown', onKey);
        document.querySelectorAll('.as-footer-btns .as-btn').forEach(function (b) { b.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { var bs = Array.prototype.slice.call(document.querySelectorAll('.as-footer-btns .as-btn')); bs[(bs.indexOf(b) + 1) % bs.length].focus(); } }); });
        applyPreview(); renderAll();
        document.addEventListener('focusin', function (e) {
            var t = e.target; if (!t.classList) return;
            document.querySelectorAll('.focused').forEach(function (x) { x.classList.remove('focused'); });
            if (t.classList.contains('as-row')) { zone = 'items'; t.classList.add('focused'); S.rowIdx = Array.prototype.indexOf.call(document.querySelectorAll('.as-row'), t); }
            else if (t.classList.contains('as-cat')) { zone = 'cats'; t.classList.add('focused'); }
        });
        focusCat();
    }
    try { init(); } catch (err) {
        document.body.textContent = '';
        var d = el('div', null, 'BerkeOS Advanced Setup: ' + T('dlg.error.title')); d.style.cssText = 'padding:24px;font:16px sans-serif;color:#fff';
        var a = el('a', null, ' → ' + T('btn.exit')); a.href = '../../index.html'; a.style.color = '#00d4ff'; d.appendChild(a); document.body.appendChild(d);
    }
    window.BerkeAdvancedSetup = { state: S, save: save, restoreFlow: restoreFlow };
})();
