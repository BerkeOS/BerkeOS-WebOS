Object.assign(BerkeChat, {
    aiAvail: function() {
        if (typeof Firewall !== 'undefined' && Firewall.isBlocked('assistant')) return { ok: false, why: 'aiBlocked' };
        const ai = (typeof BerkeAI !== 'undefined') ? BerkeAI : null;
        if (!ai || !ai.apiKey || !String(ai.apiKey).trim()) return { ok: false, why: 'aiNoKey' };
        const conf = ai.providers && ai.providers[ai.provider];
        let host = '';
        try { host = new URL(ai.apiUrl).host; } catch (e) {}
        return { ok: true, provider: conf ? conf.label : ai.provider, host, model: ai.model };
    },

    handleAiCommand: async function(rawText) {
        const cmd = BerkeChatLogic.parseAiCommand(rawText);
        if (!cmd) return 'none';
        const s = this.s;
        if (!cmd.prompt) { this.ui.toast(this.tx('aiNeedQ')); return 'keep'; }
        const av = this.aiAvail();
        if (!av.ok) {
            this.addMessage({ id: this.newId(), from: 'ai', kind: 'ai', q: cmd.prompt, a: this.tx(av.why), state: 'error', ts: Date.now() });
            return 'done';
        }
        const choice = (s.aiSession && s.aiSession.provider === av.provider && s.aiSession.model === av.model)
            ? { ctx: s.aiSession.ctx, names: s.aiSession.names, session: true }
            : await this.aiConsent(av, cmd.prompt);
        if (this.s !== s) return 'done';
        if (!choice) { this.ui.toast(this.tx('aiCancelled')); return 'keep'; }
        if (choice.remember) s.aiSession = { ctx: choice.ctx, names: choice.names, provider: av.provider, model: av.model };

        const context = choice.ctx ? BerkeChatLogic.pickAiContext(s.msgs, BerkeChatLogic.LIMITS.aiContext) : [];
        const messages = BerkeChatLogic.buildAiMessages({ question: cmd.prompt, context, includeNames: choice.names });
        const bytes = new Blob([JSON.stringify(messages)]).size;
        const card = this.addMessage({ id: this.newId(), from: 'ai', kind: 'ai', q: cmd.prompt, a: '', state: 'wait', ts: Date.now(),
            info: this.tx('aiSentInfo', { n: context.length, host: av.host, bytes: LiteUI.fmtSize(bytes) }) });
        try {
            const text = await this.aiPost(messages);
            card.a = text || this.tx('aiEmpty'); card.state = text ? 'ok' : 'error';
        } catch (e) {
            card.a = this.tx('aiFail', { e: String(e && e.message || e).slice(0, 160) }); card.state = 'error';
        }
        if (this.s === s) this.ui.updateMsg(card);
        return 'done';
    },

    aiPost: async function(messages) {
        const ai = BerkeAI;
        const body = { model: ai.model, messages, temperature: 0.4, max_tokens: 700 };
        const timeout = new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 45000));
        const resp = await Promise.race([ai.fetchGroqWithRotation(body), timeout]);
        if (!resp) throw new Error('no response');
        if (!resp.ok) {
            let d = '';
            try { d = (await resp.json()).error.message; } catch (e) {}
            throw new Error('HTTP ' + resp.status + (d ? ': ' + String(d).slice(0, 120) : ''));
        }
        const data = await resp.json();
        const c = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
        return String(c || '').trim().slice(0, 4000);
    },

    aiConsent: function(av, question) {
        const L_ = BerkeChatLogic, n = L_.LIMITS.aiContext;
        return new Promise(resolve => {
            const root = this.ui.root;
            if (!root) return resolve(null);
            const ov = document.createElement('div');
            ov.className = 'lite-modal-ov bc-ai-ov';
            ov.innerHTML = `
                <div class="lite-modal bc-ai-modal" role="dialog" aria-modal="true">
                    <div class="lite-modal-title">${this.esc(this.tx('aiWarnTitle'))}</div>
                    <div class="bc-ai-warn">${this.esc(this.tx('aiWarnBody', { provider: av.provider, host: av.host || '?', n }))}</div>
                    <label class="bc-ai-opt"><input type="checkbox" data-o="ctx" checked> ${this.esc(this.tx('aiCtxOpt', { n }))}</label>
                    <label class="bc-ai-opt"><input type="checkbox" data-o="names" checked> ${this.esc(this.tx('aiNamesOpt'))}</label>
                    <details open class="bc-ai-det"><summary></summary><pre class="bc-ai-pre"></pre></details>
                    <div class="lite-modal-btns bc-ai-btns">
                        <button class="lite-btn" data-r="cancel">${this.esc(this.tx('cancel'))}</button>
                        <button class="lite-btn" data-r="session">${this.esc(this.tx('aiSession'))}</button>
                        <button class="lite-btn primary" data-r="once">${this.esc(this.tx('aiOnce'))}</button>
                    </div>
                </div>`;
            const ctxBox = ov.querySelector('[data-o="ctx"]'), namesBox = ov.querySelector('[data-o="names"]');
            const sum = ov.querySelector('summary'), pre = ov.querySelector('pre');
            const refresh = () => {
                namesBox.disabled = !ctxBox.checked;
                const ctx = ctxBox.checked ? L_.pickAiContext(this.s.msgs, n) : [];
                const msgs = L_.buildAiMessages({ question, context: ctx, includeNames: namesBox.checked });
                const json = JSON.stringify(msgs, null, 1);
                sum.textContent = this.tx('aiPayload') + ' · ' + ctx.length + ' / ' + n + ' · ' + LiteUI.fmtSize(new Blob([json]).size);
                pre.textContent = json;
            };
            ctxBox.onchange = namesBox.onchange = refresh; refresh();
            const done = (r) => {
                const out = r === 'cancel' || !r ? null : { ctx: ctxBox.checked, names: namesBox.checked, remember: r === 'session' };
                ov.remove(); resolve(out);
            };
            ov.addEventListener('click', e => {
                const b = e.target.closest('[data-r]');
                if (b) done(b.dataset.r); else if (e.target === ov) done('cancel');
            });
            ov.addEventListener('keydown', e => { if (e.key === 'Escape') done('cancel'); });
            root.appendChild(ov);
            ov.querySelector('[data-r="once"]').focus();
        });
    },

    shareAiAnswer: function(id) {
        const m = this.findMsgAny(id);
        if (!m || m.kind !== 'ai' || m.state !== 'ok') return;
        this.sendText('🤖 BerkeAI: ' + m.a);
    },
    findMsgAny: function(id) { return this.s.msgs.find(m => m.id === id) || null; }
});
