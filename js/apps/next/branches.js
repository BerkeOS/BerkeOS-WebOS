Next.add({
    'br.title': ['OS Dalları', 'OS Branches', 'OS-Zweige', 'Branches de l’OS'],
    'br.sub': ['Masaüstü ayarlarını ve dosyalarını dal olarak sakla. Dallar arasında geçiş yap, farkları gör, istediğini birleştir, bir dosyayla paylaş.', 'Store your desktop settings and files as branches. Switch between them, see the differences, merge what you want, share them as a file.', 'Speichere Desktop-Einstellungen und Dateien als Zweige. Wechsle zwischen ihnen, sieh die Unterschiede, führe zusammen, was du willst, und teile sie als Datei.', 'Enregistrez les réglages et fichiers de votre bureau sous forme de branches. Passez de l’une à l’autre, voyez les différences, fusionnez ce que vous voulez, partagez-les par fichier.'],
    'br.name_ph': ['Dal adı', 'Branch name', 'Zweigname', 'Nom de la branche'],
    'br.create': ['Şimdiki durumdan dal oluştur', 'Create branch from now', 'Zweig aus aktuellem Stand erstellen', 'Créer une branche depuis l’état actuel'],
    'br.with_files': ['Dosyalarımı da dahil et', 'Include my files', 'Meine Dateien einbeziehen', 'Inclure mes fichiers'],
    'br.current': ['Şu an bu dalda', 'Current branch', 'Aktueller Zweig', 'Branche actuelle'],
    'br.none': ['Henüz dal yok.', 'No branches yet.', 'Noch keine Zweige.', 'Aucune branche pour l’instant.'],
    'br.switch': ['Geç', 'Switch', 'Wechseln', 'Basculer'],
    'br.diff': ['Fark / Birleştir', 'Diff / Merge', 'Diff / Zusammenführen', 'Diff / Fusion'],
    'br.export': ['Dışa aktar', 'Export', 'Exportieren', 'Exporter'],
    'br.import': ['İçe aktar', 'Import', 'Importieren', 'Importer'],
    'br.del': ['Sil', 'Delete', 'Löschen', 'Supprimer'],
    'br.files_n': ['{n} dosya', '{n} files', '{n} Dateien', '{n} fichiers'],
    'br.keys_n': ['{n} ayar', '{n} settings', '{n} Einstellungen', '{n} réglages'],
    'br.created': ['Dal oluşturuldu: {n}', 'Branch created: {n}', 'Zweig erstellt: {n}', 'Branche créée : {n}'],
    'br.name_missing': ['Bir ad yaz.', 'Enter a name.', 'Gib einen Namen ein.', 'Saisissez un nom.'],
    'br.name_exists': ['Bu adda bir dal var.', 'A branch with this name exists.', 'Ein Zweig mit diesem Namen existiert.', 'Une branche portant ce nom existe.'],
    'br.too_big': ['Dosyalar çok büyük (8 MB sınırı), dosyalar dahil edilmedi.', 'Files are too large (8 MB limit), so they were not included.', 'Die Dateien sind zu groß (8-MB-Limit) und wurden nicht einbezogen.', 'Les fichiers sont trop volumineux (limite de 8 Mo), ils n’ont pas été inclus.'],
    'br.switch_ask': ['“{n}” dalına geçilsin mi? Şu anki durum kaydedilir ve OS yeniden başlar.', 'Switch to “{n}”? The current state is saved and the OS restarts.', 'Zu „{n}“ wechseln? Der aktuelle Stand wird gespeichert und das System startet neu.', 'Passer à « {n} » ? L’état actuel est enregistré et le système redémarre.'],
    'br.del_ask': ['“{n}” dalı silinsin mi?', 'Delete the branch “{n}”?', 'Zweig „{n}“ löschen?', 'Supprimer la branche « {n} » ?'],
    'br.auto': ['Otomatik kayıt', 'Autosave', 'Automatische Sicherung', 'Sauvegarde automatique'],
    'br.pre_merge': ['Birleştirme öncesi', 'Before merge', 'Vor dem Zusammenführen', 'Avant la fusion'],
    'br.diff_title': ['Fark: {n} → şimdiki durum', 'Diff: {n} → current state', 'Diff: {n} → aktueller Stand', 'Diff : {n} → état actuel'],
    'br.nothing': ['Fark yok, ikisi aynı.', 'No differences, both are identical.', 'Keine Unterschiede, beide sind identisch.', 'Aucune différence, les deux sont identiques.'],
    'br.s_add': ['yeni', 'new', 'neu', 'nouveau'],
    'br.s_mod': ['değişmiş', 'changed', 'geändert', 'modifié'],
    'br.only_here': ['Yalnızca şimdiki durumda olan {n} öğe birleştirmede dokunulmaz.', '{n} items that exist only in the current state are left untouched by a merge.', '{n} Elemente, die nur im aktuellen Stand existieren, bleiben beim Zusammenführen unberührt.', '{n} éléments présents uniquement dans l’état actuel ne sont pas modifiés par la fusion.'],
    'br.merge': ['Seçilenleri birleştir', 'Merge selected', 'Auswahl zusammenführen', 'Fusionner la sélection'],
    'br.all': ['Hepsini seç', 'Select all', 'Alle auswählen', 'Tout sélectionner'],
    'br.merge_ask': ['{n} öğe birleştirilsin mi? OS yeniden başlar.', 'Merge {n} items? The OS restarts.', '{n} Elemente zusammenführen? Das System startet neu.', 'Fusionner {n} éléments ? Le système redémarre.'],
    'br.import_bad': ['Geçersiz dal dosyası.', 'Invalid branch file.', 'Ungültige Zweig-Datei.', 'Fichier de branche invalide.'],
    'br.imported': ['Dal içe aktarıldı: {n}', 'Branch imported: {n}', 'Zweig importiert: {n}', 'Branche importée : {n}'],
    'br.secrets': ['Parola, anahtar ve oturum bilgileri dallara asla yazılmaz.', 'Passwords, keys and session data are never written into branches.', 'Passwörter, Schlüssel und Sitzungsdaten werden nie in Zweige geschrieben.', 'Les mots de passe, clés et données de session ne sont jamais écrits dans les branches.'],
    'br.working': ['Uygulanıyor…', 'Applying…', 'Wird angewendet…', 'Application…'],
    'br.settings': ['Ayar', 'Setting', 'Einstellung', 'Réglage'],
    'br.file': ['Dosya', 'File', 'Datei', 'Fichier']
});

