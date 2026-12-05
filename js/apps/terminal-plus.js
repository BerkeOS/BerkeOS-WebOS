(function () {
    'use strict';
    if (typeof BerkeCMD === 'undefined') return;
    const T = BerkeCMD;

    function tokenize(s) {
        const out = []; let cur = '', q = null, has = false;
        s = String(s);
        for (let i = 0; i < s.length; i++) {
            const c = s[i];
            if (q) {
                if (c === q) q = null;
                else if (c === '\\' && q === '"' && (s[i + 1] === '"' || s[i + 1] === '\\')) cur += s[++i];
                else cur += c;
            } else if (c === '"' || c === "'") { q = c; has = true; }
            else if (/\s/.test(c)) { if (cur || has) { out.push(cur); cur = ''; has = false; } }
            else cur += c;
        }
        if (cur || has) out.push(cur);
        return out;
    }

    function splitUnquoted(s, ops) {
        ops = ops.slice().sort((a, b) => b.length - a.length);
        const parts = [], seps = [];
        let cur = '', q = null;
        for (let i = 0; i < s.length; i++) {
            const c = s[i];
            if (q) {
                cur += c;
                if (c === '\\' && q === '"' && i + 1 < s.length) { cur += s[++i]; }
                else if (c === q) q = null;
                continue;
            }
            if (c === '"' || c === "'") { q = c; cur += c; continue; }
            const op = ops.find(o => s.startsWith(o, i));
            if (op) { parts.push(cur); seps.push(op); cur = ''; i += op.length - 1; continue; }
            cur += c;
        }
        parts.push(cur);
        return { parts, seps };
    }

    function quotesBalanced(s) {
        let q = null;
        for (let i = 0; i < s.length; i++) {
            const c = s[i];
            if (q) { if (c === '\\' && q === '"') i++; else if (c === q) q = null; }
            else if (c === '"' || c === "'") q = c;
        }
        return q === null;
    }

    function hasOperators(s) {
        if (!/[;|&>]/.test(s)) return false;
        return splitUnquoted(s, [';', '&&', '||', '|', '>>', '>']).seps.length > 0;
    }

    T._errN = 0; T._mute = false; T._quiet = false; T._failFlag = false;
    T._lastStatus = 0; T._busy = 0;
    const origPrint = T.print;
    T.print = function (text, type) {
        if (type === 'error') this._errN++;
        if (this._quiet) { if (this.captureBuffer) this.captureBuffer.push(String(text)); return; }
        if (this._mute) {
            if (type === 'error') {
                const cb = this.captureBuffer; this.captureBuffer = null;
                try { return origPrint.call(this, text, type); } finally { this.captureBuffer = cb; }
            }
            if (this.captureBuffer) this.captureBuffer.push(String(text));
            return;
        }
        return origPrint.call(this, text, type);
    };

    const origSubst = T._envSubst;
    T._envSubst = function (args) {
        return origSubst.call(this, args.map(a => a.replace(/\$\?/g, () => String(this._lastStatus || 0))));
    };

    function expandAlias(self, input) {
        let line = input.trim();
        for (let n = 0; n < 5; n++) {
            const m = /^(\S+)(\s+[\s\S]*)?$/.exec(line);
            if (!m) break;
            const a = self.aliases[m[1].toLowerCase()];
            if (!a || a.split(/\s+/)[0].toLowerCase() === m[1].toLowerCase()) break;
            line = (a + (m[2] || '')).trim();
        }
        return line;
    }

    T.executeCommand = async function (input, pipeInput = '') {
        const toks = tokenize(expandAlias(this, input));
        if (!toks.length) return '';
        const cmd = toks[0].toLowerCase();
        const args = this._envSubst(toks.slice(1));
        if (!this.commands[cmd]) {
            this.print(`❌ Command '${cmd}' not found. Type 'help'.`, 'error');
            return '';
        }
        this.updatePrompt();
        try { return (await this.runCommand(cmd, args, pipeInput)) || ''; }
        catch (e) { this.print(`❌ Error: ${e.message}`, 'error'); return ''; }
    };

    const origCaptured = T.executeCommandCaptured;
    T.executeCommandCaptured = async function (input, pipeInput = '') {
        if (!pipeInput && hasOperators(input)) { await this._runLine(input); return; }
        const toks = tokenize(expandAlias(this, input));
        if (!toks.length) return;
        const cmd = toks[0].toLowerCase();
        if (!this.commands[cmd]) {
            this.print(`❌ Command '${cmd}' not found. Type 'help'.`, 'error');
            return;
        }
        this.updatePrompt();
        await this.runCommand(cmd, this._envSubst(toks.slice(1)), pipeInput);
    };

    function writeRedirect(self, file, out, append) {
        if (!file) return false;
        const cur = VirtualFS.readFile(file);
        if (cur === null) return VirtualFS.createFile(file, out);
        VirtualFS.pushUndo();
        const next = append ? cur + (cur && !cur.endsWith('\n') ? '\n' : '') + out : out;
        return VirtualFS.writeFile(file, next);
    }

    async function runPipeline(self, text, outer) {
        const stages = splitUnquoted(text, ['|']).parts.map(s => s.trim());
        let redirect = null;
        const lastIdx = stages.length - 1;
        const r = splitUnquoted(stages[lastIdx], ['>>', '>']);
        if (r.parts.length > 1) {
            stages[lastIdx] = r.parts[0].trim();
            redirect = { append: r.seps[r.seps.length - 1] === '>>', file: tokenize(r.parts[r.parts.length - 1])[0] };
            if (!redirect.file) { self.print('❌ Syntax error: missing file after redirect.', 'error'); return false; }
        }
        let pipeIn = '', ok = true;
        for (let i = 0; i <= lastIdx; i++) {
            if (!stages[i]) { self.print('❌ Syntax error: empty command in pipeline.', 'error'); return false; }
            const capture = i < lastIdx || !!redirect;
            const saveMute = self._mute;
            if (capture) { self.captureBuffer = []; self._mute = true; }
            const e0 = self._errN; self._failFlag = false;
            try { await self.executeCommand(stages[i], pipeIn); }
            catch (e) { self.print('❌ Error: ' + e.message, 'error'); }
            ok = !(self._errN !== e0 || self._failFlag);
            if (capture) { pipeIn = self.captureBuffer.join('\n'); self.captureBuffer = outer; self._mute = saveMute; }
            else pipeIn = '';
        }
        if (redirect && ok) {
            if (writeRedirect(self, redirect.file, pipeIn, redirect.append)) {
                if (!outer) self.print(`✅ ${redirect.append ? 'Appended to' : 'Output written to'} '${redirect.file}'.`, 'success');
            } else { self.print(`❌ Could not write '${redirect.file}'.`, 'error'); ok = false; }
        }
        return ok;
    }

    T._runLine = async function (input) {
        const outer = this.captureBuffer;
        let ok = true;
        for (const stmt of splitUnquoted(String(input), [';']).parts) {
            if (!stmt.trim()) continue;
            const { parts, seps } = splitUnquoted(stmt, ['&&', '||']);
            ok = true;
            for (let i = 0; i < parts.length; i++) {
                const part = parts[i].trim();
                if (!part) { if (parts.length > 1) { this.print('❌ Syntax error near && / ||.', 'error'); this._lastStatus = 2; return false; } continue; }
                if (i > 0 && !(seps[i - 1] === '&&' ? ok : !ok)) continue;
                ok = await runPipeline(this, part, outer);
                this._lastStatus = ok ? 0 : 1;
            }
        }
        return ok;
    };

    T.execute = async function (input) {
        if (!input || input.trim() === '') { this.print(''); return; }
        this._busy++;
        try {
            const bg = /^([\s\S]*[^&\s])\s*&$/.exec(input.trim());
            if (bg && quotesBalanced(bg[1])) { this.runAsJob(bg[1].trim()); return; }
            await this._runLine(input);
        } finally { this._busy--; }
    };

    T.runCaptured = async function (input) {
        this.captureBuffer = [];
        this._busy++;
        try { if (input && input.trim()) await this._runLine(input); }
        catch (e) { this.print(`❌ Error: ${e.message}`, 'error'); }
        finally { this._busy--; }
        const result = this.captureBuffer ? this.captureBuffer.join('\n') : '';
        this.captureBuffer = null;
        return result;
    };

    const CRON_KEY = 'berkeos_cron_v1_';
    const CRON_DENY = /(^|[;&|]\s*)(factoryreset|sudo|root|unroot|uninstall|kill|taskkill|cron)\b/i;
    const cronUser = () => { try { return String(BerkeOS.store.user || 'default'); } catch (e) { return 'default'; } };
    const loadJobs = () => { try { const j = JSON.parse(localStorage.getItem(CRON_KEY + cronUser()) || '[]'); return Array.isArray(j) ? j : []; } catch (e) { return []; } };
    const saveJobs = j => { try { localStorage.setItem(CRON_KEY + cronUser(), JSON.stringify(j)); } catch (e) {} };
    const UNIT = { s: 1000, m: 60000, h: 3600000 };
    const fmtDur = ms => ms >= 3600000 ? Math.round(ms / 3600000) + 'h' : ms >= 60000 ? Math.round(ms / 60000) + 'm' : Math.round(ms / 1000) + 's';

    const EXTRA = {
        sleep: async function (args) {
            const sec = parseFloat(args[0]);
            if (!(sec >= 0) || sec > 30) { this.print('❌ Usage: sleep <0-30 seconds>', 'error'); return; }
            let cancelled = false;
            this._activeCancel = { cancel: () => { cancelled = true; } };
            const end = Date.now() + sec * 1000;
            while (!cancelled && Date.now() < end) await new Promise(r => setTimeout(r, Math.min(100, end - Date.now())));
            this._activeCancel = null;
        },

        test: async function (args) {
            const flag = args[0], name = args[1];
            if (!['-e', '-f', '-d'].includes(flag) || !name) { this.print('❌ Usage: test -e|-f|-d <name>', 'error'); return; }
            const st = VirtualFS.getStats(name);
            const yes = flag === '-e' ? !!st : flag === '-f' ? !!st && st.type === 'file' : !!st && st.type === 'folder';
            if (!yes) this._failFlag = true;
        },

        cron: async function (args) {
            const sub = (args[0] || 'list').toLowerCase();
            let jobs = loadJobs();
            if (sub === 'list') {
                if (!jobs.length) { this.print('⏰ No cron jobs. Add: cron add <10s|5m|1h> "<command>"'); return; }
                this.print(`⏰ CRON JOBS\n${'═'.repeat(50)}`);
                const now = Date.now();
                jobs.forEach(j => this.print(
                    `  #${j.id}  every ${fmtDur(j.every)}  ${j.enabled === false ? '(paused)' : 'next in ' + fmtDur(Math.max(0, j.next - now))}` +
                    `  last: ${j.status || '—'}\n      ${j.cmd}`));
                this.print('  (Runs only while BerkeOS is open and you are signed in.)');
            } else if (sub === 'add') {
                const m = /^(\d+)([smh])$/i.exec(args[1] || '');
                const cmd = args.slice(2).join(' ').trim();
                if (!m || !cmd) { this.print('❌ Usage: cron add <10s|5m|1h> "<command>"  (quote commands that contain && | > ;)', 'error'); return; }
                const every = parseInt(m[1], 10) * UNIT[m[2].toLowerCase()];
                if (every < 10000 || every > 86400000) { this.print('❌ Interval must be between 10s and 24h.', 'error'); return; }
                if (CRON_DENY.test(cmd)) { this.print('❌ That command cannot be scheduled.', 'error'); return; }
                if (jobs.length >= 20) { this.print('❌ At most 20 cron jobs.', 'error'); return; }
                const id = (jobs.reduce((a, j) => Math.max(a, j.id), 0)) + 1;
                jobs.push({ id, every, cmd, next: Date.now() + every, enabled: true, status: '', last: 0 });
                saveJobs(jobs);
                this.print(`✅ Job #${id} added: every ${fmtDur(every)} → ${cmd}`, 'success');
            } else if (['rm', 'remove', 'pause', 'resume', 'run'].includes(sub)) {
                const id = parseInt(args[1], 10);
                const job = jobs.find(j => j.id === id);
                if (!job) { this.print('❌ No such job. See: cron list', 'error'); return; }
                if (sub === 'rm' || sub === 'remove') { jobs = jobs.filter(j => j !== job); saveJobs(jobs); this.print(`🗑️ Job #${id} removed.`, 'success'); }
                else if (sub === 'pause') { job.enabled = false; saveJobs(jobs); this.print(`⏸️ Job #${id} paused.`, 'success'); }
                else if (sub === 'resume') { job.enabled = true; job.next = Date.now() + job.every; saveJobs(jobs); this.print(`▶️ Job #${id} resumed.`, 'success'); }
                else { await this._runLine(job.cmd); }
            } else {
                this.print('❌ Usage: cron [list|add <interval> "<cmd>"|rm <id>|pause <id>|resume <id>|run <id>]', 'error');
            }
        }
    };

    Object.assign(T.commands, {
        sleep: { desc: 'Waits for N seconds (0-30). Handy with &&', usage: 'sleep <seconds>', category: 'Other' },
        test:  { desc: 'Checks a file/folder; sets $? (use with && / ||)', usage: 'test -e|-f|-d <name>', category: 'Other' },
        cron:  { desc: 'Scheduled commands while BerkeOS is open', usage: 'cron [list|add <10s|5m|1h> "<cmd>"|rm|pause|resume|run <id>]', category: 'System' }
    });

    const origRun = T.runCommand;
    T.runCommand = async function (cmd, args, pipeInput) {
        if (Object.prototype.hasOwnProperty.call(EXTRA, cmd)) return EXTRA[cmd].call(this, args, pipeInput);
        return origRun.call(this, cmd, args, pipeInput);
    };

    if (!window.__berkeCronTimer) {
        let running = false;
        window.__berkeCronTimer = setInterval(async () => {
            if (running || T._busy > 0 || typeof VirtualFS === 'undefined') return;
            try { if (!BerkeOS.store.user) return; } catch (e) { return; }
            const jobs = loadJobs();
            const now = Date.now();
            const job = jobs.find(j => j.enabled !== false && now >= j.next);
            if (!job) return;
            running = true;
            const savedPath = VirtualFS.currentPath.slice();
            const e0 = T._errN;
            try {
                VirtualFS.currentPath = ['Kullanıcılar', VirtualFS.homeName()];
                T._quiet = true;
                await T.runCaptured(job.cmd);
                job.status = (T._errN !== e0 || T._failFlag ? 'failed ' : 'ok ') + new Date().toTimeString().slice(0, 5);
            } catch (e) { job.status = 'failed ' + new Date().toTimeString().slice(0, 5); }
            finally {
                T._quiet = false;
                VirtualFS.currentPath = savedPath;
                job.last = now; job.next = Date.now() + job.every;
                saveJobs(jobs.map(j => j.id === job.id ? job : j));
                try { T.updatePrompt(); } catch (e) {}
                running = false;
            }
        }, 5000);
    }

    if (typeof module !== 'undefined' && module.exports) module.exports = { tokenize, splitUnquoted, quotesBalanced, hasOperators };
})();
