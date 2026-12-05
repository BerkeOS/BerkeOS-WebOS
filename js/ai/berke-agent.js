const BerkeAgent = {
    STATES: {
        IDLE: 'IDLE',
        PLANNING: 'PLANNING',
        WAITING_APPROVAL: 'WAITING_APPROVAL',
        EXECUTING: 'EXECUTING',
        VERIFYING: 'VERIFYING',
        FIXING: 'FIXING',
        COMPLETED: 'COMPLETED',
        FAILED: 'FAILED',
        CANCELLED: 'CANCELLED'
    },
    MAX_RETRIES: 3,

    MODIFICATION_TOOLS: [
        'write_file', 'create_file', 'delete_file', 'move_path', 'copy_path',
        'insert_editor_text', 'replace_editor_selection', 'replace_editor_range',
        'apply_editor_patch', 'set_editor_content', 'save_editor_file'
    ],

    currentTask: null,
    history: [],
    _HISTORY_LIMIT: 10,

    startTask: function(request) {
        if (this.currentTask && this.currentTask.status === 'running') {
            this._finish(this.currentTask, 'completed', this.STATES.COMPLETED, '(yeni istekle üstü çizildi)');
        }
        const task = {
            id: Date.now(),
            request: String(request || '').slice(0, 500),
            status: 'running',
            state: this.STATES.EXECUTING,
            plan: [],
            currentStep: -1,
            checkpoint: (typeof VirtualFS !== 'undefined') ? VirtualFS._snapshotState() : null,
            log: [],
            filesChanged: [],
            commandsExecuted: [],
            verification: [],
            verifiedHashes: {},
            retries: 0,
            retryLimitReached: false,
            cancelled: false,
            error: null,
            startedAt: new Date().toISOString(),
            completedAt: null
        };
        this.currentTask = task;
        if (typeof updateAgentStatusUI === 'function') updateAgentStatusUI();
        return task;
    },

    setPlan: function(steps) {
        if (!this.currentTask) return;
        this.currentTask.plan = (steps || []).map((s, i) => ({
            id: i + 1,
            description: s.label || s.name,
            tool: s.name,
            args: s.args,
            status: 'PENDING',
            result: null
        }));
        this.currentTask.state = this.STATES.WAITING_APPROVAL;
        if (typeof updateAgentStatusUI === 'function') updateAgentStatusUI();
    },

    setState: function(state) {
        if (!this.currentTask || !this.STATES[state]) return;
        this.currentTask.state = this.STATES[state];
        if (typeof updateAgentStatusUI === 'function') updateAgentStatusUI();
    },

    beginExecution: function() {
        if (!this.currentTask) return;
        this.currentTask.state = this.STATES.EXECUTING;
        this.currentTask.currentStep = 0;
        if (typeof updateAgentStatusUI === 'function') updateAgentStatusUI();
    },

    logStep: function(toolName, args, result) {
        if (!this.currentTask) return;
        this.currentTask.log.push({
            tool: toolName,
            args: args,
            ok: !!(result && result.ok),
            summary: result && result.message ? String(result.message).slice(0, 300) : '',
            ts: Date.now()
        });

        const step = this.currentTask.plan[this.currentTask.log.length - 1];
        if (step) {
            step.status = (result && result.ok) ? 'COMPLETED' : 'FAILED';
            step.result = result;
            this.currentTask.currentStep = this.currentTask.log.length;
        }

        this._trackChange(toolName, args);
        if (typeof updateAgentStatusUI === 'function') updateAgentStatusUI();
    },

    _trackChange: function(toolName, args) {
        const t = this.currentTask;
        const fileOps = {
            create_file: 'created', write_file: 'modified', delete_file: 'deleted',
            move_path: 'moved', copy_path: 'copied',
            insert_editor_text: 'modified', replace_editor_selection: 'modified',
            replace_editor_range: 'modified', apply_editor_patch: 'modified',
            set_editor_content: 'modified'
        };
        if (fileOps[toolName]) {
            const name = args && (args.name || args.dest || args.source);
            if (name) t.filesChanged.push({ op: fileOps[toolName], name });
        }
        if (toolName === 'run_terminal_command' && args && args.command) {
            t.commandsExecuted.push(args.command);
        }
    },

    recordVerification: function(file, ok, detail) {
        if (!this.currentTask) return { limitReached: false };
        this.currentTask.verification.push({ file, ok, detail: String(detail || '').slice(0, 300) });
        if (!ok) {
            this.currentTask.retries++;
            this.currentTask.state = this.STATES.FIXING;
        } else {
            this.currentTask.state = this.STATES.VERIFYING;
        }
        if (typeof updateAgentStatusUI === 'function') updateAgentStatusUI();
        return { limitReached: this.currentTask.retries >= this.MAX_RETRIES };
    },

    wasHashVerified: function(file, hash) {
        return !!(this.currentTask && this.currentTask.verifiedHashes && this.currentTask.verifiedHashes[file] === hash);
    },
    markVerifiedHash: function(file, hash) {
        if (!this.currentTask) return;
        if (!this.currentTask.verifiedHashes) this.currentTask.verifiedHashes = {};
        this.currentTask.verifiedHashes[file] = hash;
    },

    markRetryLimitReached: function() {
        if (!this.currentTask) return;
        this.currentTask.retryLimitReached = true;
        this.currentTask.state = this.STATES.FAILED;
        if (typeof updateAgentStatusUI === 'function') updateAgentStatusUI();
    },

    shouldStop: function() {
        return this.isCancelled() || !!(this.currentTask && this.currentTask.retryLimitReached);
    },

    cancelTask: function() {
        if (!this.currentTask) return false;
        this.currentTask.cancelled = true;
        this.currentTask.state = this.STATES.CANCELLED;
        if (typeof updateAgentStatusUI === 'function') updateAgentStatusUI();
        return true;
    },
    isCancelled: function() {
        return !!(this.currentTask && this.currentTask.cancelled);
    },

    complete: function(summary) {
        if (!this.currentTask) return;
        if (this.currentTask.cancelled) { this._finish(this.currentTask, 'cancelled', this.STATES.CANCELLED, 'Kullanıcı iptal etti.'); return; }
        this._finish(this.currentTask, 'completed', this.STATES.COMPLETED, summary);
    },

    fail: function(reason) {
        if (!this.currentTask) return;
        if (this.currentTask.cancelled) { this._finish(this.currentTask, 'cancelled', this.STATES.CANCELLED, 'Kullanıcı iptal etti.'); return; }
        this.currentTask.error = String(reason || '').slice(0, 500);
        this._finish(this.currentTask, 'failed', this.STATES.FAILED, reason);
    },

    _finish: function(task, status, state, note) {
        task.status = status;
        task.state = state;
        task.note = note || '';
        task.completedAt = new Date().toISOString();
        task.endedAt = task.completedAt;
        this.history.unshift(task);
        if (this.history.length > this._HISTORY_LIMIT) this.history.pop();
        if (this.currentTask === task) this.currentTask = null;
        if (typeof updateAgentStatusUI === 'function') updateAgentStatusUI();
    },

    rollback: function(task) {
        const t = task || this.currentTask || this.history[0];
        if (!t || !t.checkpoint || typeof VirtualFS === 'undefined') return false;
        VirtualFS.root = JSON.parse(JSON.stringify(t.checkpoint.root));
        VirtualFS.trash = JSON.parse(JSON.stringify(t.checkpoint.trash));
        VirtualFS.scheduleSave();
        t.status = 'rolled_back';
        t.state = this.STATES.CANCELLED;
        if (this.currentTask === t) this.currentTask = null;
        if (typeof updateAgentStatusUI === 'function') updateAgentStatusUI();
        return true;
    },

    changeSummary: function(task) {
        const t = task || this.currentTask || this.history[0];
        if (!t) return 'Henüz görev çalıştırılmadı.';
        const files = [...new Set(t.filesChanged.map(f => f.name))];
        const lines = [
            t.status === 'completed' ? '✅ Görev tamamlandı' : t.status === 'failed' ? '❌ Görev başarısız' : `Durum: ${t.state}`,
            '',
            files.length ? `Değişen dosyalar:\n${files.map(f => `- ${f}`).join('\n')}` : 'Değişen dosya yok.',
            '',
            `İşlemler: ${t.log.length} tool çalıştırıldı, ${t.commandsExecuted.length} terminal komutu.`
        ];
        if (t.verification.length) {
            lines.push('', 'Doğrulama:', ...t.verification.map(v => `${v.ok ? '✓' : '✗'} ${v.file}: ${v.detail}`));
        }
        if (t.retries) lines.push('', `Yeniden deneme: ${t.retries}`);
        return lines.join('\n');
    },

    statusText: function() {
        const t = this.currentTask || this.history[0];
        if (!t) return 'Henüz görev çalıştırılmadı.';
        const lines = [
            `Görev: ${t.request}`,
            `Durum: ${t.status} (${t.state || '-'})`,
            t.plan && t.plan.length ? `Plan:\n${t.plan.map(s => `  ${s.status === 'COMPLETED' ? '✓' : s.status === 'FAILED' ? '✗' : s.status === 'RUNNING' ? '●' : '○'} ${s.description}`).join('\n')}` : null,
            `Adımlar (${t.log.length}):`,
            ...t.log.map((s, i) => `  ${i + 1}. ${s.tool} ${s.ok ? '✓' : '✗'} — ${s.summary}`)
        ].filter(Boolean);
        return lines.join('\n');
    }
};

