
        const FileVersioning = {
            MAX_VERSIONS: 30,
            MAX_CONTENT_SIZE: 300000,
            _cache: {},
            _hooked: false,

            _pathKey: function(filename) {
                return VirtualFS.getPathString() + '\\' + filename;
            },
            _dbKey: function(pathKey) {
                return (typeof SystemUsers !== 'undefined' ? SystemUsers.prefix() : '') + 'fver_' + pathKey;
            },

            init: function() {
                this._hookVFS();
            },

            _hookVFS: function() {
                if (this._hooked || typeof VirtualFS === 'undefined') return;
                this._hooked = true;

                const originalWrite = VirtualFS.writeFile.bind(VirtualFS);
                VirtualFS.writeFile = (name, content) => {
                    const dir = VirtualFS.getCurrentDir();
                    const prevContent = (dir && dir.children[name] && dir.children[name].type === 'file')
                        ? dir.children[name].content : null;
                    const ok = originalWrite(name, content);
                    if (ok && prevContent !== null && prevContent !== content) {
                        this._recordVersion(name, prevContent);
                    }
                    return ok;
                };

                const originalCreate = VirtualFS.createFile.bind(VirtualFS);
                VirtualFS.createFile = (name, content = '') => {
                    const ok = originalCreate(name, content);
                    if (ok) {
                        this._recordVersion(name, content, true);
                    }
                    return ok;
                };
            },

            _recordVersion: function(filename, prevContent, isCreation = false) {
                if (typeof prevContent !== 'string' || prevContent.length > this.MAX_CONTENT_SIZE) return;
                const pathKey = this._pathKey(filename);
                const dbKey = this._dbKey(pathKey);

                const list = this._cache[pathKey] || [];
                list.push({ content: prevContent, ts: new Date().toISOString(), initial: isCreation });
                if (list.length > this.MAX_VERSIONS) list.shift();
                this._cache[pathKey] = list;

                BerkeDB.set(dbKey, list).catch(() => {});
            },

            _load: async function(filename) {
                const pathKey = this._pathKey(filename);
                if (this._cache[pathKey]) return this._cache[pathKey];
                const stored = await BerkeDB.get(this._dbKey(pathKey));
                this._cache[pathKey] = stored || [];
                return this._cache[pathKey];
            },

            hasHistory: function(filename) {
                const pathKey = this._pathKey(filename);
                return true;
            },

            showHistory: async function(filename) {
                const versions = await this._load(filename);
                const currentContent = VirtualFS.readFile(filename) || '';

                let overlay = document.getElementById('fileversion-modal');
                if (!overlay) {
                    overlay = document.createElement('div');
                    overlay.id = 'fileversion-modal';
                    document.body.appendChild(overlay);
                }
                overlay.classList.add('active');

                const rows = versions.slice().reverse().map((v, idxRev) => {
                    const realIdx = versions.length - 1 - idxRev;
                    const dt = new Date(v.ts);
                    const label = dt.toLocaleString('tr-TR');
                    return `<div class="fv-row" data-idx="${realIdx}" onclick="FileVersioning._selectVersion('${Security.jsArg(filename)}', ${realIdx})">
                        <span class="fv-dot">${v.initial ? '🌱' : '🕓'}</span>
                        <span class="fv-label">${v.initial ? t('fileversion.initial', 'İlk oluşturma') : t('fileversion.version', 'Sürüm')}</span>
                        <span class="fv-time">${label}</span>
                    </div>`;
                }).join('');

                overlay.innerHTML = `
                    <div class="fv-box glass">
                        <div class="fv-header">
                            <div class="fv-title">🕓 ${t('fileversion.title', 'Sürüm Geçmişi')} — ${Security.escapeHtml(filename)}</div>
                            <button class="fv-close" onclick="FileVersioning.close()">✕</button>
                        </div>
                        <div class="fv-body">
                            <div class="fv-list">
                                <div class="fv-row fv-row-current active" data-idx="current" onclick="FileVersioning._selectVersion('${Security.jsArg(filename)}', 'current')">
                                    <span class="fv-dot">●</span>
                                    <span class="fv-label">${t('fileversion.current', 'Mevcut sürüm')}</span>
                                    <span class="fv-time">${t('fileversion.now', 'şimdi')}</span>
                                </div>
                                ${rows || `<div class="fv-empty">${t('fileversion.no_history', 'Bu dosya için henüz kayıtlı geçmiş yok. Dosyayı kaydettikçe burada birikecek.')}</div>`}
                            </div>
                            <div class="fv-diff" id="fv-diff-pane">
                                <div class="fv-empty">${t('fileversion.pick_hint', '← Karşılaştırmak için bir sürüm seçin')}</div>
                            </div>
                        </div>
                        <div class="fv-footer">
                            <button id="fv-restore-btn" class="fv-restore-btn" style="display:none;" onclick="FileVersioning._restore('${Security.jsArg(filename)}')">↩️ ${t('fileversion.restore', 'Bu Sürümü Geri Yükle')}</button>
                        </div>
                    </div>
                `;

                this._filename = filename;
                this._versions = versions;
                this._currentContent = currentContent;
                this._selectedIdx = null;
            },

            close: function() {
                const overlay = document.getElementById('fileversion-modal');
                if (overlay) overlay.classList.remove('active');
            },

            _selectVersion: function(filename, idx) {
                document.querySelectorAll('#fileversion-modal .fv-row').forEach(r => r.classList.remove('active'));
                const row = document.querySelector(`#fileversion-modal .fv-row[data-idx="${idx}"]`);
                if (row) row.classList.add('active');

                const pane = document.getElementById('fv-diff-pane');
                const restoreBtn = document.getElementById('fv-restore-btn');

                if (idx === 'current') {
                    pane.innerHTML = `<pre class="fv-plain">${Security.escapeHtml(this._currentContent)}</pre>`;
                    restoreBtn.style.display = 'none';
                    this._selectedIdx = null;
                    return;
                }

                const version = this._versions[idx];
                if (!version) return;
                this._selectedIdx = idx;
                pane.innerHTML = this._renderDiff(version.content, this._currentContent);
                restoreBtn.style.display = 'inline-block';
            },

            _restore: function(filename) {
                if (this._selectedIdx === null || this._selectedIdx === undefined) return;
                const version = this._versions[this._selectedIdx];
                if (!version) return;
                if (typeof VirtualFS !== 'undefined') {
                    VirtualFS.writeFile(filename, version.content);
                }
                if (typeof showNotification === 'function') {
                    showNotification(t('fileversion.restored_title', '↩️ Sürüm Geri Yüklendi'), t('fileversion.restored_desc', null, {name: filename}) || (filename + ' eski sürümüne döndürüldü.'), '↩️', true);
                }
                document.dispatchEvent(new CustomEvent('fileversion:restored', { detail: { filename } }));
                this.close();
            },

            _renderDiff: function(oldText, newText) {
                const oldLines = oldText.split('\n');
                const newLines = newText.split('\n');
                const n = oldLines.length, m = newLines.length;

                const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
                for (let i = n - 1; i >= 0; i--) {
                    for (let j = m - 1; j >= 0; j--) {
                        dp[i][j] = oldLines[i] === newLines[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
                    }
                }

                let i = 0, j = 0;
                const out = [];
                while (i < n && j < m) {
                    if (oldLines[i] === newLines[j]) {
                        out.push({ t: ' ', text: oldLines[i] });
                        i++; j++;
                    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
                        out.push({ t: '-', text: oldLines[i] });
                        i++;
                    } else {
                        out.push({ t: '+', text: newLines[j] });
                        j++;
                    }
                }
                while (i < n) { out.push({ t: '-', text: oldLines[i] }); i++; }
                while (j < m) { out.push({ t: '+', text: newLines[j] }); j++; }

                const lines = out.map(l => {
                    const cls = l.t === '+' ? 'fv-add' : (l.t === '-' ? 'fv-del' : 'fv-ctx');
                    return `<div class="fv-diff-line ${cls}"><span class="fv-diff-sign">${l.t}</span>${Security.escapeHtml(l.text) || '&nbsp;'}</div>`;
                }).join('');

                return `<div class="fv-diff-inner">${lines}</div>`;
            }
        };

        window.FileVersioning = FileVersioning;
