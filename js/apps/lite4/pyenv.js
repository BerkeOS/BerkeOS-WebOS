const PyEnv = {
    host: null, py: null, loading: false, URL: 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/',
    SAMPLE: 'import berke\nfrom math import sqrt\n\nprint("Merhaba BerkeOS 🐍")\nprint([round(sqrt(n), 2) for n in range(1, 6)])\nberke.write("py-cikti.txt", "Python buradaydı")\n',

    render: function (body) {
        this.host = body;
        const saved = Lite4.get('py_code', this.SAMPLE);
        body.innerHTML = `<div class="l4"><div class="l4-row"><h3>🐍 ${tl('l.pyenv.python_lab')}</h3><span class="l4-grow"></span><span class="py-st l4-mut"></span></div>
          <div class="l4-mut">${tl('l.pyenv.real_python_pyodide_wasm_first_start')}</div>
          <div class="l4-row"><button class="pri py-start">⚡ ${tl('l.pyenv.start_python')}</button>
            <button class="py-run" disabled>▶ ${tl('l.pyenv.run_ctrl_enter')}</button>
            <input class="py-pkg" placeholder="${tl('l.pyenv.package_e_g_numpy')}" style="width:150px"><button class="py-pk" disabled>📦</button>
            <button class="py-clr">🧹</button></div>
          <textarea class="py-code" rows="10" spellcheck="false" style="min-height:140px">${LiteUI.esc(saved)}</textarea>
          <pre class="py-out l4-card l4-grow" style="margin:0;overflow:auto;white-space:pre-wrap;min-height:100px;font:12px ui-monospace,Consolas,monospace"></pre></div>`;
        const q = s => body.querySelector(s);
        this.$ = { st: q('.py-st'), code: q('.py-code'), out: q('.py-out'), run: q('.py-run'), pk: q('.py-pk'), start: q('.py-start') };
        this.$.start.onclick = () => this.start();
        this.$.run.onclick = () => this.run();
        this.$.pk.onclick = () => this.pkg(q('.py-pkg').value.trim());
        q('.py-clr').onclick = () => { this.$.out.textContent = ''; };
        this.$.code.onkeydown = (e) => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); this.run(); }
            else if (e.key === 'Tab') { e.preventDefault(); const t = this.$.code, s = t.selectionStart; t.value = t.value.slice(0, s) + '    ' + t.value.slice(t.selectionEnd); t.selectionStart = t.selectionEnd = s + 4; }
        };
        this.$.code.oninput = () => Lite4.set('py_code', this.$.code.value);
        if (this.py) this.ready();
    },
    out: function (s) { if (this.$) { this.$.out.textContent += s + '\n'; this.$.out.scrollTop = 1e9; } },
    ready: function () { this.$.run.disabled = false; this.$.pk.disabled = false; this.$.start.disabled = true; this.$.st.textContent = '✅ Python ' + (this.py.version || ''); },
    load: function () {
        if (window.loadPyodide) return Promise.resolve();
        if (!Lite4.p2p.allowed('browser')) return Promise.reject(new Error('Firewall'));
        return new Promise((res, rej) => { const s = document.createElement('script'); s.src = this.URL + 'pyodide.js'; s.onload = () => window.loadPyodide ? res() : rej(new Error('pyodide')); s.onerror = () => rej(new Error(tl('l.pyenv.could_not_download_pyodide_network_c'))); document.head.appendChild(s); });
    },
    emit: function (s) { if (this.sink) this.sink(s); else this.out(s); },
    boot: function (note) {
        if (this.py) return Promise.resolve(this.py);
        if (this._bp) return this._bp;
        this._bp = (async () => {
            await this.load();
            if (note) note();
            const py = await window.loadPyodide({ indexURL: this.URL });
            py.setStdout({ batched: s => this.emit(s) }); py.setStderr({ batched: s => this.emit(s) });
            py.registerJsModule('berke', {
                read: (n) => { const r = VirtualFS.readFile(String(n)); if (r === null) throw new Error('Dosya yok: ' + n); return r; },
                write: (n, c) => { n = String(n); c = String(c); return VirtualFS.createFile(n, c) || VirtualFS.writeFile(n, c); },
                list: () => { try { return Object.keys(VirtualFS.getCurrentDir().children); } catch (e) { return []; } },
                notify: (m) => LiteUI.notify('🐍 Python', String(m), '🐍')
            });
            this.py = py; return py;
        })();
        this._bp.then(() => { this._bp = null; }, () => { this._bp = null; });
        return this._bp;
    },
    exec: function (code, sink, fresh) {
        const job = (this._q || Promise.resolve()).then(async () => {
            const py = await this.boot();
            this.sink = sink || null;
            try {
                try { await py.loadPackagesFromImports(code); } catch (e) {  }
                const opts = fresh ? { globals: py.toPy({ __name__: '__main__' }) } : undefined;
                const r = await py.runPythonAsync(code, opts);
                if (opts && opts.globals && opts.globals.destroy) opts.globals.destroy();
                Lite4.count('python');
                return r;
            } finally { this.sink = null; }
        });
        this._q = job.catch(() => {});
        return job;
    },
    start: async function () {
        if (this.loading || this.py) return;
        this.loading = true; this.$.start.disabled = true; this.$.st.textContent = '⏳ ' + tl('l.pyenv.downloading');
        try {
            await this.boot();
            this.ready();
        } catch (e) { this.$ && (this.$.st.textContent = '❌ ' + e.message); this.$ && (this.$.start.disabled = false); }
        this.loading = false;
    },
    run: async function () {
        if (!this.py) return;
        const code = this.$.code.value; this.out('>>> ' + tl('l.pyenv.running'));
        try {
            const r = await this.exec(code);
            if (r !== undefined && r !== null) this.out(String(r));
        } catch (e) { this.out('❌ ' + String(e.message || e)); }
    },
    pkg: async function (name) {
        if (!name || !this.py) return;
        if (!/^[A-Za-z0-9_.\-]{1,60}$/.test(name)) { this.out('❌ ' + tl('l.pyenv.invalid_package_name')); return; }
        this.out('📦 ' + name + '…');
        try { await this.py.loadPackage(name); this.out('✅ ' + name); } catch (e) { this.out('❌ ' + (e.message || e)); }
    },
    teardown: function () { this.host = null; this.$ = null; }
};
LiteApps.register('pyenv', { setup: (win, body) => PyEnv.render(body), teardown: () => PyEnv.teardown() });
