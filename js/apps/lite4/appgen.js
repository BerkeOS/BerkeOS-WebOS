const AppGen = {
    host: null, code: '', name: '', busy: false, hist: [],
    JSZIP_URL: 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js',

    SYS: () => tl('l.appgen.you_are_a_web_app_generator_write_a'),

    render: function (body) {
        this.host = body;
        body.innerHTML = `<div class="l4">
          <div class="l4-row"><h3>🪄 ${tl('l.appgen.ai_app_builder')}</h3><span class="l4-mut l4-grow">${tl('l.appgen.describe_it_berkeai_writes_and_insta')}</span></div>
          <div class="l4-row"><input class="ag-name l4-grow" maxlength="40" placeholder="${tl('l.appgen.app_name_e_g_pomodoro')}"></div>
          <textarea class="ag-prompt" rows="3" placeholder="${tl('l.appgen.e_g_25_5_pomodoro_timer_with_sound_a')}"></textarea>
          <div class="l4-row">
            <button class="pri ag-gen">✨ ${tl('l.appgen.generate')}</button>
            <button class="ag-tweak" disabled>🔧 ${tl('l.appgen.modify_using_text_above')}</button>
            <button class="ag-install" disabled>📦 ${tl('l.appgen.install')}</button>
            <button class="ag-pin" disabled>📌 ${tl('l.appgen.pin_to_start')}</button>
            <button class="ag-share" disabled>🛒 ${tl('l.appgen.share_in_market')}</button>
            <button class="ag-dl" disabled>⬇️ .bko</button>
            <button class="ag-save" disabled>💾 ${tl('l.appgen.save_as_file')}</button>
            <span class="ag-status l4-mut"></span>
          </div>
          <div class="l4-row" style="flex:1;min-height:200px;align-items:stretch">
            <div class="l4-card" style="flex:1;display:flex;flex-direction:column;min-width:0"><div class="l4-mut">${tl('l.appgen.code_editable')}</div><textarea class="ag-code l4-grow" spellcheck="false" style="min-height:160px"></textarea></div>
            <div class="l4-card" style="flex:1;display:flex;flex-direction:column;min-width:0"><div class="l4-mut">${tl('l.appgen.live_preview_sandbox')}</div><iframe class="ag-frame l4-grow" sandbox="allow-scripts" style="border:0;background:#fff;border-radius:8px;min-height:160px"></iframe></div>
          </div></div>`;
        const q = (s) => body.querySelector(s);
        this.$ = { name: q('.ag-name'), prompt: q('.ag-prompt'), code: q('.ag-code'), frame: q('.ag-frame'), status: q('.ag-status'),
            gen: q('.ag-gen'), tweak: q('.ag-tweak'), inst: q('.ag-install'), dl: q('.ag-dl'), save: q('.ag-save'), pin: q('.ag-pin'), share: q('.ag-share') };
        this.$.gen.onclick = () => this.generate(false);
        this.$.tweak.onclick = () => this.generate(true);
        this.$.inst.onclick = () => this.install();
        this.$.dl.onclick = () => this.download();
        this.$.save.onclick = () => this.saveFile();
        this.$.pin.onclick = () => this.pin();
        this.$.share.onclick = () => this.share();
        this.$.code.oninput = () => { this.code = this.$.code.value; this._preview(false); this._btns(); };
    },
    _btns: function () { const has = !!this.code.trim(); ['tweak', 'inst', 'dl', 'save', 'share'].forEach(k => this.$[k].disabled = !has || this.busy); this.$.pin.disabled = !this.lastId || this.busy; this.$.gen.disabled = this.busy; },
    _preview: function (setCode) { if (setCode) this.$.code.value = this.code; this.$.frame.srcdoc = this.code; },
    _status: function (m) { if (this.$) this.$.status.textContent = m || ''; },

    extract: function (reply) {
        const m = /```(?:html)?\s*\n([\s\S]*?)```/i.exec(reply || '');
        let c = m ? m[1] : (reply || '');
        if (!/<html|<body|<!doctype/i.test(c)) c = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font:14px system-ui;background:#111;color:#eee">' + c;
        return c.trim();
    },
    generate: async function (tweak) {
        const text = this.$.prompt.value.trim();
        if (!text) { this._status(tl('l.appgen.describe_what_you_want_first')); return; }
        if (typeof BerkeAI === 'undefined' || !BerkeAI.ask) { this._status('BerkeAI yok'); return; }
        this.busy = true; this._btns(); this._status('⏳ ' + tl('l.appgen.berkeai_is_writing'));
        const prompt = this.SYS() + '\n\n' + (tweak ? (tl('l.appgen.current_app_code') + '```html\n' + this.code.slice(0, 40000) + '\n```\n\n' + tl('l.appgen.change_request') + text + '\n\n' + tl('l.appgen.return_the_full_updated_app')) : (tl('l.appgen.description') + text));
        try {
            const r = await BerkeAI.ask(prompt, {});
            if (!r || !r.success) { this._status('❌ ' + ((r && (r.message || r.error)) || 'AI')); }
            else if (!r.reply) { this._status(tl('l.appgen.empty_ai_reply')); }
            else { this.code = this.extract(r.reply); this.lastId = null; this._preview(true); this._status('✅ ' + tl('l.appgen.ready_try_edit_install')); Lite4.count('appgen'); }
        } catch (e) { this._status('❌ ' + (e.message || e)); }
        this.busy = false; this._btns();
    },

    slug: function () {
        const n = (this.$.name.value || 'app').trim();
        const s = n.toLowerCase().replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'app';
        return s;
    },
    ensureZip: function () {
        if (typeof JSZip !== 'undefined') return Promise.resolve();
        return new Promise((res, rej) => { const s = document.createElement('script'); s.src = this.JSZIP_URL; s.onload = () => (typeof JSZip !== 'undefined' ? res() : rej(new Error('JSZip'))); s.onerror = () => rej(new Error('JSZip')); document.head.appendChild(s); });
    },
    buildBko: async function () {
        await this.ensureZip();
        const name = (this.$.name.value || '').trim() || tl('l.appgen.ai_app');
        const same = this._idFor && this._idFor.code === this.code && this._idFor.name === name;
        const id = same ? this._idFor.id : 'com.berkeos.gen.' + this.slug() + '-' + Date.now().toString(36).slice(-4);
        this._idFor = { code: this.code, name, id };
        const zip = new JSZip();
        zip.file('manifest.json', JSON.stringify({ id, name, version: '1.0.0', author: 'BerkeAI', description: (this.$.prompt.value || '').slice(0, 160), entry: 'app.html', permissions: [], minimumOSVersion: '7.0' }, null, 2));
        zip.file('app.html', this.code);
        return { buf: await zip.generateAsync({ type: 'arraybuffer' }), id, name };
    },
    install: async function () {
        try {
            if (typeof AppPackageManager === 'undefined') throw new Error('AppPackageManager');
            const { buf, name } = await this.buildBko();
            const r = await AppPackageManager.installFromArrayBuffer(buf);
            if (r && r.ok) { this._status('✅ ' + name + ' ' + tl('l.appgen.installed_find_it_in_start')); Lite4.count('appinstall'); this.lastId = (r.manifest && r.manifest.id) || null; this._btns(); }
            else this._status('❌ ' + ((r && r.errors && r.errors.join(' ')) || ''));
        } catch (e) { this._status('❌ ' + (e.message || e)); }
    },
    pin: function () {
        if (!this.lastId) { this._status(tl('l.appgen.install_the_app_first')); return; }
        const where = (window.Lite5 && Lite5.pinApp(this.lastId)) || [];
        this._status(where.length ? '📌 ' + tl('l.appgen.pinned_to_start_2_v2', { v: (where.includes('taskbar') ? ' ve görev çubuğuna eklendi.' : '.'), v2: (where.includes('taskbar') ? ' and the taskbar.' : '.'), v3: (where.includes('taskbar') ? ' und zur Taskleiste hinzugefügt.' : '.'), v4: (where.includes('taskbar') ? ' et à la barre des tâches.' : '.') })
            : tl('l.appgen.could_not_pin_needs_alt_bar_2'));
    },
    share: async function () {
        try {
            if (!window.Lite5 || !Lite5.community) throw new Error('Lite5');
            const { buf, id, name } = await this.buildBko();
            const r = Lite5.community.publish(buf, { id, name, desc: this.$.prompt.value });
            this._status(r.ok ? '🛒 ' + tl('l.appgen.added_to_market_community') : '');
        } catch (e) { this._status('❌ ' + (e.message || e)); }
    },
    download: async function () { try { const { buf, id } = await this.buildBko(); Lite4._download(id + '.bko', new Blob([buf], { type: 'application/zip' })); } catch (e) { this._status('❌ ' + (e.message || e)); } },
    saveFile: function () {
        const n = this.slug() + '.html';
        try { const ok = VirtualFS.createFile(n, this.code); this._status(ok ? '💾 ' + n : tl('l.appgen.file_exists')); } catch (e) { this._status('❌'); }
    },
    teardown: function () { this.host = null; this.$ = null; }
};
LiteApps.register('appgen', { setup: (win, body) => AppGen.render(body), teardown: () => AppGen.teardown() });
