
        function osDialog(opts) {
            opts = opts || {};
            const buttons = Array.isArray(opts.buttons) && opts.buttons.length
                ? opts.buttons : [{ label: 'OK', value: true, variant: 'primary' }];
            const cancelValue = ('cancelValue' in opts) ? opts.cancelValue : null;

            return new Promise(resolve => {
                const overlay = document.createElement('div');
                overlay.className = 'os-dialog-overlay';
                const box = document.createElement('div');
                box.className = 'os-dialog glass';
                box.setAttribute('role', 'dialog');
                box.setAttribute('aria-modal', 'true');

                if (opts.icon) {
                    const ic = document.createElement('div');
                    ic.className = 'os-dialog-icon';
                    ic.textContent = opts.icon;
                    box.appendChild(ic);
                }
                if (opts.title) {
                    const h = document.createElement('div');
                    h.className = 'os-dialog-title';
                    h.textContent = opts.title;
                    box.appendChild(h);
                }
                if (opts.message) {
                    const m = document.createElement('div');
                    m.className = 'os-dialog-msg';
                    m.textContent = opts.message;
                    box.appendChild(m);
                }
                if (Array.isArray(opts.lines) && opts.lines.length) {
                    const ul = document.createElement('div');
                    ul.className = 'os-dialog-lines';
                    opts.lines.forEach(l => {
                        const row = document.createElement('div');
                        row.textContent = l;
                        ul.appendChild(row);
                    });
                    box.appendChild(ul);
                }

                const row = document.createElement('div');
                row.className = 'os-dialog-buttons';
                function done(v) {
                    document.removeEventListener('keydown', onKey, true);
                    overlay.remove();
                    resolve(v);
                }
                function onKey(e) {
                    if (e.key === 'Escape') { e.stopPropagation(); done(cancelValue); }
                }
                buttons.forEach(b => {
                    const btn = document.createElement('button');
                    btn.className = 'os-dialog-btn' + (b.variant ? ' ' + b.variant : '');
                    btn.textContent = String(b.label);
                    btn.onclick = () => done(b.value);
                    row.appendChild(btn);
                });
                box.appendChild(row);
                overlay.appendChild(box);
                overlay.addEventListener('mousedown', e => { if (e.target === overlay) done(cancelValue); });
                document.addEventListener('keydown', onKey, true);
                document.body.appendChild(overlay);
                (row.querySelector('.primary') || row.lastElementChild)?.focus();
            });
        }
        window.osDialog = osDialog;
