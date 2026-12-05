(function () {
    'use strict';
    if (typeof BerkeCMD === 'undefined') return;
    const T = BerkeCMD;
    const Lx = (tr, en) => en;

    async function engine(self) {
        if (typeof PyEnv === 'undefined') {
            if (typeof Lite4 === 'undefined' || !Lite4.lazyRun) throw new Error('Python module missing');
            await Lite4.lazyRun('pyenv', ['js/apps/lite4/pyenv.js'], () => { });
        }
        if (typeof PyEnv === 'undefined') throw new Error('Python module missing');
        if (!PyEnv.py) {
            self.print('⏳ ' + Lx('Python indiriliyor (~10 MB, yalnızca ilk sefer)…', 'Downloading Python (~10 MB, first time only)…', 'Python wird geladen (~10 MB, nur beim ersten Mal)…', 'Téléchargement de Python (~10 Mo, première fois)…'), 'info');
        }
        await PyEnv.boot();
        return PyEnv;
    }

    function shortErr(e) {
        const lines = String((e && e.message) || e).trim().split('\n');
        return lines.slice(-8).join('\n');
    }

    async function runCode(self, code, label) {
        let P;
        try { P = await engine(self); }
        catch (e) { self.print('❌ ' + shortErr(e), 'error'); return; }
        try {
            const r = await P.exec(code, line => self.print(line), true);
            if (r !== undefined && r !== null && String(r) !== 'undefined') self.print(String(r));
        } catch (e) {
            self.print('❌ ' + (label ? label + ': ' : '') + shortErr(e), 'error');
        }
    }

    const EXTRA = {
        python: async function (args, pipeInput) {
            if (args[0] === '--version' || args[0] === '-V') {
                try { const P = await engine(this); this.print('Python ' + (P.py.version || '3')); }
                catch (e) { this.print('❌ ' + shortErr(e), 'error'); }
                return;
            }
            if (args[0] === '-c') {
                const code = args.slice(1).join(' ');
                if (!code.trim()) { this.print('❌ Usage: python -c "print(1+1)"', 'error'); return; }
                return runCode(this, code);
            }
            if (args[0] && !args[0].startsWith('-')) {
                const src = VirtualFS.readFile(args[0]);
                if (src === null) { this.print(`❌ python: can't open file '${args[0]}'`, 'error'); return; }
                return runCode(this, src, args[0]);
            }
            if (pipeInput && String(pipeInput).trim()) return runCode(this, String(pipeInput));
            this.print([
                '🐍 ' + Lx('Python (Pyodide) — kullanım:', 'Python (Pyodide) — usage:', 'Python (Pyodide) — Verwendung:', 'Python (Pyodide) — usage :'),
                '   python -c "print(1+1)"',
                '   python script.py',
                '   echo "print(42)" | python',
                '   pip install numpy   |   pip list'
            ].join('\n'), 'info');
        },
        pip: async function (args) {
            const sub = (args[0] || '').toLowerCase();
            if (sub === 'list') {
                try {
                    const P = await engine(this);
                    const names = Object.keys(P.py.loadedPackages || {}).sort();
                    this.print(names.length ? names.join('\n') : Lx('(yüklü ek paket yok)', '(no extra packages loaded)', '(keine zusätzlichen Pakete)', '(aucun paquet supplémentaire)'));
                } catch (e) { this.print('❌ ' + shortErr(e), 'error'); }
                return;
            }
            if (sub === 'install' && args[1]) {
                const names = args.slice(1).filter(a => !a.startsWith('-'));
                let P;
                try { P = await engine(this); } catch (e) { this.print('❌ ' + shortErr(e), 'error'); return; }
                for (const n of names) {
                    if (!/^[A-Za-z0-9_.\-]{1,60}$/.test(n)) { this.print('❌ ' + Lx('Geçersiz paket adı', 'Invalid package name', 'Ungültiger Paketname', 'Nom de paquet invalide') + ': ' + n, 'error'); continue; }
                    try { await P.py.loadPackage(n); this.print('✅ ' + n, 'success'); }
                    catch (e) { this.print('❌ ' + n + ': ' + shortErr(e) + '\n   ' + Lx('Yalnızca Pyodide\'ın kendi paketleri kurulabilir.', 'Only Pyodide\'s bundled packages can be installed.', 'Nur mitgelieferte Pyodide-Pakete sind installierbar.', 'Seuls les paquets fournis avec Pyodide sont installables.'), 'error'); }
                }
                return;
            }
            this.print('❌ Usage: pip install <package> | pip list', 'error');
        }
    };
    EXTRA.python3 = EXTRA.python;

    Object.assign(T.commands, {
        python:  { desc: 'Runs real Python (Pyodide/WASM, ~10 MB download on first use)', usage: 'python -c "<code>" | python <file.py> | <cmd> | python', category: 'Other' },
        python3: { desc: 'Same as python', usage: 'python3 -c "<code>" | python3 <file.py>', category: 'Other' },
        pip:     { desc: 'Loads Pyodide\'s bundled Python packages (numpy, pandas…)', usage: 'pip install <package> | pip list', category: 'Other' }
    });

    const prev = T.runCommand;
    T.runCommand = async function (cmd, args, pipeInput) {
        if (Object.prototype.hasOwnProperty.call(EXTRA, cmd)) return EXTRA[cmd].call(this, args, pipeInput);
        return prev.call(this, cmd, args, pipeInput);
    };
})();
