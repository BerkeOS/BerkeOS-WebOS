
function diffLineToHtml(line) {
    const esc = Security.escapeHtml(line);
    if (line.startsWith('+ ')) return `<div class="diff-add">${esc}</div>`;
    if (line.startsWith('- ')) return `<div class="diff-del">${esc}</div>`;
    return `<div class="diff-ctx">${esc}</div>`;
}

function toolResultToHtml(actionName, message) {
    const text = String(message || '');
    if (actionName === 'preview_file_edit' && /(^|\n)[+-] /.test(text)) {
        return `<div class="tac-diff">${text.split('\n').map(diffLineToHtml).join('')}</div>`;
    }
    return `<div class="tac-plain">${Security.escapeHtml(text)}</div>`;
}

function renderToolActionsCard(container, beforeEl, actions) {
    if (!actions || !actions.length) return;
    const card = document.createElement('div');
    card.className = 'msg ai tool-actions-card';

    const header = document.createElement('div');
    header.className = 'tac-header';
    header.textContent = `🛠️ ${actions.length} işlem çalıştırıldı`;
    card.appendChild(header);

    const bodyEl = document.createElement('div');
    bodyEl.className = 'tac-body';

    actions.forEach(a => {
        const ok = !!(a.result && a.result.ok);
        const label = (typeof BerkeAI !== 'undefined' && typeof BerkeAI.describeToolCall === 'function')
            ? BerkeAI.describeToolCall(a.name, a.args)
            : a.name;

        const row = document.createElement('div');
        row.className = 'tac-row ' + (ok ? 'ok' : 'fail');

        const icon = document.createElement('span');
        icon.className = 'tac-icon';
        icon.textContent = ok ? '✓' : '✗';
        row.appendChild(icon);

        const labelEl = document.createElement('span');
        labelEl.className = 'tac-label';
        labelEl.textContent = label;
        row.appendChild(labelEl);
        bodyEl.appendChild(row);

        const detail = document.createElement('div');
        detail.className = 'tac-detail';
        detail.innerHTML = toolResultToHtml(a.name, a.result && a.result.message);
        bodyEl.appendChild(detail);
    });

    card.appendChild(bodyEl);
    if (beforeEl) container.insertBefore(card, beforeEl);
    else container.appendChild(card);
}

let _cbIdSeq = 0;

function formatAIReplyHtml(text) {
    if (!text) return '';
    let out = String(text).replace(/```(\w*)\n?([\s\S]*?)```/g, (m, lang, code) => {
        const id = 'cb-' + (_cbIdSeq++);
        const langLabel = (lang || 'text').toLowerCase();
        return `<div class="code-block-wrap">` +
            `<div class="code-block-header"><span class="cb-lang">${Security.escapeHtml(langLabel)}</span>` +
            `<button type="button" class="cb-copy-btn" data-copy-target="${id}">📋 Kopyala</button></div>` +
            `<div class="code-block" id="${id}">${Security.escapeHtml(code.trim())}</div>` +
            `</div>`;
    });
    out = out.replace(/\n/g, '<br>');
    return Security.sanitizeHtml(out);
}

document.addEventListener('click', function(e) {
    const btn = e.target.closest && e.target.closest('.cb-copy-btn');
    if (!btn) return;
    const target = document.getElementById(btn.getAttribute('data-copy-target'));
    if (!target) return;
    const text = target.textContent || '';
    const done = () => {
        const original = btn.textContent;
        btn.textContent = '✅ Kopyalandı';
        setTimeout(() => { btn.textContent = original; }, 1500);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(() => {});
    } else {
        try {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            ta.remove();
            done();
        } catch (e2) {}
    }
});

const AGENT_STATE_ICON = {
    IDLE: '⚪', PLANNING: '🧠', WAITING_APPROVAL: '⏸️', EXECUTING: '⚙️',
    VERIFYING: '🔍', FIXING: '🔧', COMPLETED: '✅', FAILED: '❌', CANCELLED: '⏹️'
};