const Branches = {
    host: null, diff: null, MAX_HOME: 8000000, MAX_VALUE: 150000,
    EXCL: /(api[_-]?key|token|secret|passw|_pin|pin_|auth|credential|session|active_?user|passcode|lock_?code|vault)/i,

    q: function (s) { return this.host && this.host.querySelector(s); },
    st: function (m) { const e = this.q('.br-st'); if (e) e.textContent = m || ''; },
    prefix: function () { try { return (typeof SystemUsers !== 'undefined' && SystemUsers.prefix) ? SystemUsers.prefix() : ''; } catch (e) { return ''; } },
    index: function () { const i = Next.get('branches', []); return Array.isArray(i) ? i : []; },
    saveIndex: function (i) { Next.set('branches', i); },
    cur: function () { return Next.get('branch_cur', ''); },

    rel: function (k, pre) {
        let r;
        if (pre) { if (k.indexOf(pre) !== 0) return null; r = k.slice(pre.length); }
        else { if (k.indexOf('up_') === 0) return null; r = k; }
        if (!/^(berkeos_|lite|next_)/.test(r)) return null;
        if (/^next_(branch|patch)/.test(r)) return null;
        if (this.EXCL.test(r)) return null;
        return r;
    },

    homeNode: function () {
        const u = VirtualFS.root && VirtualFS.root.children && VirtualFS.root.children['Kullanıcılar'];
        return u && u.children ? u.children[VirtualFS.homeName()] || null : null;
    },

    capture: function (withFiles) {
        const pre = this.prefix(), settings = {};
        let size = 0, tooBig = false, home = null;
        for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i), r = this.rel(k, pre);
            if (r === null) continue;
            const v = localStorage.getItem(k);
            if (v === null || v.length > this.MAX_VALUE) continue;
            settings[r] = v;
            size += v.length + r.length;
        }
        if (withFiles) {
            const h = this.homeNode();
            if (h) {
                const txt = JSON.stringify(h);
                if (txt.length > this.MAX_HOME) tooBig = true; else { home = JSON.parse(txt); size += txt.length; }
            }
        }
        return { settings: settings, home: home, size: size, tooBig: tooBig };
    },

    flat: function (node, prefix, out) {
        if (!node || !node.children) return out;
        Object.keys(node.children).forEach(n => {
            const c = node.children[n];
            if (c.type === 'folder') this.flat(c, prefix + n + '/', out);
            else if (c.type === 'file') out[prefix + n] = { c: String(c.content || ''), m: c.modified || '' };
        });
        return out;
    },

    snapshot: async function (name, parent, withFiles) {
        const cap = this.capture(withFiles);
        const id = LiteUI.uid('br');
        await BerkeDB.set('next_branch:' + id, { settings: cap.settings, home: cap.home });
        const idx = this.index();
        idx.unshift({ id: id, name: String(name).slice(0, 60), ts: Date.now(), parent: parent || '', files: cap.home ? Object.keys(this.flat(cap.home, '', {})).length : 0, keys: Object.keys(cap.settings).length, size: cap.size, auto: false });
        this.saveIndex(idx);
        return { id: id, tooBig: cap.tooBig };
    },

    update: async function (id) {
        const idx = this.index(), it = idx.find(x => x.id === id);
        if (!it) return false;
        const old = await BerkeDB.get('next_branch:' + id);
        const cap = this.capture(!!(old && old.home));
        if (cap.tooBig && old && old.home) cap.home = old.home;
        await BerkeDB.set('next_branch:' + id, { settings: cap.settings, home: cap.home });
        it.ts = Date.now(); it.keys = Object.keys(cap.settings).length; it.size = cap.size;
        it.files = cap.home ? Object.keys(this.flat(cap.home, '', {})).length : 0;
        this.saveIndex(idx);
        return true;
    },

    trimAuto: async function () {
        const idx = this.index();
        const autos = idx.filter(x => x.auto);
        if (autos.length <= 5) return;
        const drop = autos.slice(5);
        for (const d of drop) { try { await BerkeDB.delete('next_branch:' + d.id); } catch (e) { } }
        const ids = new Set(drop.map(d => d.id));
        this.saveIndex(idx.filter(x => !ids.has(x.id)));
    },

    autosave: async function (label) {
        const had = this.homeNode() ? true : false;
        const s = await this.snapshot(label + ' · ' + new Date().toLocaleString(typeof getCurrentLocale === 'function' ? getCurrentLocale() : 'tr-TR'), this.cur(), had);
        const idx = this.index(), it = idx.find(x => x.id === s.id);
        if (it) { it.auto = true; this.saveIndex(idx); }
        await this.trimAuto();
    },

    safetyBackup: async function (label) {
        try { if (typeof BackupManager !== 'undefined' && BackupManager.beforeRiskyAction) await BackupManager.beforeRiskyAction(label, true); } catch (e) { }
    },

    applySettings: function (settings, only) {
        const pre = this.prefix();
        if (!only) {
            const del = [];
            for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (this.rel(k, pre) !== null) del.push(k); }
            del.forEach(k => localStorage.removeItem(k));
        }
        Object.keys(settings).forEach(r => {
            if (only && only.indexOf(r) < 0) return;
            if (!/^(berkeos_|lite|next_)/.test(r) || this.EXCL.test(r) || /^next_(branch|patch)/.test(r)) return;
            try { localStorage.setItem(pre + r, String(settings[r])); } catch (e) { }
        });
    },

    finish: async function () {
        try { if (VirtualFS.save) await VirtualFS.save(); } catch (e) { }
        await Next.sleep(250);
        location.reload();
    },

    switchTo: async function (id) {
        const idx = this.index(), it = idx.find(x => x.id === id);
        if (!it) return;
        const ok = await LiteUI.ask({ title: Next.t('br.title'), message: Next.t('br.switch_ask', { n: it.name }) });
        if (!ok) return;
        this.st(Next.t('br.working'));
        const data = await BerkeDB.get('next_branch:' + id);
        if (!data || !data.settings) { this.st(Next.t('br.import_bad')); return; }
        await this.safetyBackup(Next.t('br.title'));
        const curId = this.cur();
        if (curId && this.index().some(x => x.id === curId)) await this.update(curId); else await this.autosave(Next.t('br.auto'));
        this.applySettings(data.settings, null);
        if (data.home && VirtualFS.root.children['Kullanıcılar']) {
            VirtualFS.pushUndo();
            VirtualFS.root.children['Kullanıcılar'].children[VirtualFS.homeName()] = JSON.parse(JSON.stringify(data.home));
        }
        Next.set('branch_cur', id);
        await this.finish();
    },

    compare: async function (id) {
        const it = this.index().find(x => x.id === id);
        const data = await BerkeDB.get('next_branch:' + id);
        if (!it || !data || !data.settings) return null;
        const now = this.capture(!!data.home);
        const entries = [];
        let onlyHere = 0;
        Object.keys(data.settings).forEach(k => {
            if (now.settings[k] === undefined) entries.push({ t: 'set', k: k, s: 'add' });
            else if (now.settings[k] !== data.settings[k]) entries.push({ t: 'set', k: k, s: 'mod' });
        });
        Object.keys(now.settings).forEach(k => { if (data.settings[k] === undefined) onlyHere++; });
        if (data.home && now.home) {
            const a = this.flat(data.home, '', {}), b = this.flat(now.home, '', {});
            Object.keys(a).forEach(k => {
                if (!b[k]) entries.push({ t: 'file', k: k, s: 'add' });
                else if (b[k].c !== a[k].c) entries.push({ t: 'file', k: k, s: 'mod' });
            });
            Object.keys(b).forEach(k => { if (!a[k]) onlyHere++; });
        }
        return { id: id, name: it.name, data: data, entries: entries, onlyHere: onlyHere };
    },

    showDiff: async function (id) {
        this.diff = await this.compare(id);
        this.paintDiff();
    },

    paintDiff: function () {
        const host = this.q('.br-diff');
        if (!host) return;
        const d = this.diff;
        if (!d) { host.innerHTML = ''; return; }
        if (!d.entries.length) { host.innerHTML = Next.empty('✔️', Next.esc(Next.t('br.diff_title', { n: d.name })), Next.t('br.nothing')); return; }
        const rows = d.entries.slice(0, 400).map((e, i) => `<label class="nx-chk"><input type="checkbox" data-i="${i}" checked><span class="nx-badge">${e.t === 'set' ? Next.t('br.settings') : Next.t('br.file')}</span><span class="nx-grow">${Next.esc(e.k)}</span><span class="nx-badge ${e.s === 'add' ? 'ok' : 'warn'}">${Next.t('br.s_' + e.s)}</span></label>`).join('');
        host.innerHTML = `<div class="l4-card"><div class="l4-row"><b class="l4-grow">${Next.esc(Next.t('br.diff_title', { n: d.name }))}</b><button class="br-all">${Next.t('br.all')}</button><button class="pri br-merge">🔀 ${Next.t('br.merge')}</button></div>
            <div class="l4-mut">${Next.t('br.only_here', { n: d.onlyHere })}</div><div class="nx-list" style="max-height:260px;overflow:auto;margin-top:8px">${rows}</div></div>`;
        host.querySelector('.br-all').onclick = () => host.querySelectorAll('input[type=checkbox]').forEach(c => { c.checked = true; });
        host.querySelector('.br-merge').onclick = () => this.merge();
    },

    merge: async function () {
        const d = this.diff, host = this.q('.br-diff');
        if (!d || !host) return;
        const picked = Array.from(host.querySelectorAll('input[type=checkbox]:checked')).map(c => d.entries[Number(c.dataset.i)]).filter(Boolean);
        if (!picked.length) return;
        const ok = await LiteUI.ask({ title: Next.t('br.title'), message: Next.t('br.merge_ask', { n: picked.length }) });
        if (!ok) return;
        this.st(Next.t('br.working'));
        await this.safetyBackup(Next.t('br.pre_merge'));
        await this.autosave(Next.t('br.pre_merge'));
        const keys = picked.filter(e => e.t === 'set').map(e => e.k);
        if (keys.length) this.applySettings(d.data.settings, keys);
        const files = picked.filter(e => e.t === 'file');
        if (files.length && d.data.home) {
            const src = this.flat(d.data.home, '', {});
            const base = Next.vfs.home();
            VirtualFS.pushUndo();
            files.forEach(f => {
                const parts = f.k.split('/'), name = parts.pop(), dir = base.concat(parts);
                if (!src[f.k]) return;
                if (Next.vfs.write(dir, name, src[f.k].c)) {
                    Next.vfs.at(dir, n => { const c = n && n.children[name]; if (c && src[f.k].m) c.modified = src[f.k].m; });
                }
            });
        }
        await this.finish();
    },

    create: async function () {
        const nm = ((this.q('.br-name') || {}).value || '').trim();
        if (!nm) { this.st(Next.t('br.name_missing')); return; }
        if (this.index().some(x => x.name === nm)) { this.st(Next.t('br.name_exists')); return; }
        const wf = !!(this.q('.br-files') || {}).checked;
        const s = await this.snapshot(nm, this.cur(), wf);
        Next.set('branch_cur', s.id);
        this.paint();
        this.st(s.tooBig ? Next.t('br.too_big') : Next.t('br.created', { n: nm }));
    },

    exportBranch: async function (id) {
        const it = this.index().find(x => x.id === id);
        const data = await BerkeDB.get('next_branch:' + id);
        if (!it || !data) return;
        Next.download('branch-' + it.name.replace(/[^\w\-]+/g, '_') + '.bbranch', JSON.stringify({ v: 1, name: it.name, settings: data.settings, home: data.home }));
    },

    importBranch: async function () {
        const f = await Next.pickFile('.bbranch,.json,application/json', true);
        if (!f) return;
        let d = null;
        try { d = JSON.parse(f.data); } catch (e) { }
        if (!d || d.v !== 1 || !d.settings || typeof d.settings !== 'object' || (d.home && (typeof d.home !== 'object' || d.home.type !== 'folder'))) { this.st(Next.t('br.import_bad')); return; }
        const settings = {};
        Object.keys(d.settings).forEach(k => {
            const v = d.settings[k];
            if (typeof v === 'string' && v.length <= this.MAX_VALUE && /^(berkeos_|lite|next_)/.test(k) && !this.EXCL.test(k) && !/^next_(branch|patch)/.test(k)) settings[k] = v;
        });
        const id = LiteUI.uid('br');
        await BerkeDB.set('next_branch:' + id, { settings: settings, home: d.home || null });
        const idx = this.index();
        let name = String(d.name || 'import').slice(0, 50);
        if (idx.some(x => x.name === name)) name += ' (2)';
        idx.unshift({ id: id, name: name, ts: Date.now(), parent: '', files: d.home ? Object.keys(this.flat(d.home, '', {})).length : 0, keys: Object.keys(settings).length, size: JSON.stringify(settings).length + (d.home ? JSON.stringify(d.home).length : 0), auto: false });
        this.saveIndex(idx);
        this.paint();
        this.st(Next.t('br.imported', { n: name }));
    },

    remove: async function (id) {
        const it = this.index().find(x => x.id === id);
        if (!it) return;
        const ok = await LiteUI.ask({ title: Next.t('br.title'), message: Next.t('br.del_ask', { n: it.name }) });
        if (!ok) return;
        try { await BerkeDB.delete('next_branch:' + id); } catch (e) { }
        this.saveIndex(this.index().filter(x => x.id !== id));
        if (this.cur() === id) Next.set('branch_cur', '');
        if (this.diff && this.diff.id === id) this.diff = null;
        this.paint();
    },

    render: function (body) {
        this.host = body;
        this.diff = null;
        this.paint();
    },

    paint: function () {
        const b = this.host;
        if (!b) return;
        const cur = this.cur(), idx = this.index();
        const rows = idx.length ? `<div class="nx-rail">` + idx.map(x => `<div class="nx-node${x.id === cur ? ' cur' : ''}${x.auto ? ' auto' : ''}" data-id="${Next.esc(x.id)}">
            <div class="nx-grow"><b>${Next.esc(x.name)}</b>${x.id === cur ? ` <span class="nx-badge ok">${Next.t('br.current')}</span>` : ''}<span class="nx-sub">${Next.t('br.keys_n', { n: x.keys })} · ${Next.t('br.files_n', { n: x.files })} · ${LiteUI.fmtSize(x.size)} · ${Next.esc(LiteUI.fmtTime(x.ts))}</span></div>
            <div class="nx-actions"><button data-a="sw" class="pri">${Next.t('br.switch')}</button><button data-a="df">${Next.t('br.diff')}</button><button data-a="ex" class="ico">⬇️</button><button data-a="rm" class="dng ico">🗑</button></div></div>`).join('') + `</div>` : Next.empty('🌱', Next.t('br.none'));
        b.innerHTML = `<div class="l4 nx" data-app="branches">
          ${Next.head('🌿', Next.t('br.title'), Next.t('br.sub'), `<button class="br-imp">⬆️ ${Next.t('br.import')}</button>`)}
          <div class="l4-card" style="display:flex;flex-direction:column;gap:12px">
            <div class="l4-row"><input class="br-name l4-grow" maxlength="60" placeholder="${Next.esc(Next.t('br.name_ph'))}"><button class="pri br-create">🌱 ${Next.t('br.create')}</button></div>
            <div class="l4-row"><label class="l4-row"><input type="checkbox" class="br-files" checked> ${Next.t('br.with_files')}</label><span class="l4-grow"></span><span class="l4-mut">🔒 ${Next.t('br.secrets')}</span></div>
          </div>
          <div class="br-list">${rows}</div><div class="br-diff"></div><div class="br-st l4-mut"></div></div>`;
        const q = s => b.querySelector(s);
        q('.br-create').onclick = () => this.create();
        q('.br-imp').onclick = () => this.importBranch();
        q('.br-list').onclick = e => {
            const bt = e.target.closest('[data-a]');
            if (!bt) return;
            const id = bt.closest('[data-id]').dataset.id;
            if (bt.dataset.a === 'sw') this.switchTo(id);
            else if (bt.dataset.a === 'df') this.showDiff(id);
            else if (bt.dataset.a === 'ex') this.exportBranch(id);
            else if (bt.dataset.a === 'rm') this.remove(id);
        };
        this.paintDiff();
    }
};

LiteApps.register('branches', { setup: (win, body) => { Next.fit(win, 740, 640); Branches.render(body); }, teardown: () => { Branches.host = null; Branches.diff = null; } });
