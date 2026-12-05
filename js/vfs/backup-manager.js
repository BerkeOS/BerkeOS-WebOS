
        const BackupManager = {
            LIMITS: { auto: 10, manual: 10, 'pre-action': 5 },
            PRE_ACTION_COOLDOWN_MS: 10 * 60 * 1000,

            _k: function(name) {
                return (typeof SystemUsers !== 'undefined' ? SystemUsers.prefix() : '') + name;
            },

            _typeOf: function(entry) {
                return this.LIMITS[entry.type] ? entry.type : 'auto';
            },

            listIndex: async function() {
                const idx = await BerkeDB.get(this._k('backup_index'));
                return Array.isArray(idx) ? idx : [];
            },

            create: async function(label, type) {
                type = this.LIMITS[type] ? type : 'manual';
                const ts = Date.now();
                const id = this._k('bk_' + ts);
                const snapshot = {
                    id,
                    type,
                    label: String(label || 'Manuel Yedek').slice(0, 80),
                    date: new Date(ts).toISOString(),
                    root: JSON.parse(JSON.stringify(VirtualFS.root)),
                    trash: JSON.parse(JSON.stringify(VirtualFS.trash || []))
                };
                const size = JSON.stringify(snapshot.root).length + JSON.stringify(snapshot.trash).length;
                await BerkeDB.set(id, snapshot);

                let index = await this.listIndex();
                index.push({ id, type, label: snapshot.label, date: snapshot.date, size });

                const same = index.filter(e => this._typeOf(e) === type);
                const overflow = same.length - this.LIMITS[type];
                if (overflow > 0) {
                    const drop = same.slice(0, overflow);
                    for (const d of drop) await BerkeDB.delete(d.id);
                    const dropIds = new Set(drop.map(d => d.id));
                    index = index.filter(e => !dropIds.has(e.id));
                }
                await BerkeDB.set(this._k('backup_index'), index);
                return snapshot;
            },

            maybeAutoBackup: async function() {
                const today = new Date().toISOString().slice(0, 10);
                const last = await BerkeDB.get(this._k('backup_last_auto_date'));
                if (last === today) return;
                await this.create(t('backup.auto_name', 'Otomatik Yedek — {date}', { date: today }), 'auto');
                await BerkeDB.set(this._k('backup_last_auto_date'), today);
            },

            beforeRiskyAction: async function(label, force) {
                try {
                    if (!force) {
                        const index = await this.listIndex();
                        const lastPre = index.filter(e => e.type === 'pre-action').pop();
                        if (lastPre && Date.now() - new Date(lastPre.date).getTime() < this.PRE_ACTION_COOLDOWN_MS) return null;
                    }
                    return await this.create(label, 'pre-action');
                } catch (e) {
                    console.warn('Güvenlik geri yükleme noktası alınamadı:', e);
                    return null;
                }
            },

            remove: async function(id) {
                const index = await this.listIndex();
                if (!index.some(e => e.id === id)) return false;
                await BerkeDB.delete(id);
                await BerkeDB.set(this._k('backup_index'), index.filter(e => e.id !== id));
                return true;
            },

            restore: async function(id, skipSafety) {
                const index = await this.listIndex();
                if (!index.some(e => e.id === id)) return false;
                const snapshot = await BerkeDB.get(id);
                if (!snapshot || !snapshot.root) return false;

                if (!skipSafety) {
                    await this.beforeRiskyAction(t('rp.pre_restore', 'Geri yüklemeden önce'), true);
                }

                clearTimeout(VirtualFS._saveTimer);
                VirtualFS.root = JSON.parse(JSON.stringify(snapshot.root));
                try { VirtualFS.ensureHome(); } catch (e) {}
                if (Array.isArray(snapshot.trash)) VirtualFS.trash = JSON.parse(JSON.stringify(snapshot.trash));
                await BerkeDB.set(VirtualFS._k('vfs_root'), VirtualFS.root);
                if (Array.isArray(snapshot.trash)) await BerkeDB.set(VirtualFS._k('vfs_trash'), VirtualFS.trash);
                return true;
            },

            EXPORT_FORMAT_VERSION: 1,

            exportToFile: async function() {
                const payload = {
                    berkeosExport: true,
                    formatVersion: this.EXPORT_FORMAT_VERSION,
                    osVersion: (typeof CONFIG !== 'undefined' ? CONFIG.version : null),
                    user: (typeof SystemUsers !== 'undefined' && SystemUsers.current) ? SystemUsers.current : null,
                    exportedAt: new Date().toISOString(),
                    root: VirtualFS.root,
                    trash: VirtualFS.trash || []
                };
                payload.extras = await this._collectExtras();
                const json = JSON.stringify(payload);
                const blob = new Blob([json], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const dateStr = new Date().toISOString().slice(0, 10);
                const a = document.createElement('a');
                a.href = url;
                a.download = `BerkeOS-Yedek-${dateStr}.json`;
                document.body.appendChild(a);
                a.click();
                a.remove();
                setTimeout(() => URL.revokeObjectURL(url), 4000);
                return { bytes: json.length, fileName: a.download };
            },

            EXTRA_LITESTORE_KEYS: ['lite2_achievements', 'lite2_cmdpal_aliases', 'lite2_cmdpal_recent', 'lite2_2048_best'],
            _collectExtras: async function() {
                const extras = { litestore: {}, berkedb: {} };
                this.EXTRA_LITESTORE_KEYS.forEach(k => {
                    const v = LiteStore.get(k, null);
                    if (v !== null && v !== undefined) extras.litestore[k] = v;
                });
                try {
                    const games = await BerkeDB.get('installed_games');
                    if (Array.isArray(games)) extras.berkedb.installed_games = games;
                } catch (e) {}
                return extras;
            },
            _restoreExtras: async function(extras) {
                if (!extras || typeof extras !== 'object') return;
                const ls = extras.litestore || {};
                Object.keys(ls).forEach(k => {
                    if (this.EXTRA_LITESTORE_KEYS.includes(k)) LiteStore.set(k, ls[k]);
                });
                const db = extras.berkedb || {};
                if (Array.isArray(db.installed_games)) await BerkeDB.set('installed_games', db.installed_games);
            },

            importFromFile: async function(file) {
                const text = await file.text();
                let payload;
                try {
                    payload = JSON.parse(text);
                } catch (e) {
                    return { ok: false, reason: 'invalid_json' };
                }
                if (!payload || !payload.berkeosExport || !payload.root) {
                    return { ok: false, reason: 'not_a_backup' };
                }
                if (typeof payload.formatVersion === 'number' && payload.formatVersion > this.EXPORT_FORMAT_VERSION) {
                    return { ok: false, reason: 'newer_format' };
                }

                await this.beforeRiskyAction(t('rp.pre_import', 'İçe aktarmadan önce'), true);

                clearTimeout(VirtualFS._saveTimer);
                VirtualFS.root = payload.root;
                try { VirtualFS.ensureHome(); } catch (e) {}
                VirtualFS.trash = Array.isArray(payload.trash) ? payload.trash : [];
                await BerkeDB.set(VirtualFS._k('vfs_root'), VirtualFS.root);
                await BerkeDB.set(VirtualFS._k('vfs_trash'), VirtualFS.trash);
                await this._restoreExtras(payload.extras);
                return { ok: true, exportedAt: payload.exportedAt || null };
            }
        };
