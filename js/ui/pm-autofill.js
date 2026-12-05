(function () {
    'use strict';
    const SEL = 'input[type="password"][data-pm-fill], .np-pw, input.key-pool-input, input[type="password"][class$="-key-input"], #youtube-key-input';
    const DENY = '#lock-pw-input, #switch-user-password, #bf-login-password, [id^="ac-"]';
    let pop = null, target = null, hideTimer = 0;

    const vaultExists = () => !!localStorage.getItem('berkeos_vault_salt');
    const vaultOpen = () => typeof PasswordVault !== 'undefined' && PasswordVault.unlocked && Array.isArray(PasswordVault.entries);

    function close() { clearTimeout(hideTimer); if (pop) pop.remove(); pop = null; target = null; }

    function entriesFor(hint) {
        const all = PasswordVault.entries.filter(e => e && e.password);
        const h = (hint || '').toLowerCase().trim();
        if (h) {
            const m = all.filter(e => String(e.site || '').toLowerCase().includes(h) || h.includes(String(e.site || '').toLowerCase()) && e.site);
            if (m.length) return m.slice(0, 6);
        }
        return all.slice().sort((a, b) => String(a.site).localeCompare(String(b.site))).slice(0, 6);
    }

    function fill(input, value) {
        input.value = value;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
    }

    function show(input) {
        close();
        if (!vaultExists() || input.disabled || input.readOnly || input.value) return;
        if (input.matches(DENY)) return;
        target = input;
        pop = document.createElement('div');
        pop.className = 'pmaf-pop';
        const stop = (e) => { e.stopPropagation(); };
        ['mousedown', 'pointerdown', 'click'].forEach(ev => pop.addEventListener(ev, stop));
        pop.addEventListener('mousedown', (e) => e.preventDefault());

        const head = document.createElement('div'); head.className = 'pmaf-h';
        head.textContent = '🔐 ' + tl('l.pm_autofill.fill_from_vault');
        pop.appendChild(head);

        if (!vaultOpen()) {
            const it = document.createElement('div'); it.className = 'pmaf-i';
            it.textContent = '🔒 ' + tl('l.pm_autofill.vault_is_locked_open');
            it.onclick = () => { close(); if (typeof openApp === 'function') openApp('passwordmanager'); };
            pop.appendChild(it);
        } else {
            const list = entriesFor(input.getAttribute('data-pm-hint') || '');
            if (!list.length) {
                const it = document.createElement('div'); it.className = 'pmaf-i dim';
                it.textContent = tl('l.pm_autofill.no_entries_in_vault');
                pop.appendChild(it);
            }
            list.forEach(en => {
                const it = document.createElement('div'); it.className = 'pmaf-i';
                const a = document.createElement('span'); a.className = 'pmaf-s'; a.textContent = en.site || '—';
                const b = document.createElement('span'); b.className = 'pmaf-u'; b.textContent = en.username || '';
                it.append(a, b);
                it.onclick = () => { const inp = target; close(); if (inp) { fill(inp, en.password); inp.focus(); } };
                pop.appendChild(it);
            });
        }
        document.body.appendChild(pop);
        const r = input.getBoundingClientRect();
        const w = Math.max(220, Math.min(r.width, 340));
        pop.style.width = w + 'px';
        pop.style.left = Math.max(6, Math.min(r.left, innerWidth - w - 6)) + 'px';
        const h = pop.offsetHeight;
        pop.style.top = ((r.bottom + h + 8 > innerHeight) ? Math.max(6, r.top - h - 4) : r.bottom + 4) + 'px';
    }

    document.addEventListener('focusin', (e) => {
        const t = e.target;
        if (t && t.matches && t.matches(SEL) && !t.matches(DENY)) show(t);
        else if (pop && (!t || !pop.contains(t))) close();
    });
    document.addEventListener('focusout', (e) => {
        if (target && e.target === target) hideTimer = setTimeout(close, 150);
    });
    document.addEventListener('keydown', (e) => { if (pop && e.key === 'Escape') { e.stopPropagation(); close(); } }, true);
    document.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);

    window.PMAutofill = { close, selector: SEL };
})();
