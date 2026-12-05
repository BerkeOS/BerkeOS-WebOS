
const GitSim = {
    _cache: {},

    _pathKey: function() {
        return VirtualFS.getPathString();
    },
    _dbKey: function(pathKey) {
        return (typeof SystemUsers !== 'undefined' ? SystemUsers.prefix() : '') + 'gitsim_' + pathKey;
    },

    _load: async function() {
        const pathKey = this._pathKey();
        if (this._cache[pathKey]) return this._cache[pathKey];
        const stored = await BerkeDB.get(this._dbKey(pathKey));
        this._cache[pathKey] = stored || null;
        return this._cache[pathKey];
    },

    _save: async function(repo) {
        const pathKey = this._pathKey();
        this._cache[pathKey] = repo;
        await BerkeDB.set(this._dbKey(pathKey), repo).catch(() => {});
    },

    _snapshot: function() {
        const dir = VirtualFS.getCurrentDir();
        const snap = {};
        if (!dir || !dir.children) return snap;
        for (const [name, node] of Object.entries(dir.children)) {
            if (node.type === 'file') snap[name] = node.content || '';
        }
        return snap;
    },

    init: async function() {
        const existing = await this._load();
        if (existing) {
            return { ok: false, message: `This folder is already a Git repository (${existing.commits.length} commits).` };
        }
        const repo = { branch: 'main', createdAt: new Date().toISOString(), commits: [], staged: false };
        await this._save(repo);
        return { ok: true, message: `Initialized empty Git repository: ${this._pathKey()}\\.git` };
    },

    _requireRepo: async function() {
        const repo = await this._load();
        if (!repo) return null;
        return repo;
    },

    status: async function() {
        const repo = await this._requireRepo();
        if (!repo) return { ok: false, message: 'This is not a Git repository. Run "git init" first.' };

        const current = this._snapshot();
        const last = repo.commits.length ? repo.commits[repo.commits.length - 1].files : {};

        const added = [], modified = [], deleted = [];
        for (const name of Object.keys(current)) {
            if (!(name in last)) added.push(name);
            else if (last[name] !== current[name]) modified.push(name);
        }
        for (const name of Object.keys(last)) {
            if (!(name in current)) deleted.push(name);
        }

        return { ok: true, branch: repo.branch, added, modified, deleted, clean: !added.length && !modified.length && !deleted.length };
    },

    add: async function() {
        const repo = await this._requireRepo();
        if (!repo) return { ok: false, message: 'This is not a Git repository. Run "git init" first.' };
        repo.staged = true;
        await this._save(repo);
        return { ok: true, message: 'Changes staged for commit. Note: in the BerkeOS Git simulation, "add" covers the whole folder.' };
    },

    commit: async function(message) {
        const repo = await this._requireRepo();
        if (!repo) return { ok: false, message: 'This is not a Git repository. Run "git init" first.' };
        if (!message) return { ok: false, message: 'Commit message required: git commit -m "message"' };

        const st = await this.status();
        if (st.clean && repo.commits.length) {
            return { ok: false, message: 'Nothing to commit.' };
        }

        const commitObj = {
            id: (Date.now().toString(36) + crypto.getRandomValues(new Uint32Array(1))[0].toString(36)).slice(0, 8),
            message,
            ts: new Date().toISOString(),
            files: this._snapshot()
        };
        repo.commits.push(commitObj);
        repo.staged = false;
        await this._save(repo);
        return { ok: true, message: `[${repo.branch} ${commitObj.id}] ${message}`, commit: commitObj };
    },

    log: async function() {
        const repo = await this._requireRepo();
        if (!repo) return { ok: false, message: 'This is not a Git repository. Run "git init" first.' };
        return { ok: true, commits: repo.commits.slice().reverse(), branch: repo.branch };
    },

    _lineDiff: function(oldText, newText) {
        const oldLines = (oldText || '').split('\n');
        const newLines = (newText || '').split('\n');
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
            if (oldLines[i] === newLines[j]) { out.push('  ' + oldLines[i]); i++; j++; }
            else if (dp[i + 1][j] >= dp[i][j + 1]) { out.push('- ' + oldLines[i]); i++; }
            else { out.push('+ ' + newLines[j]); j++; }
        }
        while (i < n) { out.push('- ' + oldLines[i]); i++; }
        while (j < m) { out.push('+ ' + newLines[j]); j++; }
        return out;
    },


    getStates: async function() {
        const repo = await this._requireRepo();
        if (!repo) return { ok: false, message: 'This is not a Git repository. Run "git init" first.' };
        const states = [{ id: 'working', label: null, ts: new Date().toISOString(), files: this._snapshot() }];
        repo.commits.slice().reverse().forEach(c => states.push({ id: c.id, label: c.message, ts: c.ts, files: c.files }));
        return { ok: true, states, branch: repo.branch, path: this._pathKey() };
    },

    diffOps: function(oldText, newText) {
        const A = (oldText || '').split('\n'), B = (newText || '').split('\n');
        let pre = 0;
        while (pre < A.length && pre < B.length && A[pre] === B[pre]) pre++;
        let suf = 0;
        while (suf < A.length - pre && suf < B.length - pre && A[A.length - 1 - suf] === B[B.length - 1 - suf]) suf++;
        const a = A.slice(pre, A.length - suf), b = B.slice(pre, B.length - suf);
        const ops = [];
        for (let i = 0; i < pre; i++) ops.push({ t: ' ', s: A[i], a: i + 1, b: i + 1 });
        const n = a.length, m = b.length;
        if (n * m > 4000000) {
            a.forEach((x, i) => ops.push({ t: '-', s: x, a: pre + i + 1, b: 0 }));
            b.forEach((x, j) => ops.push({ t: '+', s: x, a: 0, b: pre + j + 1 }));
        } else {
            const dp = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
            for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
                dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
            let i = 0, j = 0;
            while (i < n && j < m) {
                if (a[i] === b[j]) { ops.push({ t: ' ', s: a[i], a: pre + i + 1, b: pre + j + 1 }); i++; j++; }
                else if (dp[i + 1][j] >= dp[i][j + 1]) { ops.push({ t: '-', s: a[i], a: pre + i + 1, b: 0 }); i++; }
                else { ops.push({ t: '+', s: b[j], a: 0, b: pre + j + 1 }); j++; }
            }
            while (i < n) { ops.push({ t: '-', s: a[i], a: pre + i + 1, b: 0 }); i++; }
            while (j < m) { ops.push({ t: '+', s: b[j], a: 0, b: pre + j + 1 }); j++; }
        }
        for (let k = 0; k < suf; k++) { const ai = A.length - suf + k, bi = B.length - suf + k; ops.push({ t: ' ', s: A[ai], a: ai + 1, b: bi + 1 }); }
        return ops;
    },

    diff: async function(filename) {
        const repo = await this._requireRepo();
        if (!repo) return { ok: false, message: 'This is not a Git repository. Run "git init" first.' };
        if (!repo.commits.length) return { ok: false, message: 'No commits yet.' };

        const lastCommit = repo.commits[repo.commits.length - 1];
        const current = this._snapshot();

        if (filename) {
            const oldContent = lastCommit.files[filename] || '';
            const newContent = current[filename] || '';
            if (oldContent === newContent) return { ok: true, lines: [], message: `No changes for '${filename}'.` };
            return { ok: true, lines: this._lineDiff(oldContent, newContent), filename };
        }

        const allLines = [];
        const names = new Set([...Object.keys(lastCommit.files), ...Object.keys(current)]);
        for (const name of names) {
            const oldC = lastCommit.files[name] || '';
            const newC = current[name] || '';
            if (oldC !== newC) {
                allLines.push(`--- ${name} ---`);
                allLines.push(...this._lineDiff(oldC, newC));
                allLines.push('');
            }
        }
        if (!allLines.length) return { ok: true, lines: [], message: 'No difference from the last commit.' };
        return { ok: true, lines: allLines };
    }
};

window.GitSim = GitSim;