function updateAgentStatusUI() {
    const panel = document.getElementById('agent-status-panel');
    const line = document.getElementById('agent-status-line');
    const planList = document.getElementById('agent-plan-list');
    const cancelBtn = document.getElementById('agent-cancel-btn');
    if (!panel || typeof BerkeAI === 'undefined' || typeof BerkeAgent === 'undefined') return;

    const task = BerkeAgent.currentTask || BerkeAgent.history[0];
    if (BerkeAI.activeMode !== 'agent' || !task) {
        panel.style.display = 'none';
        return;
    }
    panel.style.display = 'block';

    const icon = AGENT_STATE_ICON[task.state] || '🧭';
    const reqPreview = (task.request || '').slice(0, 60);
    const retrySuffix = (task.retries > 0 && (task.state === 'FIXING' || task.state === 'VERIFYING'))
        ? ` (Retry ${task.retries}/${BerkeAgent.MAX_RETRIES})`
        : '';
    line.textContent = `${icon} ${task.state}${retrySuffix} — ${reqPreview}${task.request && task.request.length > 60 ? '…' : ''}`;

    if (task.plan && task.plan.length) {
        planList.textContent = task.plan.map(s => {
            const mark = s.status === 'COMPLETED' ? '✓' : s.status === 'FAILED' ? '✗' : s.status === 'RUNNING' ? '●' : '○';
            return `${mark} ${s.description}`;
        }).join('\n');
    } else if (task.log && task.log.length) {
        planList.textContent = `${task.log.length} adım çalıştırıldı.`;
    } else {
        planList.textContent = '';
    }

    if (cancelBtn) cancelBtn.style.display = (BerkeAgent.currentTask && !BerkeAgent.currentTask.cancelled) ? 'inline-block' : 'none';

    const debugEl = document.getElementById('agent-context-debug');
    if (debugEl && debugEl.style.display !== 'none' &&
        typeof AIContext !== 'undefined' && typeof AITokenManager !== 'undefined') {
        const idx = AIContext.debugSummary();
        const relevant = (task.request && AIContext.looksProjectAware(task.request))
            ? AIContext.getRelevantFiles(task.request, 6)
            : [];
        const budget = AITokenManager.getEstimatedBudget();
        const used = AITokenManager.session.estimatedUsed;
        debugEl.textContent = [
            `Context (estimated):`,
            `Files indexed: ${idx.fileCount}`,
            relevant.length ? `Relevant:\n${relevant.map(r => `  ${r.path} (${r.score})`).join('\n')}` : `Relevant: -`,
            `Budget (estimated): ~${budget} tok`,
            `Used this session (estimated): ~${used} tok`
        ].join('\n');
    }
}

function toggleAgentContextDebugUI() {
    const el = document.getElementById('agent-context-debug');
    if (!el) return;
    const show = el.style.display === 'none';
    el.style.display = show ? 'block' : 'none';
    try { localStorage.setItem('berkeos_context_debug', show ? 'true' : 'false'); } catch (e) {}
    if (show && typeof updateAgentStatusUI === 'function') updateAgentStatusUI();
}

function viewAgentChangesUI() {
    if (typeof BerkeAgent === 'undefined') return;
    const body = document.getElementById('ai-chat-body');
    if (!body) return;
    const msg = document.createElement('div');
    msg.className = 'msg ai tool-actions-card';
    msg.innerHTML = `<div class="tac-header">📋 Değişiklik Özeti</div><div class="tac-plain" style="padding:0 2px;">${Security.escapeHtml(BerkeAgent.changeSummary())}</div>`;
    body.appendChild(msg);
    body.scrollTop = body.scrollHeight;
}

function cancelAgentTaskUI() {
    if (typeof BerkeAgent === 'undefined') return;
    const cancelled = BerkeAgent.cancelTask();
    if (cancelled && typeof showNotification === 'function') {
        showNotification('⏹️ Görev İptal Edildi', 'Kalan adımlar çalıştırılmayacak. Checkpoint korunuyor.', '⏹️', true);
    }
}

function rollbackAgentTaskUI() {
    if (typeof BerkeAgent === 'undefined') return;
    const rolled = BerkeAgent.rollback();
    if (typeof showNotification === 'function') {
        rolled
            ? showNotification('↩️ Geri Alındı', 'Dosya sistemi görev öncesi duruma döndürüldü.', '↩️', true)
            : showNotification('❌ Geri Alınamadı', 'Uygun bir checkpoint bulunamadı.', '❌', true);
    }
    updateAgentStatusUI();
}

document.addEventListener('DOMContentLoaded', function() {
    try {
        const el = document.getElementById('agent-context-debug');
        if (el && localStorage.getItem('berkeos_context_debug') === 'true') {
            el.style.display = 'block';
        }
    } catch (e) {}
});
