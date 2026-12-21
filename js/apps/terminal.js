const TerminalSafeMath = {
    FN: { sqrt: Math.sqrt, abs: Math.abs, sin: Math.sin, cos: Math.cos, tan: Math.tan, log: Math.log10, ln: Math.log, round: Math.round, floor: Math.floor, ceil: Math.ceil, exp: Math.exp, min: Math.min, max: Math.max },
    CONST: { pi: Math.PI, e: Math.E },
    run: function(src) {
        const text = String(src).replace(/×/g, '*').replace(/÷/g, '/').replace(/\^/g, '**');
        if (text.length > 200) throw new Error('too long');
        const toks = text.match(/\d+\.?\d*(?:e[+-]?\d+)?|\.\d+|\*\*|[A-Za-z_]+|[-+*\/%(),]|\S/g) || [];
        let i = 0;
        const peek = () => toks[i];
        const take = () => toks[i++];
        const fail = () => { throw new Error('invalid'); };
        const primary = () => {
            const t = take();
            if (t === undefined) fail();
            if (/^(\d|\.\d)/.test(t)) return parseFloat(t);
            if (t === '(') { const v = sum(); if (take() !== ')') fail(); return v; }
            if (t === '-') return -power();
            if (t === '+') return power();
            if (/^[A-Za-z_]+$/.test(t)) {
                const k = t.toLowerCase();
                if (Object.prototype.hasOwnProperty.call(this.CONST, k)) return this.CONST[k];
                if (Object.prototype.hasOwnProperty.call(this.FN, k)) {
                    if (take() !== '(') fail();
                    const args = [];
                    if (peek() !== ')') { args.push(sum()); while (peek() === ',') { take(); args.push(sum()); } }
                    if (take() !== ')') fail();
                    return this.FN[k].apply(null, args);
                }
            }
            return fail();
        };
        const unary = () => primary();
        const power = () => { const b = unary(); if (peek() === '**') { take(); return Math.pow(b, power()); } return b; };
        const prod = () => { let v = power(); while (peek() === '*' || peek() === '/' || peek() === '%') { const o = take(); const r = power(); v = o === '*' ? v * r : o === '/' ? v / r : v % r; } return v; };
        const sum = () => { let v = prod(); while (peek() === '+' || peek() === '-') { const o = take(); const r = prod(); v = o === '+' ? v + r : v - r; } return v; };
        const out = sum();
        if (i < toks.length || typeof out !== 'number' || isNaN(out)) fail();
        return out;
    }
};


        const RealHW = {
            fmtBytes: function(b) {
                if (b === null || b === undefined || isNaN(b)) return 'n/a';
                const u = ['B', 'KB', 'MB', 'GB', 'TB']; let i = 0, v = Number(b);
                while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
                return (v >= 100 || i === 0 ? v.toFixed(0) : v.toFixed(1)) + ' ' + u[i];
            },
            collect: async function() {
                const nav = navigator, o = {};
                o.cores = nav.hardwareConcurrency || null;
                o.devMem = nav.deviceMemory || null;
                const pm = performance && performance.memory;
                o.heap = pm ? { used: pm.usedJSHeapSize, total: pm.totalJSHeapSize, limit: pm.jsHeapSizeLimit } : null;
                try { o.gpu = (typeof detectRealGPU === 'function') ? detectRealGPU(90) : null; } catch (e) { o.gpu = null; }
                o.platform = (nav.userAgentData && nav.userAgentData.platform) || nav.platform || null;
                o.screen = (screen && screen.width) ? `${screen.width}x${screen.height} @${window.devicePixelRatio || 1}x` : null;
                o.storage = null;
                try { if (nav.storage && nav.storage.estimate) { const e = await nav.storage.estimate(); o.storage = { usage: e.usage, quota: e.quota }; } } catch (e) {}
                o.battery = null;
                try { if (nav.getBattery) { const b = await nav.getBattery(); o.battery = { level: Math.round(b.level * 100), charging: b.charging }; } } catch (e) {}
                const c = nav.connection || nav.mozConnection || nav.webkitConnection;
                o.conn = c ? { type: c.effectiveType || null, downlink: c.downlink || null, rtt: c.rtt || null, saveData: !!c.saveData } : null;
                o.online = nav.onLine;
                return o;
            },
            neofetchLines: function(d) {
                const L = {};
                L.cpu = d.cores ? `${d.cores} logical cores${d.platform ? ' (' + d.platform + ')' : ''}` : 'n/a (browser does not expose it)';
                L.gpu = d.gpu || 'n/a (browser hides GPU name)';
                const mem = [];
                if (d.devMem) mem.push(`RAM ≥ ${d.devMem} GB (browser caps at 8)`);
                if (d.heap) mem.push(`JS heap ${this.fmtBytes(d.heap.used)} / ${this.fmtBytes(d.heap.limit)}`);
                L.mem = mem.length ? mem.join(' · ') : 'n/a (browser does not expose it)';
                L.memPct = d.heap ? Math.round(d.heap.used / d.heap.limit * 100) : null;
                L.disk = d.storage ? `${this.fmtBytes(d.storage.usage)} used of ${this.fmtBytes(d.storage.quota)} (browser storage)` : 'n/a';
                L.diskPct = d.storage && d.storage.quota ? Math.round(d.storage.usage / d.storage.quota * 100) : null;
                L.net = (d.online ? 'Online' : 'Offline') + (d.conn && d.conn.type ? ` (${d.conn.type}${d.conn.downlink ? ', ~' + d.conn.downlink + ' Mbps' : ''})` : '');
                return L;
            },
            pingOnce: function(host, timeoutMs) {
                return new Promise(resolve => {
                    const img = new Image();
                    const t0 = performance.now();
                    let done = false;
                    const fin = (ok) => { if (done) return; done = true; clearTimeout(tm); img.onload = img.onerror = null; resolve({ ok, ms: performance.now() - t0 }); };
                    const tm = setTimeout(() => fin(false), timeoutMs || 4000);
                    img.onload = () => fin(true);
                    img.onerror = () => fin(performance.now() - t0 > 4);
                    img.src = 'https://' + host + '/favicon.ico?_=' + Date.now() + Math.random().toString(36).slice(2, 6);
                });
            }
        };

        const TerminalStyle = {
            LOGO: 'assets/icons/logo-blue.webp',
            RAINBOW: ['#ff6b81', '#ffb86c', '#ffd866', '#5af78e', '#5ee7ff', '#5b9dff', '#b794ff', '#ff7ac6'],
            CAT_COLORS: ['#5ee7ff', '#b794ff', '#ff7ac6', '#5af78e', '#ffd866', '#ffb86c', '#5b9dff', '#ff6b81'],

            esc: function(s) { return Security.escapeHtml(s); },
            ico: function(name, size) {
                return (typeof TerminalIcons !== 'undefined') ? TerminalIcons.icon(name, size || 13) : '';
            },
            decorate: function(html) {
                return (typeof TerminalIcons !== 'undefined') ? TerminalIcons.decorate(html) : html;
            },
            span: function(cls, raw) { return `<span class="${cls}">${this.esc(raw)}</span>`; },

            shortPath: function() {
                try {
                    const p = VirtualFS.getPathString();
                    const home = 'C:\\BerkeOS\\Kullanıcılar\\' + VirtualFS.homeName();
                    if (p === home) return '~';
                    if (p.startsWith(home + '\\')) return '~' + p.slice(home.length);
                    return p;
                } catch (e) { return VirtualFS.getPathString(); }
            },

            timeStr: function() {
                try { return new Date().toLocaleTimeString('tr-TR', { hour12: false }); }
                catch (e) { return new Date().toTimeString().slice(0, 8); }
            },

            promptHtml: function(withClock) {
                const user = SystemUsers.displayName(BerkeOS.store.user);
                const isRoot = (typeof BerkeAI !== 'undefined' && BerkeAI.mode === 'root');
                const segs = [
                    `<span class="tp-seg tp-logo" style="z-index:5"><img src="${this.LOGO}" alt=""></span>`,
                    `<span class="tp-seg tp-user" style="z-index:4">${this.ico('user', 12)}${this.esc(user)}</span>`
                ];
                if (isRoot) segs.push(`<span class="tp-seg tp-root" style="z-index:3">${this.ico('lock', 12)}root</span>`);
                segs.push(`<span class="tp-seg tp-path tp-end" style="z-index:2">${this.ico('folder', 12)}${this.esc(this.shortPath())}</span>`);
                const clock = withClock
                    ? `<span class="tp-time">${this.ico('check', 12)}<span class="tp-clock">${this.timeStr()}</span></span>` : '';
                return `<div class="tp">${segs.join('')}${clock}</div>`;
            },

            highlightInput: function(raw) {
                const known = (w) => {
                    const c = w.toLowerCase();
                    return !!(BerkeCMD.commands[c] || BerkeCMD.aliases[c]);
                };
                let expectCmd = true, out = '';
                const re = /(\s+)|("[^"]*"|'[^']*')|(\|\||[|;>&]+)|([^\s|;>&"']+)/g;
                let m;
                while ((m = re.exec(raw)) !== null) {
                    if (m[1]) { out += this.esc(m[1]); continue; }
                    if (m[2]) { out += this.span('hl-str', m[2]); expectCmd = false; continue; }
                    if (m[3]) { out += this.span('hl-op', m[3]); expectCmd = true; continue; }
                    const w = m[4];
                    if (expectCmd) {
                        out += this.span(known(w) ? 'hl-cmd' : 'hl-bad', w);
                        expectCmd = false;
                    } else if (/^(--?[A-Za-z][\w-]*|\/[A-Za-z])$/.test(w)) {
                        out += this.span('hl-flag', w);
                    } else {
                        out += this.span('hl-arg', w);
                    }
                }
                return out;
            },

            ICO_COLORS: { '✅': '#5af78e', '❌': '#ff6b81', '⚠': '#ffd866', '📂': '#ffd866', '📁': '#ffd866',
                          '📄': '#5ee7ff', 'ℹ': '#5b9dff', '🚀': '#ff7ac6', '💡': '#ffd866', '📚': '#b794ff',
                          '📊': '#5af78e', '🔍': '#5ee7ff', '⚡': '#ffd866', '🔒': '#ff6b81', '🔑': '#ffb86c' },

            _tokens: /(^|[\s(\[])(['"])([^'"\n]{1,48})\2|(\b[A-Za-z]:\\[^\s]*)|(\[\d+\])|(\b\d+(?:[.,]\d+)?(?:\s?(?:GB|MB|KB|TB|ms|MHz|GHz|%))?(?![\w]))|(\b[\w.\-]+\.(?:js|json|txt|html?|css|md|bko|berke|py|png|jpe?g|webp|svg|gif|mp[34]|pdf|zip|csv|log)\b)|(\b(?:ONLINE|OK|DONE|SUCCESS|ENABLED|RUNNING|ACTIVE)\b)|(\b(?:OFFLINE|FAILED|ERROR|DISABLED|STOPPED|DENIED)\b)|(\s)(--?[a-z][\w-]*)\b/g,

            colorizeRest: function(raw, typed) {
                let out = '', last = 0, m;
                this._tokens.lastIndex = 0;
                while ((m = this._tokens.exec(raw)) !== null) {
                    out += this.esc(raw.slice(last, m.index));
                    last = m.index + m[0].length;
                    if (m[2]) {
                        out += this.esc(m[1]) + this.span(typed ? 't-hl' : 'c-str', m[2] + m[3] + m[2]);
                    } else if (m[4]) out += this.span(typed ? 't-hl' : 'c-path', m[4]);
                    else if (typed) out += this.esc(m[0]);
                    else if (m[5]) out += this.span('c-job', m[5]);
                    else if (m[6]) out += this.span('c-num', m[6]);
                    else if (m[7]) out += this.span('c-file', m[7]);
                    else if (m[8]) out += this.span('c-ok', m[8]);
                    else if (m[9]) out += this.span('c-bad', m[9]);
                    else if (m[10] !== undefined) out += this.esc(m[10]) + this.span('c-flag', m[11]);
                    else out += this.esc(m[0]);
                }
                return out + this.esc(raw.slice(last));
            },

            colorizeLine: function(raw, typed) {
                if (raw === '') return '';
                if (/^\s*[═─━=\-_*~]{4,}\s*$/.test(raw)) return this.span('c-rule', raw);
                let lead = '', body = raw;
                const em = raw.match(/^(\s*)((?:\p{Extended_Pictographic}\uFE0F?|[✓✗])\s?)/u);
                if (em) {
                    const first = Array.from(em[2])[0].replace(/\uFE0F/g, '');
                    const col = this.ICO_COLORS[first];
                    lead = this.esc(em[1]) + (typed || !col
                        ? this.esc(em[2])
                        : `<span class="c-ico" style="color:${col}">${this.esc(em[2])}</span>`);
                    body = raw.slice(em[0].length);
                }
                if (!typed && /^[A-ZÇĞİÖŞÜ0-9][A-ZÇĞİÖŞÜ0-9 \-&/().:+]{4,}$/.test(body) && !/[a-zçğıöşü]/.test(body)) {
                    return lead + this.span('c-head', body);
                }
                let boxPrefix = '';
                const bm = body.match(/^([\s┌└│├┐┘┬┴┼─═║╔╗╚╝╠╣]+)/);
                if (bm && /[┌└│├─═║╔╗╚╝]/.test(bm[1])) {
                    boxPrefix = this.span('c-box', bm[1]);
                    body = body.slice(bm[1].length);
                }
                if (!typed) {
                    const km = body.match(/^([A-Za-zÇĞİÖŞÜçğıöşü][\w .\-\/]{0,24}?)(\s*:\s+)(.+)$/);
                    if (km) {
                        return lead + boxPrefix + this.span('c-key', km[1]) + this.span('c-colon', km[2]) + this.colorizeRest(km[3], false);
                    }
                }
                return lead + boxPrefix + this.colorizeRest(body, typed);
            },

            colorize: function(text, type) {
                const typed = !!type;
                return String(text).split('\n').map(l => this.colorizeLine(l, typed)).join('\n');
            },

            bannerHtml: function() {
                const user = SystemUsers.displayName(BerkeOS.store.user);
                const kbd = (cmd, color, text) =>
                    `<span class="t-tip"><span class="t-kbd" style="color:${color};border-color:${color}55">${this.esc(cmd)}</span>${this.esc(text)}</span>`;
                const pal = this.RAINBOW.map(c => `<i style="background:${c}"></i>`).join('');
                return `
                <div class="t-banner">
                    <div class="t-logo-wrap"><img class="t-logo" src="${this.LOGO}" alt="BerkeOS"></div>
                    <div class="t-banner-info">
                        <div class="t-title"><span class="t-grad">BerkeOS</span><span class="t-title-sub">Terminal</span><span class="t-badge">v7 Ultimate</span></div>
                        <div class="t-tagline">${this.esc(L('Tekrar hoş geldin', 'Welcome back', 'Willkommen zurück', 'Bon retour'))}, ${this.esc(user)} · build ${this.esc(CONFIG.build)} · ${this.esc(L('BerkeCMD kabuğu', 'BerkeCMD shell', 'BerkeCMD-Shell', 'shell BerkeCMD'))}</div>
                        <div class="t-tips">
                            ${kbd('help', '#5af78e', L('tüm komutları listele', 'list all commands', 'alle Befehle auflisten', 'lister toutes les commandes'))}
                            ${kbd('neofetch', '#5ee7ff', L('sistem bilgisi', 'system info', 'Systeminfos', 'infos système'))}
                            ${kbd('ai <' + L('soru', 'question', 'Frage', 'question') + '>', '#ff7ac6', L('BerkeAI ile sohbet et', 'chat with BerkeAI', 'mit BerkeAI chatten', 'discuter avec BerkeAI'))}
                            ${kbd('Tab', '#ffd866', L('otomatik tamamla', 'autocomplete', 'automatisch vervollständigen', 'saisie semi-automatique'))}
                            ${kbd('↑ ↓', '#b794ff', L('geçmiş', 'history', 'Verlauf', 'historique'))}
                        </div>
                        <div class="t-tagline" style="margin-top:8px">${this.ico('bulb', 13)} ${this.esc(L('Yapay zekâ komutlarını açmak için Ayarlar\'dan API anahtarını ekle.', 'Add your API key from Settings to enable AI commands.', 'Füge in den Einstellungen deinen API-Schlüssel hinzu, um KI-Befehle zu aktivieren.', 'Ajoutez votre clé API dans les Paramètres pour activer les commandes IA.'))}</div>
                        <div class="t-palette">${pal}</div>
                    </div>
                </div>`;
            },

            neofetchHtml: function(d) {
                d = d || {};
                const user = SystemUsers.displayName(BerkeOS.store.user);
                const row = (icon, key, val, color, bar) =>
                    `<div class="t-nf-row"><b style="--k:${color}">${this.ico(icon, 13)}${this.esc(key)}</b><span>${this.esc(val)}${bar !== undefined && bar !== null ? `<span class="t-bar"><i style="width:${Math.max(2, Math.min(100, bar))}%"></i></span>` : ''}</span></div>`;
                const L = RealHW.neofetchLines(d);
                const pal = this.RAINBOW.map(c => `<i style="background:${c}"></i>`).join('');
                return `
                <div class="t-card t-nf">
                    <div class="t-nf-logo"><img src="${this.LOGO}" alt=""></div>
                    <div class="t-nf-info">
                        <div class="t-nf-who"><span class="u">${this.esc(user)}</span><span class="a">@</span><span class="h">BerkeOS</span></div>
                        <div class="t-nf-sep"></div>
                        ${row('monitor', 'OS', 'BerkeOS v7 Ultimate', '#5ee7ff')}
                        ${row('cpu', 'Kernel', 'BerkeOS-Kernel (Build ' + CONFIG.build + ')', '#5b9dff')}
                        ${row('timer', 'Uptime', getBerkeOSUptime(), '#b794ff')}
                        ${row('terminal', 'Shell', 'BerkeCMD', '#ff7ac6')}
                        ${row('cpu', 'CPU', L.cpu, '#ffb86c')}
                        ${row('monitor', 'GPU', L.gpu, '#ffd866')}
                        ${row('chart', 'Memory', L.mem, '#5af78e', L.memPct)}
                        ${row('disk', 'Disk', L.disk, '#ff6b81', L.diskPct)}
                        ${row('wifi', 'Network', L.net, '#5ee7ff')}
                        <div class="t-nf-pal">${pal}</div>
                    </div>
                </div>`;
            },

            helpHtml: function(categories, total) {
                const box = (t) => `<span class="c-box">${this.esc(t)}</span>`;
                let out = `<span class="c-head">${this.esc('BERKEOS COMMANDS')}</span>\n${box('═'.repeat(50))}\n\n`;
                Object.entries(categories).forEach(([cat, cmds], i) => {
                    const col = this.CAT_COLORS[i % this.CAT_COLORS.length];
                    out += `${box('┌── ')}<span style="color:${col};font-weight:800">${this.esc(cat)}</span>${box(' ──')}\n`;
                    cmds.forEach(c => {
                        out += `${box('│')}  <span style="color:${col};font-weight:700">${this.esc(c.cmd.padEnd(15))}</span>${box(' → ')}<span class="t-help-desc">${this.esc(c.desc)}</span>\n`;
                    });
                    out += `${box('└' + '─'.repeat(37))}\n\n`;
                });
                out += `<span class="c-ico" style="color:#5af78e">${this.esc('📝')}</span> Total <span class="c-num">${total}</span> commands · <span class="c-str">help &lt;command&gt;</span> for details`;
                return `<div class="t-help-pre">${out}</div>`;
            },

            manHtml: function(name, spec) {
                return `<div class="t-card t-man">
                    <div class="t-man-name">${this.esc(name.toUpperCase())}</div>
                    <div class="t-man-desc">${this.esc(spec.desc)}</div>
                    <div class="t-man-row"><i>Usage</i><code>${this.esc(spec.usage)}</code></div>
                    <div class="t-man-row"><i>Category</i><span style="color:var(--t-purple)">${this.esc(spec.category)}</span></div></div>`;
            },

            dirHtml: function(path, items, long) {
                const head = `<div class="t-dir-head">${this.ico('folderOpen', 14)}${this.esc(path)}</div>`;
                const row = (it) => {
                    const folder = it.type === 'folder';
                    const icon = this.ico(folder ? 'folder' : 'file', 14);
                    const name = `<span class="${folder ? 't-dir-folder' : 't-dir-file'}">${icon} ${this.esc(it.name)}</span>`;
                    return `<tr><td>${name}</td><td class="t-dir-size">${this.esc(it.size)}</td>${long ? `<td class="t-dir-type">${this.esc(it.type)}</td>` : ''}</tr>`;
                };
                const thead = `<tr><th>Name</th><th>Size</th>${long ? '<th>Type</th>' : ''}</tr>`;
                const folders = items.filter(i => i.type === 'folder').length;
                return `<div class="t-card">${head}<table class="t-dir-table">${thead}${items.map(row).join('')}</table>
                    <div class="t-dir-foot"><b>${items.length}</b> item(s) · ${folders} folder(s) · ${items.length - folders} file(s)</div></div>`;
            }
        };

        function setupTerminal(win) {
            const body = win.querySelector('.window-body');
            body.innerHTML = `
                <div class="terminal-body">
                    <div class="terminal-output" id="terminal-output"></div>
                    <div class="terminal-input-line">
                        <div class="terminal-prompt" id="terminal-prompt"></div>
                        <div class="t-inputrow">
                            <span class="t-chev">❯</span>
                            <input type="text" class="terminal-input" id="terminal-input"
                                   placeholder="Type a command..." autofocus
                                   autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"
                                   onkeydown="handleTerminalKey(event)">
                        </div>
                    </div>
                    <div class="terminal-footer">
                        <span class="terminal-status">Online</span>
                        <span class="terminal-user">${TerminalStyle.ico('user', 13)} ${Security.escapeHtml(SystemUsers.displayName(BerkeOS.store.user))}</span>
                        <span class="terminal-dir">${TerminalStyle.ico('folder', 13)} ${Security.escapeHtml(VirtualFS.getPathString())}</span>
                    </div>
                </div>
            `;

            BerkeCMD.currentDir = VirtualFS.getPathString();
            BerkeCMD.updatePrompt();
            BerkeCMD.printHtml(TerminalStyle.bannerHtml(), '', true);

            const outEl = body.querySelector('.terminal-output');
            if (outEl) outEl.addEventListener('mouseup', () => {
                const sel = window.getSelection && window.getSelection().toString();
                if (!sel) { const i = document.getElementById('terminal-input'); if (i) i.focus(); }
            });

            const tick = setInterval(() => {
                const clk = document.querySelector('.terminal-input-line .tp-clock');
                if (!clk) { if (!document.getElementById('terminal-input')) clearInterval(tick); return; }
                clk.textContent = TerminalStyle.timeStr();
            }, 1000);

            setTimeout(() => {
                const input = document.getElementById('terminal-input');
                if (input) input.focus();
            }, 100);
        }

        const BerkeCMD = {
            currentDir: VirtualFS.getPathString(),
            history: [],
            historyIndex: -1,
            prompt: 'BerkeOS>',
            captureBuffer: null,
            aliases: {
                'ls': 'dir',
                'cat': 'type',
                'rm': 'del',
                'cls': 'clear',
                'pwd': 'cd',
                'll': 'dir /l'
            },

            env: { PATH: 'C:\\BerkeOS\\bin', USER: (typeof BerkeOS !== 'undefined' ? BerkeOS.store.user : 'user') },
            _secretEnvKeys: ['API_KEY', 'APIKEY', 'TOKEN', 'SECRET', 'PASSWORD'],
            jobs: [],
            _jobSeq: 0,
            _activeCancel: null,

            _globToRegex: function(pattern) {
                const esc = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&');
                const reStr = '^' + esc.replace(/\*/g, '.*').replace(/\?/g, '.') + '$';
                return new RegExp(reStr, 'i');
            },
            _isWildcard: function(s) {
                return typeof s === 'string' && (s.includes('*') || s.includes('?'));
            },
            expandWildcard: function(pattern) {
                if (!this._isWildcard(pattern)) return [pattern];
                let scanDir = null;
                let namePattern = pattern;
                if (pattern.includes('/')) {
                    const idx = pattern.lastIndexOf('/');
                    scanDir = pattern.slice(0, idx);
                    namePattern = pattern.slice(idx + 1) || '*';
                }
                let items;
                if (scanDir) {
                    const dirNode = VirtualFS.getDirByPath ? null : null;
                    const cur = VirtualFS.getCurrentDir();
                    const sub = cur && cur.children && cur.children[scanDir];
                    if (!sub || sub.type !== 'folder') return [];
                    items = Object.entries(sub.children || {}).map(([name, data]) => ({ name, type: data.type }));
                } else {
                    items = VirtualFS.listDir();
                }
                const re = this._globToRegex(namePattern);
                const matches = items.filter(it => re.test(it.name)).map(it => scanDir ? `${scanDir}/${it.name}` : it.name);
                return matches;
            },

            _confirmDestructive: async function(message, targets) {
                if (typeof osDialog !== 'function') return true;
                const choice = await osDialog({
                    icon: '⚠️',
                    title: 'Confirmation Required',
                    message: message,
                    lines: targets.slice(0, 20),
                    buttons: [
                        { label: 'Cancel', value: 'deny' },
                        { label: 'Confirm', value: 'allow', variant: 'danger' }
                    ],
                    cancelValue: 'deny'
                });
                return choice === 'allow';
            },

            commands: {
                help: { desc: 'Lists all commands', usage: 'help [command]', category: 'System' },
                clear: { desc: 'Clears the screen', usage: 'clear', category: 'System' },
                exit: { desc: 'Closes the terminal', usage: 'exit', category: 'System' },
                systeminfo: { desc: 'System information', usage: 'systeminfo', category: 'System' },
                date: { desc: 'Date and time', usage: 'date', category: 'System' },
                whoami: { desc: 'User information', usage: 'whoami', category: 'System' },
                version: { desc: 'Version information', usage: 'version', category: 'System' },
                uptime: { desc: 'Uptime', usage: 'uptime', category: 'System' },
                dir: { desc: 'Lists files', usage: 'dir [path]', category: 'File' },
                cd: { desc: 'Changes directory', usage: 'cd [path]', category: 'File' },
                mkdir: { desc: 'Creates a folder', usage: 'mkdir [name]', category: 'File' },
                rmdir: { desc: 'Deletes a folder', usage: 'rmdir [name]', category: 'File' },
                del: { desc: 'Deletes a file', usage: 'del [file]', category: 'File' },
                type: { desc: 'Shows file contents', usage: 'type [file]', category: 'File' },
                echo: { desc: 'Prints text', usage: 'echo [text]', category: 'File' },
                find: { desc: 'Searches for a file', usage: 'find [name]', category: 'File' },
                tree: { desc: 'Folder tree', usage: 'tree', category: 'File' },
                size: { desc: 'Shows size', usage: 'size [file]', category: 'File' },
                copy: { desc: 'Copies a file', usage: 'copy [source] [target]', category: 'File' },
                move: { desc: 'Moves a file', usage: 'move [source] [target]', category: 'File' },
                touch: { desc: 'Creates a file', usage: 'touch [file]', category: 'File' },
                head: { desc: 'Shows start of a file', usage: 'head [file]', category: 'File' },
                tail: { desc: 'Shows end of a file', usage: 'tail [file]', category: 'File' },
                grep: { desc: 'Searches text', usage: 'grep [text] [file]', category: 'File' },
                stat: { desc: 'File information', usage: 'stat [file]', category: 'File' },
                apps: { desc: 'Lists applications', usage: 'apps', category: 'Application' },
                start: { desc: 'Starts an application', usage: 'start [app]', category: 'Application' },
                kill: { desc: 'Closes an application', usage: 'kill [app]', category: 'Application' },
                tasklist: { desc: 'Running processes', usage: 'tasklist', category: 'Application' },
                taskkill: { desc: 'Terminates a process', usage: 'taskkill [pid|name]', category: 'Application' },
                ai: { desc: 'Chat with BerkeAI', usage: 'ai [question]', category: 'AI' },
                aimode: { desc: 'Switches AI mode', usage: 'aimode [root|user]', category: 'AI' },
                aistatus: { desc: 'AI status', usage: 'aistatus', category: 'AI' },
                google: { desc: 'Google search', usage: 'google [query]', category: 'AI' },
                dw: { desc: 'BerkeDW market', usage: 'dw [list|install|uninstall|search|info]', category: 'BerkeDW' },
                cpu: { desc: 'CPU information', usage: 'cpu', category: 'Hardware' },
                ram: { desc: 'RAM information', usage: 'ram', category: 'Hardware' },
                disk: { desc: 'Disk information', usage: 'disk', category: 'Hardware' },
                gpu: { desc: 'GPU information', usage: 'gpu', category: 'Hardware' },
                hardware: { desc: 'Hardware information', usage: 'hardware', category: 'Hardware' },
                battery: { desc: 'Battery status', usage: 'battery', category: 'Hardware' },
                ping: { desc: 'Network test', usage: 'ping [address]', category: 'Network' },
                ipconfig: { desc: 'Network configuration', usage: 'ipconfig', category: 'Network' },
                theme: { desc: 'Changes theme', usage: 'theme [list|set] [theme]', category: 'Personalization' },
                weather: { desc: 'Weather', usage: 'weather [city]', category: 'Other' },
                calc: { desc: 'Calculator', usage: 'calc [operation]', category: 'Other' },
                notepad: { desc: 'Opens Notepad', usage: 'notepad', category: 'Other' },
                explorer: { desc: 'Opens File Explorer', usage: 'explorer', category: 'Other' },
                settings: { desc: 'Opens Settings', usage: 'settings', category: 'Other' },
                music: { desc: 'Opens Music Player', usage: 'music', category: 'Other' },
                info: { desc: 'About the system', usage: 'info', category: 'Other' },
                joke: { desc: t('terminal.joke_desc', 'Plays a harmless prank on the screen (50 BerkeCoin)', { cost: BerkeCoin.JOKE_COST }), usage: 'joke [list|stop|name]', category: 'Other' },
                fortune: { desc: 'Random saying', usage: 'fortune', category: 'Other' },
                history: { desc: 'Command history', usage: 'history', category: 'Other' },
                alias: { desc: 'Manage aliases', usage: 'alias [name] [command]', category: 'Other' },
                root: { desc: 'Switches to root mode', usage: 'root [password]', category: 'System' },
                unroot: { desc: 'Switches to user mode', usage: 'unroot', category: 'System' },
                rootstatus: { desc: 'Shows root status', usage: 'rootstatus', category: 'System' },
                sudo: { desc: 'Runs a command as root', usage: 'sudo [command]', category: 'System' },
                restore: { desc: 'Repairs corrupted system files (requires root)', usage: 'restore', category: 'System' },
                factoryreset: { desc: "Resets BerkeOS to factory settings (ALL data will be deleted)", usage: 'factoryreset', category: 'System' },
                'ascii': { desc: 'RGB ASCII video (BerkeOS file or pick from PC)', usage: 'ascii [video.mp4]', category: 'Easter Egg' },
                'play-ascii': { desc: 'Alias of ascii', usage: 'play-ascii [video.mp4]', category: 'Easter Egg' },
                'stop-ascii': { desc: 'Stops ASCII playback', usage: 'stop-ascii', category: 'Easter Egg' },
                matrix: { desc: 'Digital rain (cmatrix style, press any key to stop)', usage: 'matrix', category: 'Easter Egg' },
                neofetch: { desc: 'Shows system info with an ASCII logo', usage: 'neofetch', category: 'System' },
                ddg: { desc: 'Performs a real search via DuckDuckGo', usage: 'ddg [query]', category: 'Network' },
                git: { desc: 'Git-like version control simulation (built on file versioning)', usage: 'git [init|status|add|commit -m "msg"|log|diff [file]|diff --ui|show [id]]', category: 'Development' },

                agent: { desc: 'Runs BerkeAgent on a task (autonomous, uses existing plan/permission/verification system)', usage: 'agent <task> | agent status | agent cancel | agent rollback', category: 'AI' },
                env: { desc: 'Lists environment variables (secrets are masked)', usage: 'env', category: 'Shell' },
                set: { desc: 'Sets a session environment variable', usage: 'set NAME=value', category: 'Shell' },
                unset: { desc: 'Removes a session environment variable', usage: 'unset NAME', category: 'Shell' },
                sort: { desc: 'Sorts piped input lines', usage: '<cmd> | sort', category: 'Shell' },
                uniq: { desc: 'Removes consecutive duplicate lines from piped input', usage: '<cmd> | uniq', category: 'Shell' },
                wc: { desc: 'Counts lines/words/chars of piped input', usage: '<cmd> | wc', category: 'Shell' },
                jobs: { desc: 'Lists background jobs', usage: 'jobs', category: 'Shell' },
                fg: { desc: 'Brings a background job to the foreground (shows its status)', usage: 'fg [job_id]', category: 'Shell' },
                bg: { desc: 'Lists a job as running in the background (informational)', usage: 'bg [job_id]', category: 'Shell' },
                man: { desc: 'Manual page for a command', usage: 'man [command]', category: 'System' },
                which: { desc: 'Shows whether a command exists in BerkeOS and where it resolves', usage: 'which [command]', category: 'System' },
                whereis: { desc: 'Locates a command or application in BerkeOS registries', usage: 'whereis [command]', category: 'System' },
                script: { desc: 'Runs a .berke script file line by line through the terminal executor', usage: 'script run [file]', category: 'System' },
                du: { desc: 'Disk usage of a folder/file (VFS metadata based)', usage: 'du [path]', category: 'Hardware' },
                df: { desc: 'Filesystem-level disk usage summary', usage: 'df', category: 'Hardware' },
                chmod: { desc: 'Sets a display permission string on a VFS item (not a real OS chmod)', usage: 'chmod [file] [rwxrwxrwx]', category: 'System' },
                permissions: { desc: 'Shows BerkeOS app hardware-permission grants (camera/mic/screen/location)', usage: 'permissions', category: 'System' },
                app: { desc: '.bko application package manager', usage: 'app [list|info <id>|install <file.bko>|remove <id>|update <file.bko>]', category: 'Ecosystem' },
                assoc: { desc: 'File type / default application associations', usage: 'assoc [list|get <ext>|set <ext> <app>|remove <ext>]', category: 'Ecosystem' },
                privacy: { desc: 'Privacy Center — permission status overview', usage: 'privacy [status|apps|reset <app>]', category: 'Ecosystem' },
                workspace: { desc: 'Workspaces — save/load your whole working environment', usage: 'workspace [list|save <name>|load <name>|rm <name>]', category: 'Lite 2' },
                group: { desc: 'Window Groups — open several windows in place at once', usage: 'group [list|launch <name>]', category: 'Lite 2' },
                automation: { desc: 'Automation Center — list/run rules', usage: 'automation [list|run <name>]', category: 'Lite 2' },
                tag: { desc: 'Smart File Tags — tag files and search by tag', usage: 'tag [list|add <file> <tag,tag>|rm <file> <tag>|search <tag>]', category: 'Lite 2' },
                repair: { desc: 'System Repair Assistant — scan and fix BerkeOS', usage: 'repair [scan|fix]', category: 'Lite 2' },
                netdiag: { desc: 'Network Diagnostics — internet/DNS/latency check', usage: 'netdiag', category: 'Lite 2' },
                sandbox: { desc: 'Sandbox — run a file isolated (html/js/svg/bko)', usage: 'sandbox <file>', category: 'Lite 2' },
                session: { desc: 'Session Restore 2.0 — reopen the last session', usage: 'session [restore]', category: 'Lite 2' },
                dev: { desc: 'Developer Center / Developer Mode controls', usage: 'dev [mode|diagnostics|apps|windows|vfs|performance]', category: 'Ecosystem' }
            },

            updatePrompt: function() {
                const user = SystemUsers.displayName(BerkeOS.store.user);
                const root = BerkeAI.mode === 'root' ? '#' : '$';
                this.prompt = `${user}@BerkeOS:${VirtualFS.getPathString()}${root} `;
                const el = document.getElementById('terminal-prompt');
                if (el) el.innerHTML = TerminalStyle.promptHtml(true);
                const dirEl = document.querySelector('.terminal-dir');
                if (dirEl) dirEl.innerHTML = TerminalStyle.ico('folder', 13) + ' ' + Security.escapeHtml(VirtualFS.getPathString());
            },

            echoCommand: function(input) {
                const output = document.getElementById('terminal-output');
                if (!output) return;
                this.updatePrompt();
                const blk = document.createElement('div');
                blk.className = 't-cmdblock';
                blk.innerHTML = `<div class="t-cmdrow">${TerminalStyle.promptHtml(true).replace('<div class="tp">', '<div class="tp" style="flex:1">')}</div>` +
                    `<div><span class="t-chev">❯</span><span class="t-cmdtext">${TerminalStyle.highlightInput(input || '')}</span></div>`;
                output.appendChild(blk);
                output.scrollTop = output.scrollHeight;
            },

            execute: async function(input) {
                this.echoCommand(input);
                if (!input || input.trim() === '') {
                    return;
                }

                const bgMatch = input.trim().match(/^(.*\S)\s*&$/);
                if (bgMatch) {
                    this.runAsJob(bgMatch[1].trim());
                    return;
                }

                if (input.includes(';')) {
                    const commands = input.split(';').map(c => c.trim());
                    for (const cmd of commands) {
                        if (cmd) await this.executeCommand(cmd);
                    }
                    return;
                }

                if (input.includes('|')) {
                    const parts = input.split('|').map(p => p.trim());
                    let lastOutput = '';
                    for (const part of parts) {
                        this.captureBuffer = [];
                        await this.executeCommand(part, lastOutput);
                        lastOutput = this.captureBuffer.join('\n');
                        this.captureBuffer = null;
                    }
                    return;
                }

                if (input.includes('>')) {
                    const parts = input.split('>').map(p => p.trim());
                    const cmd = parts[0];
                    const file = parts[1];
                    this.captureBuffer = [];
                    await this.executeCommand(cmd);
                    const output = this.captureBuffer.join('\n');
                    this.captureBuffer = null;
                    if (output && file) {
                        VirtualFS.createFile(file, output);
                        this.print(`✅ Output written to '${file}'.`, 'success');
                    }
                    return;
                }

                await this.executeCommand(input);
            },

            runAsJob: function(input) {
                const id = ++this._jobSeq;
                const job = { id, cmd: input, status: 'RUNNING', output: '' };
                this.jobs.push(job);
                this.print(`[${id}] ${input} &`, 'info');
                this.runCaptured(input).then(out => {
                    job.status = 'DONE';
                    job.output = out || '';
                    this.print(`\n[${id}]  Done                    ${input}`, 'success');
                }).catch(e => {
                    job.status = 'FAILED';
                    job.output = e.message || String(e);
                    this.print(`\n[${id}]  Failed                  ${input}: ${job.output}`, 'error');
                });
                return job;
            },

            executeCommand: async function(input, pipeInput = '') {
                const parts = input.trim().split(/\s+/);
                let cmd = parts[0].toLowerCase();
                const args = this._envSubst(parts.slice(1));

                if (this.aliases[cmd]) {
                    cmd = this.aliases[cmd];
                }

                if (!this.commands[cmd]) {
                    this.print(`❌ Command '${cmd}' not found. Type 'help'.`, 'error');
                    return '';
                }

                this.updatePrompt();
                let output = '';
                try {
                    output = await this.runCommand(cmd, args, pipeInput) || '';
                } catch (e) {
                    this.print(`❌ Error: ${e.message}`, 'error');
                    output = '';
                }
                return output;
            },

            _envSubst: function(args) {
                return args.map(a => a.replace(/\$([A-Za-z_][A-Za-z0-9_]*)/g, (m, name) => {
                    return Object.prototype.hasOwnProperty.call(this.env, name) ? this.env[name] : m;
                }));
            },

            executeCommandCaptured: async function(input, pipeInput = '') {
                const parts = input.trim().split(/\s+/);
                let cmd = parts[0].toLowerCase();
                const args = this._envSubst(parts.slice(1));
                if (this.aliases[cmd]) cmd = this.aliases[cmd];
                if (!this.commands[cmd]) {
                    this.print(`❌ Command '${cmd}' not found. Type 'help'.`, 'error');
                    return;
                }
                this.updatePrompt();
                await this.runCommand(cmd, args, pipeInput);
            },

            runCaptured: async function(input) {
                this.captureBuffer = [];
                try {
                    if (!input || !input.trim()) {
                    } else if (input.includes(';')) {
                        for (const c of input.split(';').map(s => s.trim())) {
                            if (c) await this.executeCommandCaptured(c);
                        }
                    } else if (input.includes('|')) {
                        let lastOutput = '';
                        for (const part of input.split('|').map(s => s.trim())) {
                            await this.executeCommandCaptured(part, lastOutput);
                            lastOutput = this.captureBuffer.join('\n');
                        }
                    } else if (input.includes('>')) {
                        const [c, file] = input.split('>').map(s => s.trim());
                        await this.executeCommandCaptured(c);
                        const out = this.captureBuffer.join('\n');
                        if (file) VirtualFS.createFile(file, out);
                    } else {
                        await this.executeCommandCaptured(input);
                    }
                } catch (e) {
                    this.print(`❌ Error: ${e.message}`, 'error');
                }
                const result = this.captureBuffer.join('\n');
                this.captureBuffer = null;
                return result;
            },

            runCommand: async function(cmd, args, pipeInput = '') {
                const survivingCommands = ['help', 'clear', 'root', 'unroot', 'rootstatus', 'sudo', 'restore', 'exit'];
                if (VirtualFS.isBroken('terminal') && !survivingCommands.includes(cmd)) {
                    this.print('💥 kernel panic: /Windows/system32 not found!', 'error');
                    this.print("Most commands don't work because the terminal's core files are missing.", 'error');
                    this.print('You can try the \'restore\' command with root privileges, or ask BerkeAI to repair the system files.', 'info');
                    return '';
                }

                switch (cmd) {
                    case 'systeminfo':
                        if (BerkeAI.mode !== 'root') {
                            this.print('❌ Root privileges required! Log in with the "root" command.', 'error');
                            break;
                        }
                        const sysInfo = await BerkeAI.executeSystemCommand('system_info');
                        this.print(sysInfo || 'Could not retrieve system information.');
                        break;

                    case 'date':
                        if (BerkeAI.mode !== 'root') {
                            this.print('❌ Root privileges required!', 'error');
                            break;
                        }
                        this.print(`📅 ${new Date().toLocaleString('en-US')}`, 'success');
                        break;

                    case 'whoami':
                        if (BerkeAI.mode !== 'root') {
                            this.print('❌ Root privileges required!', 'error');
                            break;
                        }
                        this.print(`👤 ${SystemUsers.displayName(BerkeOS.store.user)} (${BerkeAI.mode.toUpperCase()})`);
                        break;

                    case 'version':
                        if (BerkeAI.mode !== 'root') {
                            this.print('❌ Root privileges required!', 'error');
                            break;
                        }
                        this.print(`BerkeOS v7 Ultimate (Build: ${CONFIG.build})`, 'success');
                        break;

                    case 'uptime':
                        if (BerkeAI.mode !== 'root') {
                            this.print('❌ Root privileges required!', 'error');
                            break;
                        }
                        this.print('⏱️ System uptime: ' + getBerkeOSUptime());
                        break;

                    case 'cpu':
                        if (BerkeAI.mode !== 'root') {
                            this.print('❌ Root privileges required!', 'error');
                            break;
                        }
                        const hwC = await RealHW.collect();
                        this.print(`🖥️ CPU: ${RealHW.neofetchLines(hwC).cpu}\n⚡ Platform: ${hwC.platform || 'n/a'}\nℹ️ Browsers do not expose CPU model or live CPU usage.`);
                        break;

                    case 'ram':
                        if (BerkeAI.mode !== 'root') {
                            this.print('❌ Root privileges required!', 'error');
                            break;
                        }
                        const hwR = await RealHW.collect();
                        this.print(`🧠 RAM: ${RealHW.neofetchLines(hwR).mem}\nℹ️ Browsers report device memory rounded and capped (max 8 GB).`);
                        break;

                    case 'disk':
                        if (BerkeAI.mode !== 'root') {
                            this.print('❌ Root privileges required!', 'error');
                            break;
                        }
                        const hwD = await RealHW.collect();
                        const LD = RealHW.neofetchLines(hwD);
                        this.print(`💾 Storage: ${LD.disk}${LD.diskPct !== null ? '\n📊 Usage: %' + LD.diskPct : ''}\nℹ️ This is the browser storage quota BerkeOS can use, not your physical disk.`);
                        break;

                    case 'gpu':
                        if (BerkeAI.mode !== 'root') {
                            this.print('❌ Root privileges required!', 'error');
                            break;
                        }
                        const hwG = await RealHW.collect();
                        this.print(`🎮 GPU: ${RealHW.neofetchLines(hwG).gpu}\nℹ️ Browsers do not expose live GPU usage or VRAM.`);
                        break;

                    case 'hardware':
                        if (BerkeAI.mode !== 'root') {
                            this.print('❌ Root privileges required!', 'error');
                            break;
                        }
                        const hwA = await RealHW.collect();
                        const LA = RealHW.neofetchLines(hwA);
                        this.print(`🖥️ HARDWARE INFORMATION\n${'═'.repeat(50)}\n` +
                            `CPU: ${LA.cpu}\n` +
                            `RAM: ${LA.mem}\n` +
                            `Storage: ${LA.disk}\n` +
                            `GPU: ${LA.gpu}\n` +
                            `Screen: ${hwA.screen || 'n/a'}\n` +
                            `Network: ${LA.net}\n` +
                            `Battery: ${hwA.battery ? hwA.battery.level + '%' + (hwA.battery.charging ? ' (charging)' : '') : 'n/a'}`);
                        break;

                    case 'battery':
                        if (BerkeAI.mode !== 'root') {
                            this.print('❌ Root privileges required!', 'error');
                            break;
                        }
                        const hwB = await RealHW.collect();
                        if (!hwB.battery) { this.print('ℹ️ Battery status is not available (desktop PC or browser does not expose it).', 'info'); break; }
                        this.print(`🔋 Battery: %${hwB.battery.level}\n⚡ Charging: ${hwB.battery.charging ? 'Yes' : 'No'}`);
                        break;

                    case 'ipconfig':
                        if (BerkeAI.mode !== 'root') {
                            this.print('❌ Root privileges required!', 'error');
                            break;
                        }
                        const hwN = await RealHW.collect();
                        let pubIp = 'n/a';
                        try {
                            const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 4000);
                            const r = await fetch('https://ipwho.is/', { signal: ctl.signal }); clearTimeout(tm);
                            const j = await r.json(); if (j && j.ip) pubIp = j.ip + (j.country ? ' (' + j.country + ')' : '');
                        } catch (e) {}
                        this.print(`🌐 NETWORK CONFIGURATION\n${'═'.repeat(50)}\n` +
                            `Public IP: ${pubIp}\n` +
                            `Status: ${hwN.online ? '📶 Online' : '📵 Offline'}\n` +
                            `Type: ${hwN.conn && hwN.conn.type ? hwN.conn.type : 'n/a'}\n` +
                            `Downlink: ${hwN.conn && hwN.conn.downlink ? hwN.conn.downlink + ' Mbps' : 'n/a'}\n` +
                            `RTT: ${hwN.conn && hwN.conn.rtt ? hwN.conn.rtt + ' ms' : 'n/a'}`);
                        break;

                    case 'ping':
                        if (BerkeAI.mode !== 'root') {
                            this.print('❌ Root privileges required!', 'error');
                            break;
                        }
                        if (!args[0]) { this.print('❌ Enter an address: ping [address]', 'error'); break; }
                        const pingHost = args[0].replace(/^https?:\/\//i, '').split('/')[0];
                        if (!/^[A-Za-z0-9.-]+(:\d+)?$/.test(pingHost)) { this.print('❌ Invalid address.', 'error'); break; }
                        this.print(`🏓 Pinging ${pingHost} (HTTPS request from the browser)...`);
                        const pingTimes = []; let pingLost = 0;
                        for (let n = 0; n < 4; n++) {
                            const pr = await RealHW.pingOnce(pingHost, 4000);
                            if (pr.ok) { pingTimes.push(pr.ms); this.print(`  Reply from ${pingHost}: time=${Math.round(pr.ms)}ms`, 'success'); }
                            else { pingLost++; this.print(`  Request timed out or blocked.`, 'error'); }
                        }
                        if (pingTimes.length) {
                            this.print(`⏱️ min=${Math.round(Math.min(...pingTimes))}ms  avg=${Math.round(pingTimes.reduce((a, b) => a + b, 0) / pingTimes.length)}ms  max=${Math.round(Math.max(...pingTimes))}ms  lost=${pingLost}/4`);
                        } else {
                            this.print(`⏱️ No reply (lost 4/4).`);
                        }
                        this.print('ℹ️ Approximate: measured via a browser request, not ICMP.', 'info');
                        break;

                    case 'root':
                        if (!args[0]) { this.print('❌ Enter a password: root [password]', 'error'); break; }
                        if (RootAccess.verify(args[0])) {
                            BerkeAI.setMode('root', true);
                            this.print('🔓 Switched to root mode!', 'success');
                            this.updatePrompt();
                        } else {
                            this.print('❌ Wrong password!', 'error');
                        }
                        break;

                    case 'unroot':
                        BerkeAI.setMode('user');
                        this.print('🔒 Switched to user mode.', 'info');
                        this.updatePrompt();
                        break;

                    case 'rootstatus':
                        this.print(`🧠 Current mode: ${BerkeAI.mode.toUpperCase()}`);
                        if (BerkeAI.mode === 'root' && BerkeAI.rootSession) {
                            const remaining = Math.max(0, Math.round((BerkeAI.rootSession.expiry - Date.now()) / 60000));
                            this.print(`⏳ Root session: ${remaining} minutes remaining.`);
                        }
                        break;

                    case 'sudo':
                        if (!args[0]) { this.print('❌ Enter a command: sudo [command]', 'error'); break; }
                        if (BerkeAI.mode !== 'root') {
                            this.print('❌ Root privileges required! Log in with the "root" command first.', 'error');
                            break;
                        }
                        const sudoCmd = args.join(' ');
                        const sudoResult = await BerkeAI.executeSystemCommand(sudoCmd);
                        this.print(sudoResult || '✅ Command executed.');
                        break;

                    case 'restore':
                        if (BerkeAI.mode !== 'root') {
                            this.print('❌ Root privileges required! Log in with the "root" command first.', 'error');
                            break;
                        }
                        SystemRepair.restoreCriticalPaths();
                        this.print('🔧 Critical system files repaired. Broken features should work again.', 'success');
                        this.updatePrompt();
                        break;

                    case 'factoryreset':
                        if (BerkeAI.mode !== 'root') {
                            this.print('❌ Root privileges required! Log in with the "root" command first.', 'error');
                            break;
                        }
                        this.print('⚠️ ALL files, users and settings will be deleted. To confirm: factoryreset confirm', 'error');
                        if (args[0] === 'confirm') {
                            this.print('💥 Returning to factory settings...', 'error');
                            await VirtualFS.factoryReset();
                        }
                        break;

                    case 'ascii':
                    case 'play-ascii': {
                        const outEl = document.getElementById('terminal-output');
                        const query = args.join(' ').trim();
                        if (query.toLowerCase() === 'stop') { AsciiPlayer.stop(); this.print('⏹️ ASCII player stopped.', 'info'); break; }
                        if (!query) {
                            this.print('📂 Select a video from your computer...', 'info');
                            AsciiPlayer.pick(outEl);
                            break;
                        }
                        const found = AsciiPlayer.findVideo(query);
                        if (!found) { this.print('Video not found.', 'error'); break; }
                        AsciiPlayer.play(found.content, found.name, outEl, false);
                        this.print('▶️ ' + found.name, 'success');
                        break;
                    }
                    case 'stop-ascii':
                        AsciiPlayer.stop();
                        this.print('⏹️ ASCII player stopped.', 'info');
                        break;

                    case 'matrix':
                        TerminalMatrix.start();
                        break;

                    case 'neofetch':
                        const nfHw = await RealHW.collect();
                        this.printHtml(TerminalStyle.neofetchHtml(nfHw), TerminalMatrix.neofetch(nfHw));
                        break;

                    case 'ddg':
                        if (!args[0]) { this.print('❌ Enter a query: ddg [query]', 'error'); break; }
                        this.print(`🦆 Searching: "${args.join(' ')}"...`, 'info');
                        try {
                            const ddgResult = await DuckDuckGoSearch.search(args.join(' '));
                            this.print(DuckDuckGoSearch.formatResults(ddgResult));
                        } catch (e) {
                            this.print(`❌ Error: ${e.message}`, 'error');
                        }
                        break;

                    case 'ai':
                        if (!args[0]) { this.print('❌ Enter a question: ai [question]', 'error'); break; }
                        if (!BerkeAI.apiKey || BerkeAI.apiKey.trim() === '') {
                            this.print('❌ API key required! Add it from Settings > API Key.', 'error');
                            break;
                        }
                        const question = args.join(' ');
                        this.print(`🧠 BerkeAI is thinking...`, 'info');
                        try {
                            const result = await BerkeAI.ask(question);
                            if (result.success) {
                                if (result.actions && result.actions.length > 0) {
                                    result.actions.forEach(a => {
                                        const icon = a.result.ok ? '⚙️✅' : '⚙️❌';
                                        this.print(`${icon} ${a.name}(${JSON.stringify(a.args)}) → ${a.result.message}`, a.result.ok ? 'success' : 'error');
                                    });
                                }
                                if (result.reply) this.print(`🧠 BerkeAI:\n${result.reply}`);
                                if (result.duration) {
                                    this.print(`📊 Duration: ${result.duration}ms | Model: ${result.model}`, 'info');
                                }
                            } else {
                                this.print(`❌ ${result.title}\n${result.message}`, 'error');
                            }
                        } catch (error) {
                            this.print(`❌ Error: ${error.message}`, 'error');
                        }
                        break;

                    case 'aistatus':
                        this.print(`🧠 BERKEAI STATUS\n${'═'.repeat(50)}\n` +
                            `Status: ${BerkeAI.status}\n` +
                            `Mode: ${BerkeAI.mode.toUpperCase()}\n` +
                            `API: ${BerkeAI.apiKey && BerkeAI.apiKey.trim() !== '' ? '✅ Connected' : '❌ Key required'}\n` +
                            `Model: ${BerkeAI.model}\n` +
                            `Conversation: ${BerkeAI.conversationHistory.length} messages\n` +
                            `Total Tokens: ${BerkeAI.totalTokensUsed}\n` +
                            `Total Cost: $${BerkeAI.totalCost.toFixed(4)}`);
                        break;

                    case 'aimode':
                        if (!args[0]) { this.print('❌ Enter a mode: aimode [root|user]', 'error'); break; }
                        if (args[0] === 'root') {
                            const pwd = prompt('🔓 Enter root password:');
                            if (pwd !== null && RootAccess.verify(pwd)) {
                                BerkeAI.setMode('root', true);
                                this.print('🔓 Switched to root mode.', 'success');
                                this.updatePrompt();
                            } else {
                                this.print('❌ Wrong password!', 'error');
                            }
                        } else if (args[0] === 'user') {
                            BerkeAI.setMode('user');
                            this.print('🔒 Switched to user mode.', 'info');
                            this.updatePrompt();
                        } else {
                            this.print('❌ Invalid mode. Usage: aimode [root|user]', 'error');
                        }
                        break;

                    case 'google':
                        if (!args[0]) { this.print('❌ Enter a search query: google [query]', 'error'); break; }
                        if (!BerkeAI.apiKey || BerkeAI.apiKey.trim() === '') {
                            this.print('❌ API key required!', 'error');
                            break;
                        }
                        const query = args.join(' ');
                        this.print(`🔍 Searching Google: ${query}`, 'info');
                        const searchPrompt =
                            `Search Google for "${query}". Summarize the top 5 results and show sources. Format: 1. [Title] - [Summary] - [Source]`;
                        try {
                            const result = await BerkeAI.ask(searchPrompt);
                            if (result.success) {
                                this.print(`📄 SEARCH RESULTS\n${'═'.repeat(50)}\n${result.reply}`);
                            } else {
                                this.print(`❌ Search error: ${result.message}`, 'error');
                            }
                        } catch (error) {
                            this.print(`❌ Error: ${error.message}`, 'error');
                        }
                        break;

                    case 'dir':
                    case 'ls':
                        let d = `📂 ${VirtualFS.getPathString()}\n${'═'.repeat(50)}\n`;
                        const wcArg = args.find(a => this._isWildcard(a));
                        let items = VirtualFS.listDir();
                        if (wcArg) {
                            const matched = new Set(this.expandWildcard(wcArg));
                            items = items.filter(it => matched.has(it.name));
                            if (items.length === 0) {
                                this.print(`📂 ${VirtualFS.getPathString()}\n${'═'.repeat(50)}\n  (No files match '${wcArg}')`);
                                break;
                            }
                        }
                        if (items.length === 0) {
                            d += '  (Empty)';
                        } else if (args.includes('/l')) {
                            d += `  ${'Name'.padEnd(25)} ${'Size'.padEnd(12)} ${'Type'.padEnd(8)}\n`;
                            d += `  ${'─'.repeat(25)} ${'─'.repeat(12)} ${'─'.repeat(8)}\n`;
                            items.forEach(item => {
                                d += `  ${item.name.padEnd(25)} ${item.size.padEnd(12)} ${item.type.padEnd(8)}\n`;
                            });
                        } else {
                            items.forEach(item => {
                                const icon = item.type === 'folder' ? '📁' : '📄';
                                d += `  ${icon} ${item.name.padEnd(25)} ${item.size}\n`;
                            });
                        }
                        d += `\n📊 ${items.length} item(s)`;
                        this.printHtml(TerminalStyle.dirHtml(VirtualFS.getPathString(), items, args.includes('/l')), d);
                        break;

                    case 'cd':
                        if (!args[0]) {
                            VirtualFS.currentPath = ['Kullanıcılar', VirtualFS.homeName(), 'Masaüstü'];
                            this.currentDir = VirtualFS.getPathString();
                            this.print(`📂 ${this.currentDir}`);
                        } else if (VirtualFS.cd(args[0])) {
                            this.currentDir = VirtualFS.getPathString();
                            this.print(`📂 ${this.currentDir}`);
                            this.updatePrompt();
                        } else {
                            this.print(`❌ '${args[0]}' not found`, 'error');
                        }
                        break;

                    case 'mkdir':
                        if (!args[0]) { this.print('❌ Enter a folder name: mkdir [name]', 'error'); break; }
                        if (VirtualFS.createFolder(args[0])) {
                            this.print(`✅ Folder '${args[0]}' created.`, 'success');
                        } else {
                            this.print(`❌ '${args[0]}' could not be created.`, 'error');
                        }
                        break;

                    case 'rmdir':
                        if (!args[0]) { this.print('❌ Enter a folder name: rmdir [name]', 'error'); break; }
                        if (VirtualFS.moveToTrash(args[0])) {
                            this.print(`🗑️ Folder '${args[0]}' moved to Recycle Bin.`, 'success');
                        } else {
                            this.print(`❌ '${args[0]}' not found.`, 'error');
                        }
                        break;

                    case 'del':
                    case 'rm':
                        if (!args[0]) { this.print('❌ Enter a file name: del [file]', 'error'); break; }
                        if (this._isWildcard(args[0])) {
                            const delTargets = this.expandWildcard(args[0]);
                            if (delTargets.length === 0) {
                                this.print(`❌ No files match '${args[0]}'.`, 'error');
                                break;
                            }
                            const delOk = await this._confirmDestructive(
                                `Delete ${delTargets.length} file(s) matching '${args[0]}'?`, delTargets);
                            if (!delOk) { this.print('⏹️ Cancelled.', 'info'); break; }
                            let delCount = 0;
                            delTargets.forEach(name => { if (VirtualFS.moveToTrash(name)) delCount++; });
                            this.print(`🗑️ ${delCount}/${delTargets.length} file(s) matching '${args[0]}' moved to Recycle Bin.`, 'success');
                            break;
                        }
                        if (VirtualFS.moveToTrash(args[0])) {
                            this.print(`🗑️ '${args[0]}' moved to Recycle Bin.`, 'success');
                        } else {
                            this.print(`❌ '${args[0]}' not found.`, 'error');
                        }
                        break;

                    case 'type':
                    case 'cat':
                        if (!args[0]) { this.print('❌ Enter a file name: type [file]', 'error'); break; }
                        const content = VirtualFS.readFile(args[0]);
                        if (content !== null) {
                            this.print(`📄 Contents of ${args[0]}:\n${'═'.repeat(50)}\n${content}`);
                        } else {
                            this.print(`❌ '${args[0]}' not found.`, 'error');
                        }
                        break;

                    case 'echo':
                        this.print(args.join(' ') || '');
                        break;

                    case 'find':
                        if (!args[0]) { this.print('❌ Enter a name to search: find [name]', 'error'); break; }
                        const results = VirtualFS.findItem(args[0]);
                        if (results.length > 0) {
                            this.print(`🔍 Found ${results.length} result(s) for '${args[0]}':\n${'═'.repeat(50)}`);
                            results.forEach(r => {
                                this.print(`  📄 ${r.name} (${r.path}) - ${r.size}`);
                            });
                        } else {
                            this.print(`❌ '${args[0]}' not found.`, 'error');
                        }
                        break;

                    case 'tree':
                        const tree = VirtualFS.getTree();
                        this.print(`📂 ${VirtualFS.getPathString()}\n${'═'.repeat(50)}\n${tree}`);
                        break;

                    case 'size':
                        if (!args[0]) { this.print('❌ Enter a file name: size [file]', 'error'); break; }
                        const stats = VirtualFS.getStats(args[0]);
                        if (stats) {
                            this.print(`📊 ${args[0]} boyutu: ${stats.size}`);
                        } else {
                            this.print(`❌ '${args[0]}' not found.`, 'error');
                        }
                        break;

                    case 'copy':
                    case 'cp':
                        if (!args[0] || !args[1]) { this.print('❌ Usage: copy [source] [target]', 'error'); break; }
                        if (this._isWildcard(args[0])) {
                            const cpTargets = this.expandWildcard(args[0]);
                            if (cpTargets.length === 0) { this.print(`❌ No files match '${args[0]}'.`, 'error'); break; }
                            const cpOk = cpTargets.length > 1 ? await this._confirmDestructive(
                                `Copy ${cpTargets.length} file(s) matching '${args[0]}' to '${args[1]}'?`, cpTargets) : true;
                            if (!cpOk) { this.print('⏹️ Cancelled.', 'info'); break; }
                            let cpCount = 0;
                            cpTargets.forEach(name => {
                                const destPath = args[1].endsWith('/') ? args[1] + name : `${args[1]}/${name}`;
                                if (VirtualFS.copyItem(name, destPath)) cpCount++;
                            });
                            this.print(`✅ ${cpCount}/${cpTargets.length} file(s) copied to '${args[1]}'.`, 'success');
                            break;
                        }
                        if (VirtualFS.copyItem(args[0], args[1])) {
                            this.print(`✅ '${args[0]}' → '${args[1]}' copied.`, 'success');
                        } else {
                            this.print(`❌ Copy failed.`, 'error');
                        }
                        break;

                    case 'move':
                    case 'mv':
                        if (!args[0] || !args[1]) { this.print('❌ Usage: move [source] [target]', 'error'); break; }
                        if (this._isWildcard(args[0])) {
                            const mvTargets = this.expandWildcard(args[0]);
                            if (mvTargets.length === 0) { this.print(`❌ No files match '${args[0]}'.`, 'error'); break; }
                            const mvOk = await this._confirmDestructive(
                                `Move ${mvTargets.length} file(s) matching '${args[0]}' to '${args[1]}'?`, mvTargets);
                            if (!mvOk) { this.print('⏹️ Cancelled.', 'info'); break; }
                            let mvCount = 0;
                            mvTargets.forEach(name => {
                                const destPath = args[1].endsWith('/') ? args[1] + name : `${args[1]}/${name}`;
                                if (VirtualFS.moveItem(name, destPath)) mvCount++;
                            });
                            this.print(`✅ ${mvCount}/${mvTargets.length} file(s) moved to '${args[1]}'.`, 'success');
                            break;
                        }
                        if (VirtualFS.moveItem(args[0], args[1])) {
                            this.print(`✅ '${args[0]}' → '${args[1]}' moved.`, 'success');
                        } else {
                            this.print(`❌ Move failed.`, 'error');
                        }
                        break;

                    case 'touch':
                        if (!args[0]) { this.print('❌ Enter a file name: touch [file]', 'error'); break; }
                        if (VirtualFS.createFile(args[0], '')) {
                            this.print(`✅ '${args[0]}' created.`, 'success');
                        } else {
                            this.print(`❌ '${args[0]}' could not be created.`, 'error');
                        }
                        break;

                    case 'head':
                        if (pipeInput) {
                            const n = parseInt(args[0], 10) || 10;
                            this.print(pipeInput.split('\n').slice(0, n).join('\n'));
                            break;
                        }
                        if (!args[0]) { this.print('❌ Enter a file name: head [file]', 'error'); break; }
                        const headContent = VirtualFS.readFile(args[0]);
                        if (headContent !== null) {
                            const lines = headContent.split('\n').slice(0, 10);
                            this.print(`📄 ${args[0]} (first 10 lines):\n${'═'.repeat(50)}\n${lines.join('\n')}`);
                        } else {
                            this.print(`❌ '${args[0]}' not found.`, 'error');
                        }
                        break;

                    case 'tail':
                        if (pipeInput) {
                            const n = parseInt(args[0], 10) || 10;
                            this.print(pipeInput.split('\n').slice(-n).join('\n'));
                            break;
                        }
                        if (!args[0]) { this.print('❌ Enter a file name: tail [file]', 'error'); break; }
                        const tailContent = VirtualFS.readFile(args[0]);
                        if (tailContent !== null) {
                            const lines = tailContent.split('\n').slice(-10);
                            this.print(`📄 ${args[0]} (last 10 lines):\n${'═'.repeat(50)}\n${lines.join('\n')}`);
                        } else {
                            this.print(`❌ '${args[0]}' not found.`, 'error');
                        }
                        break;

                    case 'grep':
                        if (pipeInput) {
                            if (!args[0]) { this.print('❌ Enter text to search: grep [text]', 'error'); break; }
                            const filterRe = new RegExp(args[0].replace(/[.+^${}()|[\]\\]/g, '\\$&'), 'i');
                            const filtered = pipeInput.split('\n').filter(l => filterRe.test(l));
                            this.print(filtered.join('\n'));
                            break;
                        }
                        if (!args[0]) { this.print('❌ Enter text to search: grep [text] [file]', 'error'); break; }
                        const grepPattern = args[0];
                        const grepFile = args[1] || null;
                        const grepResults = VirtualFS.grep(grepPattern, grepFile);
                        if (grepResults.length > 0) {
                            this.print(`🔍 Found ${grepResults.length} result(s) for '${grepPattern}':\n${'═'.repeat(50)}`);
                            grepResults.forEach(r => {
                                this.print(`  📄 ${r.file}:${r.line} → ${r.content}`);
                            });
                        } else {
                            this.print(`❌ '${grepPattern}' not found.`, 'error');
                        }
                        break;

                    case 'sort':
                        this.print((pipeInput || '').split('\n').sort().join('\n'));
                        break;

                    case 'uniq': {
                        const inLines = (pipeInput || '').split('\n');
                        const outLines = [];
                        for (const l of inLines) if (outLines[outLines.length - 1] !== l) outLines.push(l);
                        this.print(outLines.join('\n'));
                        break;
                    }

                    case 'wc': {
                        const wcLines = (pipeInput || '').split('\n').filter(l => l.length || pipeInput.length);
                        const wcWords = (pipeInput || '').trim().split(/\s+/).filter(Boolean);
                        this.print(`  ${wcLines.length}  ${wcWords.length}  ${(pipeInput || '').length}`);
                        break;
                    }

                    case 'stat':
                        if (!args[0]) { this.print('❌ Enter a file name: stat [file]', 'error'); break; }
                        const statInfo = VirtualFS.getStats(args[0]);
                        if (statInfo) {
                            this.print(`📊 ${args[0]} INFORMATION\n${'═'.repeat(50)}\n` +
                                `📄 Ad: ${statInfo.name}\n` +
                                `📂 Type: ${statInfo.type}\n` +
                                `📦 Boyut: ${statInfo.size}\n` +
                                `📅 Created: ${statInfo.created}\n` +
                                `✏️ Modified: ${statInfo.modified}\n` +
                                `🔐 Permissions: ${statInfo.permissions}`);
                        } else {
                            this.print(`❌ '${args[0]}' not found.`, 'error');
                        }
                        break;

                    case 'git': {
                        if (typeof GitSim === 'undefined') { this.print('❌ Git module could not be loaded.', 'error'); break; }
                        const sub = (args[0] || '').toLowerCase();

                        if (!sub || sub === 'help') {
                            this.print('Usage: git [init|status|add|commit -m "message"|log|diff [file]|diff --ui|show [commit]]\n(Note: this is a BerkeOS-internal simulation, not the real .git protocol; it builds on the existing version history at folder level.)', 'info');
                            break;
                        }

                        if (sub === 'init') {
                            const r = await GitSim.init();
                            this.print((r.ok ? '✅ ' : 'ℹ️ ') + r.message, r.ok ? 'success' : 'info');
                            break;
                        }

                        if (sub === 'status') {
                            const r = await GitSim.status();
                            if (!r.ok) { this.print('❌ ' + r.message, 'error'); break; }
                            let out = `Branch: ${r.branch}\n`;
                            if (r.clean) {
                                out += '✅ Working tree clean — nothing to commit.';
                            } else {
                                if (r.added.length) out += `\n🟢 New:\n` + r.added.map(f => `  + ${f}`).join('\n');
                                if (r.modified.length) out += `\n🟡 Modified:\n` + r.modified.map(f => `  ~ ${f}`).join('\n');
                                if (r.deleted.length) out += `\n🔴 Deleted:\n` + r.deleted.map(f => `  - ${f}`).join('\n');
                            }
                            this.print(out);
                            break;
                        }

                        if (sub === 'add') {
                            const r = await GitSim.add();
                            this.print((r.ok ? '✅ ' : '❌ ') + r.message, r.ok ? 'success' : 'error');
                            break;
                        }

                        if (sub === 'commit') {
                            const mIdx = args.indexOf('-m');
                            let message = mIdx !== -1 ? args.slice(mIdx + 1).join(' ') : args.slice(1).join(' ');
                            message = message.replace(/^["']+|["']+$/g, '').trim();
                            const r = await GitSim.commit(message);
                            this.print((r.ok ? '✅ ' : '❌ ') + r.message, r.ok ? 'success' : 'error');
                            break;
                        }

                        if (sub === 'log') {
                            const r = await GitSim.log();
                            if (!r.ok) { this.print('❌ ' + r.message, 'error'); break; }
                            if (!r.commits.length) { this.print('No commits yet.'); break; }
                            const out = r.commits.map(c =>
                                `commit ${c.id}  (${new Date(c.ts).toLocaleString('en-US')})\n    ${c.message}`
                            ).join('\n\n');
                            this.print(out);
                            break;
                        }

                        if ((sub === 'diff' && (args.includes('--ui') || args.includes('--view'))) || sub === 'show' || sub === 'difftool') {
                            if (typeof GitDiffView === 'undefined') { this.print('❌ Diff viewer could not be loaded.', 'error'); break; }
                            const rest = args.slice(1).filter(a => !a.startsWith('--'));
                            const r = await GitDiffView.open(sub === 'show' ? { show: rest[0] || '' } : { file: rest[0] || '' });
                            if (!r.ok) this.print('❌ ' + r.message, 'error'); else this.print('🧩 Diff viewer opened.', 'success');
                            break;
                        }

                        if (sub === 'diff') {
                            const r = await GitSim.diff(args[1]);
                            if (!r.ok) { this.print('❌ ' + r.message, 'error'); break; }
                            if (!r.lines.length) { this.print('ℹ️ ' + (r.message || 'No differences.'), 'info'); break; }
                            const colored = r.lines.map(l => {
                                if (l.startsWith('+')) return `<span style="color:#4CAF50;">${Security.escapeHtml(l)}</span>`;
                                if (l.startsWith('-')) return `<span style="color:#F44336;">${Security.escapeHtml(l)}</span>`;
                                return Security.escapeHtml(l);
                            }).join('<br>');
                            const output = document.getElementById('terminal-output');
                            if (output) {
                                const line = document.createElement('div');
                                line.className = 'terminal-line';
                                line.innerHTML = `<span>${colored}</span>`;
                                output.appendChild(line);
                                output.scrollTop = output.scrollHeight;
                            }
                            break;
                        }

                        this.print(`❌ Unknown git command: '${sub}'. See 'git help'.`, 'error');
                        break;
                    }

                    case 'apps':
                        const appList = BerkeDW.apps;
                        this.print(`📱 INSTALLED APPLICATIONS\n${'═'.repeat(50)}`);
                        appList.forEach(a => {
                            const status = a.installed ? '✅' : '❌';
                            this.print(`  ${status} ${a.icon} ${a.name} (${a.category})`);
                        });
                        break;

                    case 'start':
                        if (!args[0]) { this.print('❌ Enter an app name: start [app]', 'error'); break; }
                        const appToStart = BerkeDW.apps.find(a => a.id === args[0] || a.name.toLowerCase() === args[0]
                            .toLowerCase());
                        if (appToStart && appToStart.installed) {
                            openApp(appToStart.id);
                            this.print(`🚀 '${appToStart.name}' started.`, 'success');
                        } else {
                            this.print(`❌ '${args[0]}' not found or not installed.`, 'error');
                        }
                        break;

                    case 'kill':
                        if (!args[0]) { this.print('❌ Enter an app name: kill [app]', 'error'); break; }
                        const appToKill = BerkeDW.apps.find(a => a.id === args[0] || a.name.toLowerCase() === args[0]
                            .toLowerCase());
                        if (appToKill) {
                            const win = document.querySelector(`.window[data-app="${appToKill.id}"]`);
                            if (win && win.style.display !== 'none') {
                                closeWindow(win);
                                this.print(`⏹️ '${appToKill.name}' closed.`, 'success');
                            } else {
                                this.print(`ℹ️ '${appToKill.name}' is already closed.`, 'info');
                            }
                        } else {
                            this.print(`❌ '${args[0]}' not found.`, 'error');
                        }
                        break;

                    case 'tasklist':
                        const activeWindows = document.querySelectorAll('.window.active:not(.minimized)');
                        this.print(`📋 RUNNING APPLICATIONS\n${'═'.repeat(50)}`);
                        if (activeWindows.length === 0) {
                            this.print('  (No applications running)');
                        } else {
                            activeWindows.forEach(win => {
                                const app = BerkeDW.apps.find(a => a.id === win.dataset.app);
                                this.print(`  ${app?.icon || '📱'} ${app?.name || win.dataset.app}`);
                            });
                        }
                        break;

                    case 'taskkill':
                        if (!args[0]) { this.print('❌ Enter a PID or name: taskkill [pid|name]', 'error'); break; }
                        const targetWin = document.querySelector(`.window[data-app="${args[0]}"]`);
                        if (targetWin && targetWin.style.display !== 'none') {
                            closeWindow(targetWin);
                            this.print(`⏹️ Process terminated.`, 'success');
                        } else {
                            this.print(`❌ '${args[0]}' not found or not running.`, 'error');
                        }
                        break;

                    case 'dw':
                        if (!args[0]) {
                            this.print(`🛒 BERKEDW MARKET\n${'═'.repeat(50)}\n` +
                                `📦 Installed: ${BerkeDW.apps.filter(a=>a.installed).length}/${BerkeDW.apps.length}\n` +
                                `📌 Komutlar: dw list, dw install [id], dw uninstall [id], dw search [sorgu], dw info [id]`);
                            break;
                        }
                        switch (args[0]) {
                            case 'list':
                                this.print(`📱 BERKEDW UYGULAMALARI\n${'═'.repeat(50)}`);
                                BerkeDW.apps.forEach(a => {
                                    const status = a.installed ? '✅' : '⬜';
                                    this.print(`  ${status} ${a.icon} ${a.name} (${a.category})`);
                                });
                                break;
                            case 'install':
                                if (!args[1]) { this.print('❌ Enter an app ID: dw install [id]', 'error'); break; }
                                if (BerkeDW.install(args[1])) {
                                    this.print(`✅ '${args[1]}' installed.`, 'success');
                                } else {
                                    this.print(`❌ '${args[1]}' could not be installed.`, 'error');
                                }
                                break;
                            case 'uninstall':
                                if (!args[1]) { this.print('❌ Enter an app ID: dw uninstall [id]', 'error'); break; }
                                if (BerkeDW.uninstall(args[1])) {
                                    this.print(`🗑️ '${args[1]}' removed.`, 'success');
                                } else {
                                    this.print(`❌ '${args[1]}' could not be removed.`, 'error');
                                }
                                break;
                            case 'search':
                                if (!args[1]) { this.print('❌ Enter a query: dw search [query]', 'error'); break; }
                                const searchResults = BerkeDW.search(args.slice(1).join(' '));
                                if (searchResults.length > 0) {
                                    this.print(`🔍 SEARCH RESULTS (${searchResults.length})\n${'═'.repeat(50)}`);
                                    searchResults.forEach(a => {
                                        const status = a.installed ? '✅' : '⬜';
                                        this.print(`  ${status} ${a.icon} ${a.name} (${a.category})`);
                                    });
                                } else {
                                    this.print(`❌ No results found for '${args.slice(1).join(' ')}'.`, 'error');
                                }
                                break;
                            case 'info':
                                if (!args[1]) { this.print('❌ Enter an app ID: dw info [id]', 'error'); break; }
                                const appInfo = BerkeDW.apps.find(a => a.id === args[1]);
                                if (appInfo) {
                                    this.print(`📊 ${appInfo.name} INFORMATION\n${'═'.repeat(50)}\n` +
                                        `🆔 ID: ${appInfo.id}\n` +
                                        `📂 Category: ${appInfo.category}\n` +
                                        `📦 Status: ${appInfo.installed ? '✅ Installed' : '⬜ Not installed'}\n` +
                                        `${appInfo.installDate ? `📅 Installed: ${appInfo.installDate}` : ''}`);
                                } else {
                                    this.print(`❌ '${args[1]}' not found.`, 'error');
                                }
                                break;
                            default:
                                this.print(`❌ Invalid dw command: ${args[0]}`, 'error');
                        }
                        break;

                    case 'theme':
                        if (!args[0]) {
                            this.print(`🎨 THEMES\n${'═'.repeat(50)}\n` +
                                `Current: ${BerkeOS.store.theme}\n` +
                                `Usage: theme list | theme set [theme]\n` +
                                `Themes: ${Object.keys(Themes).join(', ')}`);
                            break;
                        }
                        if (args[0] === 'list') {
                            this.print(`🎨 AVAILABLE THEMES\n${'═'.repeat(50)}\n` +
                                Object.keys(Themes).map(t =>
                                    `  ${BerkeOS.store.theme === t ? '✅' : '⬜'} ${t}`
                                ).join('\n'));
                        } else if (args[0] === 'set' && args[1]) {
                            if (Themes[args[1]]) {
                                applyTheme(args[1]);
                                this.print(`✅ Theme '${args[1]}' applied.`, 'success');
                            } else {
                                this.print(`❌ Theme '${args[1]}' not found.`, 'error');
                            }
                        } else {
                            this.print('❌ Usage: theme list | theme set [theme]', 'error');
                        }
                        break;

                    case 'weather':
                        if (!args[0]) { this.print('❌ Enter a city: weather [city]', 'error'); break; }
                        if (!BerkeAI.apiKey || BerkeAI.apiKey.trim() === '') {
                            this.print('❌ API key required!', 'error');
                            break;
                        }
                        const weatherPrompt = `Give weather information for the city of ${args.join(' ')}. Include temperature, humidity, wind and general conditions.`;
                        try {
                            const weatherResult = await BerkeAI.ask(weatherPrompt);
                            if (weatherResult.success) {
                                this.print(`🌤️ ${args.join(' ')} HAVA DURUMU\n${'═'.repeat(50)}\n${weatherResult.reply}`);
                            } else {
                                this.print(`❌ Could not retrieve weather: ${weatherResult.message}`, 'error');
                            }
                        } catch (error) {
                            this.print(`❌ Error: ${error.message}`, 'error');
                        }
                        break;

                    case 'calc':
                        if (!args[0]) { this.print('❌ Enter an operation: calc [operation]', 'error'); break; }
                        try {
                            const calcExpr = args.join(' ').replace(/×/g, '*').replace(/÷/g, '/');
                            const calcResult = TerminalSafeMath.run(calcExpr);
                            this.print(`🧮 ${calcExpr} = ${calcResult}`, 'success');
                        } catch {
                            this.print('❌ Invalid operation!', 'error');
                        }
                        break;

                    case 'notepad':
                        openApp('notepad');
                        this.print('📝 Notepad opened.', 'success');
                        break;

                    case 'explorer':
                        openApp('explorer');
                        this.print('📁 File Explorer opened.', 'success');
                        break;

                    case 'settings':
                        openApp('settings');
                        this.print('⚙️ Settings opened.', 'success');
                        break;

                    case 'music':
                        openApp('music');
                        this.print('🎵 Music Player opened.', 'success');
                        break;

                    case 'info':
                        this.print(`📌 BERKEOS INFORMATION\n${'═'.repeat(50)}\n` +
                            `🆔 Version: v${CONFIG.version} "${CONFIG.codename}"\n` +
                            `📅 Build: ${CONFIG.build}\n` +
                            `👤 User: ${SystemUsers.displayName(BerkeOS.store.user)}\n` +
                            `🎨 Theme: ${BerkeOS.store.theme}\n` +
                            `🧠 AI Mode: ${BerkeAI.mode.toUpperCase()}\n` +
                            `🔑 API: ${BerkeAI.apiKey && BerkeAI.apiKey.trim() !== '' ? '✅' : '❌'}`);
                        break;

                    case 'joke': {
                        const sub = (args[0] || '').toLowerCase();
                        if (sub === 'stop') {
                            this.print(JokePranks.stop() ? '🛑 OK' : '—', 'info');
                            break;
                        }
                        if (sub === 'list') {
                            this.print('🎭 joke [name]  (' + BerkeCoin.JOKE_COST + ' BerkeCoin) · joke stop · Esc');
                            JokePranks.names().forEach(n => this.print('  • ' + n + ' — ' + JokePranks.label(n)));
                            break;
                        }
                        if (sub && !JokePranks.has(sub)) {
                            this.print('❌ Unknown prank: ' + sub + '. See `joke list`.', 'error');
                            break;
                        }
                        const cost = BerkeCoin.JOKE_COST;
                        if (!BerkeCoin.spend(cost)) {
                            this.print('💰 Not enough BerkeCoin! The `joke` command costs ' + cost + ' BerkeCoin, your balance: ' + BerkeCoin.get() + '. Collect coins in Frutiger Games!', 'error');
                            break;
                        }
                        const prank = sub || JokePranks.random();
                        this.print('🎭 ' + JokePranks.label(prank) + ' · ' + 'Press Esc or click to stop.', 'info');
                        this.print('🪙 -' + cost + ' BerkeCoin · remaining balance: ' + BerkeCoin.get(), 'info');
                        setTimeout(() => JokePranks.start(prank), 350);
                        break;
                    }

                    case 'fortune':
                        const fortunes = [
                            '🌅 Today is going to be a great day!',
                            '💡 A new idea awaits you.',
                            '🚀 The road to success starts today.',
                            '🌟 The stars are aligned with you.',
                            '🧠 Your mind is especially sharp today.',
                            '🎯 Focus on your goals, you will succeed.'
                        ];
                        this.print(`🔮 ${fortunes[Math.floor(Math.random() * fortunes.length)]}`);
                        break;

                    case 'history':
                        if (this.history.length === 0) {
                            this.print('📜 Command history is empty.');
                        } else {
                            this.print(`📜 COMMAND HISTORY\n${'═'.repeat(50)}`);
                            this.history.forEach((h, i) => {
                                this.print(`  ${String(i + 1).padStart(3)}. ${h}`);
                            });
                        }
                        break;

                    case 'alias':
                        if (!args[0]) {
                            this.print(`📌 ALIAS LIST\n${'═'.repeat(50)}`);
                            Object.entries(this.aliases).forEach(([alias, cmd]) => {
                                this.print(`  ${alias.padEnd(12)} → ${cmd}`);
                            });
                            break;
                        }
                        if (args[0] === 'add' && args[1] && args[2]) {
                            this.aliases[args[1]] = args.slice(2).join(' ');
                            this.print(`✅ '${args[1]}' → '${args.slice(2).join(' ')}' added.`, 'success');
                        } else if (args[0] === 'remove' && args[1]) {
                            delete this.aliases[args[1]];
                            this.print(`🗑️ '${args[1]}' removed.`, 'success');
                        } else {
                            this.print('❌ Usage: alias | alias add [name] [command] | alias remove [name]', 'error');
                        }
                        break;


                    case 'agent': {
                        if (!args[0]) {
                            this.print('❌ Usage: agent <task> | agent status | agent cancel | agent rollback', 'error');
                            break;
                        }
                        const sub = args[0].toLowerCase();
                        if (sub === 'status') {
                            this.print(`🤖 BERKEAGENT STATUS\n${'═'.repeat(50)}\n${BerkeAgent.statusText()}`);
                            break;
                        }
                        if (sub === 'cancel') {
                            const cancelled = BerkeAgent.cancelTask();
                            this.print(cancelled ? '⏹️ Agent task cancellation requested.' : '❌ No running Agent task.', cancelled ? 'success' : 'error');
                            break;
                        }
                        if (sub === 'rollback') {
                            const rolled = BerkeAgent.rollback();
                            this.print(rolled ? '↩️ Rolled back to the task\'s checkpoint.' : '❌ No task available to roll back.', rolled ? 'success' : 'error');
                            break;
                        }
                        if (!BerkeAI.apiKey || BerkeAI.apiKey.trim() === '') {
                            this.print('❌ API key required! Add it from Settings > API Key.', 'error');
                            break;
                        }
                        const task = args.join(' ');
                        const prevMode = BerkeAI.activeMode;
                        BerkeAI.setMode ? null : null;
                        BerkeAI.activeMode = 'agent';
                        this.print(`🤖 BerkeAgent is running: "${task}"`, 'info');
                        const agentCancelHandle = { cancel: () => BerkeAgent.cancelTask() };
                        this._activeCancel = agentCancelHandle;
                        try {
                            const result = await BerkeAI.ask(task);
                            if (result.success) {
                                if (result.actions && result.actions.length > 0) {
                                    result.actions.forEach(a => {
                                        const icon = a.result.ok ? '⚙️✅' : '⚙️❌';
                                        this.print(`${icon} ${a.name}(${JSON.stringify(a.args)}) → ${a.result.message}`, a.result.ok ? 'success' : 'error');
                                    });
                                }
                                if (result.reply) this.print(`🤖 BerkeAgent:\n${result.reply}`);
                                this.print(`📋 ${BerkeAgent.changeSummary()}`, 'info');
                            } else {
                                this.print(`❌ ${result.title}\n${result.message}`, 'error');
                            }
                        } catch (e) {
                            this.print(`❌ Agent error: ${e.message}`, 'error');
                        } finally {
                            BerkeAI.activeMode = prevMode;
                            this._activeCancel = null;
                        }
                        break;
                    }

                    case 'env': {
                        this.print(`🌱 ENVIRONMENT\n${'═'.repeat(50)}`);
                        Object.entries(this.env).forEach(([k, v]) => {
                            const masked = this._secretEnvKeys.some(s => k.toUpperCase().includes(s)) ? '********' : v;
                            this.print(`  ${k}=${masked}`);
                        });
                        break;
                    }
                    case 'set': {
                        if (!args[0] || !args[0].includes('=')) { this.print('❌ Usage: set NAME=value', 'error'); break; }
                        const eqIdx = args.join(' ').indexOf('=');
                        const full = args.join(' ');
                        const name = full.slice(0, eqIdx).trim();
                        const value = full.slice(eqIdx + 1).trim();
                        if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) { this.print('❌ Invalid variable name.', 'error'); break; }
                        this.env[name] = value;
                        this.print(`✅ ${name} set.`, 'success');
                        break;
                    }
                    case 'unset': {
                        if (!args[0]) { this.print('❌ Usage: unset NAME', 'error'); break; }
                        delete this.env[args[0]];
                        this.print(`✅ '${args[0]}' removed.`, 'success');
                        break;
                    }

                    case 'jobs':
                        if (this.jobs.length === 0) { this.print('📭 No jobs.'); break; }
                        this.jobs.forEach(j => this.print(`[${j.id}] ${j.status.padEnd(8)} ${j.cmd}`));
                        break;
                    case 'fg': {
                        const id = parseInt(args[0], 10);
                        const job = id ? this.jobs.find(j => j.id === id) : this.jobs[this.jobs.length - 1];
                        if (!job) { this.print('❌ Job not found.', 'error'); break; }
                        this.print(`[${job.id}] ${job.status}: ${job.cmd}`);
                        if (job.output) this.print(job.output);
                        break;
                    }
                    case 'bg': {
                        const bgId = parseInt(args[0], 10);
                        const bgJob = bgId ? this.jobs.find(j => j.id === bgId) : this.jobs[this.jobs.length - 1];
                        this.print(bgJob ? `[${bgJob.id}] ${bgJob.cmd} &` : '❌ Job not found.', bgJob ? 'info' : 'error');
                        break;
                    }

                    case 'man': {
                        if (!args[0]) { this.print('❌ Usage: man [command]', 'error'); break; }
                        let target = args[0].toLowerCase();
                        if (this.aliases[target]) target = this.aliases[target].split(' ')[0];
                        const meta = this.commands[target];
                        if (!meta) { this.print(`❌ No manual entry for '${args[0]}'.`, 'error'); break; }
                        const argNames = (meta.usage.match(/\[[^\]]+\]|<[^>]+>/g) || []);
                        this.print(
                            `MANUAL: ${target.toUpperCase()}\n${'═'.repeat(50)}\n` +
                            `NAME\n    ${target} — ${meta.desc}\n\n` +
                            `USAGE\n    ${meta.usage}\n\n` +
                            (argNames.length ? `ARGUMENTS\n${argNames.map(a => `    ${a}`).join('\n')}\n\n` : '') +
                            `CATEGORY\n    ${meta.category}\n\n` +
                            `EXAMPLE\n    ${meta.usage.replace(/\[[^\]]+\]/g, '...').replace(/<[^>]+>/g, '...')}`
                        );
                        break;
                    }

                    case 'which':
                    case 'whereis': {
                        if (!args[0]) { this.print(`❌ Usage: ${cmd} [command]`, 'error'); break; }
                        let q = args[0].toLowerCase();
                        const isAlias = !!this.aliases[q];
                        const resolved = isAlias ? this.aliases[q].split(' ')[0] : q;
                        const lines = [];
                        if (this.commands[resolved]) {
                            lines.push(`${q}: BerkeCMD builtin${isAlias ? ` (alias → ${resolved})` : ''} — bin: C:\\BerkeOS\\bin\\${resolved}.cmd`);
                        }
                        if (typeof BerkeOS !== 'undefined' && BerkeOS.apps && BerkeOS.apps[q]) {
                            lines.push(`${q}: registered application (BerkeOS.apps)`);
                        }
                        this.print(lines.length ? lines.join('\n') : `❌ '${args[0]}' not found in BerkeOS.`, lines.length ? '' : 'error');
                        break;
                    }

                    case 'script': {
                        if (args[0] !== 'run' || !args[1]) { this.print('❌ Usage: script run [file]', 'error'); break; }
                        const scriptContent = VirtualFS.readFile(args[1]);
                        if (scriptContent === null) { this.print(`❌ '${args[1]}' not found.`, 'error'); break; }
                        const scriptLines = scriptContent.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'));
                        const MAX_SCRIPT_COMMANDS = 200;
                        if (scriptLines.length > MAX_SCRIPT_COMMANDS) {
                            this.print(`❌ Script has too many commands (${scriptLines.length} > ${MAX_SCRIPT_COMMANDS}).`, 'error');
                            break;
                        }
                        this.print(`📜 Running script '${args[1]}' (${scriptLines.length} commands)...`, 'info');
                        let cancelled = false;
                        this._activeCancel = { cancel: () => { cancelled = true; } };
                        let ran = 0;
                        for (const line of scriptLines) {
                            if (cancelled) { this.print('⏹️ Script cancelled.', 'info'); break; }
                            this.print(`$ ${line}`);
                            await this.executeCommandCaptured(line);
                            ran++;
                        }
                        this._activeCancel = null;
                        this.print(`📜 Script finished: ${ran}/${scriptLines.length} commands executed.`, 'success');
                        break;
                    }

                    case 'du': {
                        const target = args[0] || null;
                        if (!target) {
                            const bytes = VirtualFS.getSize();
                            this.print(`📦 ${VirtualFS.getPathString()}  ${VirtualFS.formatSize(bytes)}`);
                            break;
                        }
                        const stat = VirtualFS.getStats(target);
                        if (!stat) { this.print(`❌ '${target}' not found.`, 'error'); break; }
                        if (stat.type === 'folder') {
                            this.print(`📦 ${target}  ${VirtualFS.formatSize(VirtualFS.getSize(target))}`);
                        } else {
                            this.print(`📦 ${target}  ${stat.size}`);
                        }
                        break;
                    }
                    case 'df': {
                        const dfHw = await RealHW.collect();
                        if (!dfHw.storage) { this.print('ℹ️ Storage information is not available in this browser.', 'info'); break; }
                        const dfFree = Math.max(0, dfHw.storage.quota - dfHw.storage.usage);
                        const dfPct = dfHw.storage.quota ? Math.round(dfHw.storage.usage / dfHw.storage.quota * 100) : 0;
                        this.print(
                            `💾 FILESYSTEM USAGE\n${'═'.repeat(50)}\n` +
                            `Filesystem       Size      Used      Available\n` +
                            `BerkeOS-VFS      ${RealHW.fmtBytes(dfHw.storage.quota).padEnd(9)} ${RealHW.fmtBytes(dfHw.storage.usage).padEnd(9)} ${RealHW.fmtBytes(dfFree)} (%${dfPct} used)\n` +
                            `ℹ️ Browser storage quota, not your physical disk.`
                        );
                        break;
                    }

                    case 'permissions': {
                        if (typeof AppPermissions === 'undefined') { this.print('❌ Permission system not available.', 'error'); break; }
                        this.print(`🔐 APP PERMISSIONS\n${'═'.repeat(50)}`);
                        Object.keys(AppPermissions.APPS).forEach(appId => {
                            const kinds = AppPermissions.APPS[appId].kinds || [];
                            const grants = kinds.map(k => `${k}:${AppPermissions.get(appId, k) ? '✅' : '❌'}`).join(' ');
                            this.print(`  ${AppPermissions.appName(appId).padEnd(20)} ${grants}`);
                        });
                        break;
                    }
                    case 'chmod': {
                        if (!args[0] || !args[1]) { this.print('❌ Usage: chmod [file] [rwxrwxrwx]', 'error'); break; }
                        const dirNode = VirtualFS.getCurrentDir();
                        const targetNode = dirNode && dirNode.children && dirNode.children[args[0]];
                        if (!targetNode) { this.print(`❌ '${args[0]}' not found.`, 'error'); break; }
                        targetNode.permissions = args[1];
                        if (VirtualFS.scheduleSave) VirtualFS.scheduleSave();
                        this.print(`✅ '${args[0]}' permissions set to ${args[1]}.`, 'success');
                        break;
                    }

                    case 'app': {
                        if (typeof AppPackageManager === 'undefined') { this.print('❌ Package manager not available.', 'error'); break; }
                        const sub = args[0];
                        if (!sub || sub === 'list') {
                            const apps = await AppPackageManager.getInstalledApps();
                            if (!apps.length) { this.print('📦 No packages installed.', 'info'); break; }
                            this.print(`📦 INSTALLED PACKAGES\n${'═'.repeat(50)}`);
                            apps.forEach(e => this.print(`  ${e.manifest.id.padEnd(28)} v${e.manifest.version.padEnd(10)} ${e.manifest.name}`));
                        } else if (sub === 'info') {
                            const info = AppPackageManager.getAppInfo(args[1]);
                            if (!info) { this.print(`❌ '${args[1]}' is not installed.`, 'error'); break; }
                            const m = info.manifest;
                            this.print(`📦 ${m.name} (${m.id})\nVersion: ${m.version}\nAuthor: ${m.author || '-'}\nDescription: ${m.description || '-'}\nPermissions: ${(m.permissions || []).join(', ') || 'none'}\nFile types: ${(m.fileTypes || []).join(', ') || 'none'}\nInstalled: ${info.installedAt}`);
                        } else if (sub === 'install') {
                            this.print('ℹ️ Use Settings → Applications → "Paket Kur" (file picker) or drag a .bko into Explorer — the terminal cannot read local disk files directly.', 'info');
                            if (typeof AppPackageManager.promptInstallFromDisk === 'function') AppPackageManager.promptInstallFromDisk();
                        } else if (sub === 'remove') {
                            if (!args[1]) { this.print('❌ Usage: app remove <id>', 'error'); break; }
                            const res = await AppPackageManager.uninstallPackage(args[1]);
                            this.print(res.ok ? `✅ Removed '${args[1]}'.` : `❌ ${(res.errors || []).join(' ')}`, res.ok ? 'success' : 'error');
                        } else if (sub === 'update') {
                            this.print('ℹ️ Use Settings → Applications → "Update" (file picker) — the terminal cannot read local disk files directly.', 'info');
                            if (typeof AppPackageManager.promptInstallFromDisk === 'function') AppPackageManager.promptInstallFromDisk();
                        } else {
                            this.print('❌ Usage: app [list|info <id>|install <file>|remove <id>|update <file>]', 'error');
                        }
                        break;
                    }
                    case 'assoc': {
                        if (typeof FileAssociations === 'undefined') { this.print('❌ File associations not available.', 'error'); break; }
                        await FileAssociations.load();
                        const sub = args[0];
                        if (!sub || sub === 'list') {
                            const exts = Object.keys(FileAssociations.overrides);
                            if (!exts.length) { this.print('ℹ️ No custom associations set (built-in defaults are active).', 'info'); break; }
                            this.print(`🔗 FILE ASSOCIATIONS\n${'═'.repeat(50)}`);
                            exts.forEach(ext => this.print(`  .${ext.padEnd(10)} → ${FileAssociations.overrides[ext]}`));
                        } else if (sub === 'get') {
                            if (!args[1]) { this.print('❌ Usage: assoc get <extension>', 'error'); break; }
                            const app = FileAssociations.getAssociatedApp(args[1]);
                            this.print(app ? `.${args[1]} → ${app}` : `❌ No application known for .${args[1]}`, app ? 'success' : 'error');
                        } else if (sub === 'set') {
                            if (!args[1] || !args[2]) { this.print('❌ Usage: assoc set <extension> <appId>', 'error'); break; }
                            FileAssociations.setDefaultApp(args[1], args[2]);
                            this.print(`✅ .${args[1]} → ${args[2]}`, 'success');
                        } else if (sub === 'remove') {
                            if (!args[1]) { this.print('❌ Usage: assoc remove <extension>', 'error'); break; }
                            const ok = FileAssociations.unregisterAssociation(args[1]);
                            this.print(ok ? `✅ Removed override for .${args[1]}.` : `ℹ️ No override was set for .${args[1]}.`, ok ? 'success' : 'info');
                        } else {
                            this.print('❌ Usage: assoc [list|get <ext>|set <ext> <app>|remove <ext>]', 'error');
                        }
                        break;
                    }
                    case 'workspace': {
                        const sub = args[0] || 'list', nm = args.slice(1).join(' ');
                        Workspaces.ensure().then(async () => {
                            if (sub === 'list') this.print(Workspaces.ws.length ? Workspaces.ws.map(w => `  🧩 ${w.name}  (${w.state.windows.length} apps)`).join('\n') : 'No workspaces. Use: workspace save <name>', 'info');
                            else if (sub === 'save' && nm) { const w = await Workspaces.saveWorkspace(nm); this.print(w ? `✅ Saved workspace '${nm}'.` : '❌ Nothing to save.', w ? 'success' : 'error'); }
                            else if (sub === 'load' && nm) { const ok = await Workspaces.loadWorkspace(nm); this.print(ok ? `✅ Loaded '${nm}'.` : `❌ No workspace '${nm}'.`, ok ? 'success' : 'error'); }
                            else if (sub === 'rm' && nm) { const w = Workspaces.find(nm); if (w) { await Workspaces.remove(w.id, 'ws'); this.print(`✅ Removed '${nm}'.`, 'success'); } else this.print(`❌ No workspace '${nm}'.`, 'error'); }
                            else this.print('❌ Usage: workspace [list|save <name>|load <name>|rm <name>]', 'error');
                        });
                        break;
                    }
                    case 'group': {
                        const sub = args[0] || 'list', nm = args.slice(1).join(' ');
                        Workspaces.ensure().then(async () => {
                            if (sub === 'list') this.print(Workspaces.groups.length ? Workspaces.groups.map(g => `  🪟 ${g.name}  (${g.windows.length} windows)`).join('\n') : 'No groups. Create one in the Workspaces app.', 'info');
                            else if (sub === 'launch' && nm) { const ok = await Workspaces.launchGroup(nm); this.print(ok ? `✅ Launched '${nm}'.` : `❌ No group '${nm}'.`, ok ? 'success' : 'error'); }
                            else this.print('❌ Usage: group [list|launch <name>]', 'error');
                        });
                        break;
                    }
                    case 'automation': {
                        Automation.load();
                        const sub = args[0] || 'list', nm = args.slice(1).join(' ').toLowerCase();
                        if (sub === 'list') this.print(Automation.rules.length ? Automation.rules.map(r => `  ${r.enabled ? '🟢' : '⚪'} ${r.name}  [${r.when.type}] ×${r.runs || 0}`).join('\n') : 'No rules. Open the Automation Center.', 'info');
                        else if (sub === 'run' && nm) { const r = Automation.rules.find(x => x.name.toLowerCase() === nm); if (r) { Automation.run(r, true); this.print(`✅ Ran '${r.name}'.`, 'success'); } else this.print(`❌ No rule '${nm}'.`, 'error'); }
                        else this.print('❌ Usage: automation [list|run <name>]', 'error');
                        break;
                    }
                    case 'tag': {
                        const sub = args[0] || 'list';
                        if (sub === 'list') { const all = FileTags.all(); this.print(Object.keys(all).length ? Object.keys(all).sort().map(k => `  #${k} (${all[k]})`).join('\n') : 'No tags yet. Use: tag add <file> <tag,tag>', 'info'); }
                        else if (sub === 'add' && args[1] && args[2]) { const cur = FileTags.get(VirtualFS.currentPath, args[1]); if (!FileTags.nodeAt(VirtualFS.currentPath, args[1])) { this.print(`❌ '${args[1]}' not found here.`, 'error'); break; } FileTags.set(VirtualFS.currentPath, args[1], cur.concat(FileTags.parseList(args.slice(2).join(',')))); VirtualFS.scheduleSave(); this.print(`✅ ${args[1]}: ${FileTags.get(VirtualFS.currentPath, args[1]).map(x => '#' + x).join(' ')}`, 'success'); }
                        else if (sub === 'rm' && args[1] && args[2]) { const rm = args.slice(2).join(' ').replace(/^#/, '').toLowerCase(); FileTags.set(VirtualFS.currentPath, args[1], FileTags.get(VirtualFS.currentPath, args[1]).filter(x => x.toLowerCase() !== rm)); VirtualFS.scheduleSave(); this.print('✅ Done.', 'success'); }
                        else if (sub === 'search' && args[1]) { const r = FileTags.search(args.slice(1).join(' ')); this.print(r.length ? r.map(x => `  ${x.type === 'folder' ? '📁' : '📄'} ${x.dirPath.concat(x.name).join('/')}  ${x.tags.map(t => '#' + t).join(' ')}`).join('\n') : 'No matches.', 'info'); }
                        else this.print('❌ Usage: tag [list|add <file> <tag,tag>|rm <file> <tag>|search <tag>]', 'error');
                        break;
                    }
                    case 'repair': {
                        const sub = args[0] || 'scan';
                        LazyLoader.ensure('repairassistant').then(() => RepairAssistant.scan()).then(async (list) => {
                            list = list || RepairAssistant.problems || [];
                            this.print(list.length ? `Found: ${list.length} problem(s)\n` + list.map(p => `  ⚠️ [${RepairAssistant.catName(p.cat)}] ${p.title}${p.detail ? ' — ' + p.detail : ''}`).join('\n') : '✅ No problems found.', list.length ? 'info' : 'success');
                            if (sub === 'fix' && list.length) { const r = await RepairAssistant.repairAll(); this.print(`🛠️ Fixed ${r.fixed}/${r.total}. Remaining: ${r.left}`, 'success'); }
                            else if (list.length) this.print("Run 'repair fix' to repair all.", 'info');
                        });
                        break;
                    }
                    case 'netdiag': {
                        this.print('🌐 Running diagnostics…', 'info');
                        LazyLoader.ensure('netdiag').then(() => NetDiag.runAll()).then(() => {
                            const r = NetDiag.results; if (!r) return;
                            this.print([`Internet    ${r.internet ? '✓' : '✗'}`, `DNS         ${r.dns === 'ok' ? '✓' : r.dns}`, `Gateway     ${r.gateway.ok ? '✓' : '✗'} (virtual)`, `Latency     ${r.latency != null ? r.latency + ' ms' : '—'}`, `Connection  ${r.online ? 'Online' : 'Offline'}`].join('\n'), 'info');
                        });
                        break;
                    }
                    case 'sandbox': {
                        if (!args[0]) { this.print('❌ Usage: sandbox <file>', 'error'); break; }
                        Sandbox.openFromVfs(VirtualFS.currentPath.slice(), args.join(' '));
                        break;
                    }
                    case 'session': {
                        SessionRestore.restoreLastBoot().then(n => this.print(n ? `✅ Reopened ${n} window(s).` : 'ℹ️ Nothing to restore.', n ? 'success' : 'info'));
                        break;
                    }
                    case 'privacy': {
                        if (typeof AppPermissions === 'undefined') { this.print('❌ Permission system not available.', 'error'); break; }
                        const sub = args[0] || 'status';
                        if (sub === 'status') {
                            this.print(`🔐 PRIVACY STATUS\n${'═'.repeat(50)}`);
                            Object.keys(AppPermissions.APPS).forEach(appId => {
                                const kinds = AppPermissions.APPS[appId].kinds || [];
                                const grants = kinds.map(k => `${k}:${AppPermissions.get(appId, k)}`).join('  ');
                                this.print(`  ${AppPermissions.appName(appId).padEnd(20)} ${grants}`);
                            });
                        } else if (sub === 'apps') {
                            this.print(Object.keys(AppPermissions.APPS).map(id => `  ${AppPermissions.appName(id)} (${id})`).join('\n') || 'No apps registered.');
                        } else if (sub === 'reset') {
                            if (args[1]) {
                                const ok = AppPermissions.resetApp(args[1]);
                                this.print(ok ? `✅ Permissions reset for '${args[1]}'.` : `ℹ️ No stored permissions for '${args[1]}'.`, ok ? 'success' : 'info');
                            } else {
                                AppPermissions.resetAll();
                                this.print('✅ All app permissions reset.', 'success');
                            }
                        } else {
                            this.print('❌ Usage: privacy [status|apps|reset <app>]', 'error');
                        }
                        break;
                    }
                    case 'dev': {
                        const sub = args[0];
                        if (!sub) {
                            if (typeof DevMode === 'undefined') { this.print('❌ Developer Center not available.', 'error'); break; }
                            this.print(`🧑‍💻 Developer Mode: ${DevMode.isEnabled() ? 'ON' : 'OFF'}\nUsage: dev [mode [on|off]|diagnostics|apps|windows|vfs|performance]`, 'info');
                        } else if (sub === 'mode') {
                            if (typeof DevMode === 'undefined') { this.print('❌ Developer Center not available.', 'error'); break; }
                            const next = !DevMode.isEnabled();
                            if (args[1] === 'on') { DevMode.setEnabled(true); }
                            else if (args[1] === 'off') { DevMode.setEnabled(false); }
                            else { DevMode.setEnabled(next); }
                            this.print(`🧑‍💻 Developer Mode is now ${DevMode.isEnabled() ? 'ON' : 'OFF'}.`, 'success');
                        } else if (sub === 'diagnostics' || sub === 'apps' || sub === 'windows' || sub === 'vfs' || sub === 'performance') {
                            if (typeof openApp === 'function') openApp('devcenter');
                            if (typeof DeveloperCenter !== 'undefined') {
                                const map = { diagnostics: 'system', apps: 'apps', windows: 'windows', vfs: 'vfs', performance: 'performance' };
                                DeveloperCenter.switchTab(map[sub] || 'system');
                            }
                            this.print(`🧑‍💻 Opened Developer Center (${sub}).`, 'success');
                        } else {
                            this.print('❌ Usage: dev [mode|diagnostics|apps|windows|vfs|performance]', 'error');
                        }
                        break;
                    }

                    case 'help':
                        let h = `📚 BERKEOS COMMANDS\n${'═'.repeat(50)}\n\n`;
                        const categories = {};
                        for (const [k, v] of Object.entries(this.commands)) {
                            if (!categories[v.category]) categories[v.category] = [];
                            categories[v.category].push({ cmd: k, desc: v.desc });
                        }
                        for (const [category, cmds] of Object.entries(categories)) {
                            h += `┌── ${category} ──\n`;
                            cmds.forEach(c => {
                                h += `│  ${c.cmd.padEnd(15)} → ${c.desc}\n`;
                            });
                            h += `└─────────────────────────────────────\n\n`;
                        }
                        h += `📝 Total ${Object.keys(this.commands).length} commands`;
                        if (args[0]) {
                            const specific = this.commands[args[0]];
                            if (specific) {
                                h =
                                    `📖 ${args[0].toUpperCase()} - ${specific.desc}\n${'═'.repeat(50)}\n📌 Usage: ${specific.usage}\n📂 Category: ${specific.category}`;
                                this.printHtml(TerminalStyle.manHtml(args[0], specific), h);
                            } else {
                                this.print(`❌ Command '${args[0]}' not found.`, 'error');
                            }
                        } else {
                            this.printHtml(TerminalStyle.helpHtml(categories, Object.keys(this.commands).length), h);
                        }
                        break;

                    case 'clear':
                    case 'cls':
                        document.getElementById('terminal-output').innerHTML = '';
                        break;

                    case 'exit':
                        const win = document.querySelector('.window[data-app="terminal"]');
                        if (win) {
                            win.style.transition = 'all 0.3s ease';
                            win.style.transform = 'scale(0.9)';
                            win.style.opacity = '0';
                            setTimeout(() => { win.style.display = 'none'; }, 300);
                        }
                        break;

                    default:
                        this.print(`❌ Command '${cmd}' not found. Type 'help'.`, 'error');
                }
                return '';
            },

            print: function(text, type = '') {
                if (this.captureBuffer) this.captureBuffer.push(String(text));
                const output = document.getElementById('terminal-output');
                if (!output) return;

                const line = document.createElement('div');
                const tcls = { error: 't-error', success: 't-success', info: 't-info', cyan: 't-cyan', warn: 't-warn', warning: 't-warn' }[type] || '';
                line.className = 'terminal-line' + (tcls ? ' ' + tcls : '');
                line.innerHTML = TerminalStyle.decorate(TerminalStyle.colorize(text, type));
                output.appendChild(line);
                output.scrollTop = output.scrollHeight;
            },

            printHtml: function(html, plain, noCapture) {
                if (this.captureBuffer && !noCapture) this.captureBuffer.push(String(plain || ''));
                const output = document.getElementById('terminal-output');
                if (!output) return;
                const line = document.createElement('div');
                line.className = 't-block';
                line.innerHTML = TerminalStyle.decorate(html);
                output.appendChild(line);
                output.scrollTop = output.scrollHeight;
            }
        };

        const TerminalMatrix = {
            raf: null,
            canvas: null,
            keyHandler: null,

            start: function() {
                const bodyEl = document.querySelector('.window[data-app="terminal"] .terminal-body');
                if (!bodyEl || this.canvas) return;

                const canvas = document.createElement('canvas');
                canvas.className = 'terminal-matrix-canvas';
                bodyEl.appendChild(canvas);
                this.canvas = canvas;

                const ctx = canvas.getContext('2d');
                const dpr = window.devicePixelRatio || 1;
                const resize = () => {
                    canvas.width = bodyEl.clientWidth * dpr;
                    canvas.height = bodyEl.clientHeight * dpr;
                    ctx.setTransform(1, 0, 0, 1, 0, 0);
                    ctx.scale(dpr, dpr);
                };
                resize();

                const chars = 'アイウエオカキクケコサシスセソ0123456789BERKEOS';
                const fontSize = 14;
                const columns = Math.max(1, Math.floor(bodyEl.clientWidth / fontSize));
                const drops = new Array(columns).fill(1);

                const draw = () => {
                    if (!document.body.contains(canvas)) {
                        this.canvas = null;
                        this.raf = null;
                        return;
                    }
                    const w = bodyEl.clientWidth, h = bodyEl.clientHeight;
                    ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
                    ctx.fillRect(0, 0, w, h);
                    ctx.fillStyle = '#00FF66';
                    ctx.font = fontSize + 'px monospace';
                    drops.forEach((y, i) => {
                        const char = chars[Math.floor(Math.random() * chars.length)];
                        const x = i * fontSize;
                        ctx.fillText(char, x, y * fontSize);
                        if (y * fontSize > h && Math.random() > 0.975) {
                            drops[i] = 0;
                        }
                        drops[i]++;
                    });
                    this.raf = requestAnimationFrame(draw);
                };
                draw();

                this.keyHandler = (e) => {
                    e.preventDefault();
                    this.stop();
                };
                document.addEventListener('keydown', this.keyHandler, { once: true });

                BerkeCMD.print('🟩 Matrix started. Press any key to stop...', 'success');
            },

            stop: function() {
                if (this.raf) cancelAnimationFrame(this.raf);
                if (this.canvas) this.canvas.remove();
                if (this.keyHandler) document.removeEventListener('keydown', this.keyHandler);
                this.raf = null;
                this.canvas = null;
                this.keyHandler = null;
                setTimeout(() => {
                    const input = document.getElementById('terminal-input');
                    if (input) input.focus();
                }, 10);
            },

            neofetch: function(d) {
                d = d || {};
                const user = SystemUsers.displayName(BerkeOS.store.user);
                const L = RealHW.neofetchLines(d);
                return [
                    `${user}@BerkeOS`,
                    '─────────────────────────────',
                    `OS:      BerkeOS v7 Ultimate`,
                    `Kernel:  BerkeOS-Kernel (Build ${CONFIG.build})`,
                    `Uptime:  ${getBerkeOSUptime()}`,
                    `Shell:   BerkeCMD`,
                    `CPU:     ${L.cpu}`,
                    `GPU:     ${L.gpu}`,
                    `Memory:  ${L.mem}`,
                    `Disk:    ${L.disk}`,
                    `Network: ${L.net}`
                ].join('\n') + '\n';
            }
        };

        function handleTerminalKey(e) {
            const input = e.target;
            if (e.key === 'Enter') {
                const cmd = input.value;
                if (cmd.trim()) {
                    BerkeCMD.history.push(cmd);
                    BerkeCMD.historyIndex = BerkeCMD.history.length;
                    BerkeCMD.execute(cmd);
                } else {
                    BerkeCMD.echoCommand('');
                }
                input.value = '';
                setTimeout(() => input.focus(), 10);
            }
            if (e.key === 'ArrowUp') {
                e.preventDefault();
                if (BerkeCMD.historyIndex > 0) {
                    BerkeCMD.historyIndex--;
                    input.value = BerkeCMD.history[BerkeCMD.historyIndex] || '';
                }
            }
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                if (BerkeCMD.historyIndex < BerkeCMD.history.length - 1) {
                    BerkeCMD.historyIndex++;
                    input.value = BerkeCMD.history[BerkeCMD.historyIndex] || '';
                } else {
                    BerkeCMD.historyIndex = BerkeCMD.history.length;
                    input.value = '';
                }
            }
            if (e.key === 'Tab') {
                e.preventDefault();
                const raw = input.value;
                const parts = raw.split(/\s+/);
                if (parts.length <= 1) {
                    const cmd = raw.trim().toLowerCase();
                    const matches = Object.keys(BerkeCMD.commands).filter(c => c.startsWith(cmd));
                    if (matches.length === 1) {
                        input.value = matches[0] + ' ';
                    } else if (matches.length > 1) {
                        BerkeCMD.print(`📋 ${matches.join('  ')}`);
                    }
                    return;
                }
                const fragment = parts[parts.length - 1];
                try {
                    const candidates = VirtualFS.listDir().map(it => it.name);
                    const fileMatches = candidates.filter(n => n.toLowerCase().startsWith(fragment.toLowerCase()));
                    if (fileMatches.length === 1) {
                        parts[parts.length - 1] = fileMatches[0];
                        input.value = parts.join(' ');
                    } else if (fileMatches.length > 1) {
                        BerkeCMD.print(`📋 ${fileMatches.join('  ')}`);
                    }
                } catch (e) {  }
            }
        }

        document.addEventListener('keydown', function(e) {
            if (e.ctrlKey && (e.key === 'c' || e.key === 'C')) {
                const termInput = document.getElementById('terminal-input');
                if (!termInput || document.activeElement !== termInput) return;
                if (BerkeCMD._activeCancel && typeof BerkeCMD._activeCancel.cancel === 'function') {
                    e.preventDefault();
                    BerkeCMD._activeCancel.cancel();
                    BerkeCMD.print('^C', 'info');
                } else if (typeof BerkeAgent !== 'undefined' && BerkeAgent.currentTask) {
                    e.preventDefault();
                    BerkeAgent.cancelTask();
                    BerkeCMD.print('^C — Agent task cancellation requested.', 'info');
                }
            }
        });
