
(function (root) {
    'use strict';
    var BootOptions = {
        _el: null, _onKey: null,
        isOpen: function () { return !!BootOptions._el; },
        close: function () {
            if (BootOptions._onKey) document.removeEventListener('keydown', BootOptions._onKey, true);
            if (BootOptions._el && BootOptions._el.parentNode) BootOptions._el.parentNode.removeChild(BootOptions._el);
            BootOptions._el = BootOptions._onKey = null;
        },
        open: function (onChoice) {
            if (BootOptions._el) return;
            var T = root.ASI18n.t, host = document.getElementById('boot-screen') || document.body;
            var wrap = document.createElement('div'); wrap.id = 'bf-boot-options'; wrap.className = 'bf-bo';
            var box = document.createElement('div'); box.className = 'bf-bo-box'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', T('boot.optionsTitle'));
            var h = document.createElement('h2'); h.className = 'bf-bo-title'; h.textContent = T('boot.optionsTitle'); box.appendChild(h);
            var list = document.createElement('div'); list.setAttribute('role', 'menu'); box.appendChild(list);
            var defs = [['continue', 'boot.continue'], ['setup', 'o.act.setup'], ['recovery', 'cat.recovery'], ['safe', 's.safeNext'], ['startupOff', 's.startupOff']];
            var btns = [];
            function choose(id) { BootOptions.close(); onChoice(id); }
            defs.forEach(function (d, i) {
                var b = document.createElement('button'); b.type = 'button'; b.className = 'bf-bo-item'; b.setAttribute('role', 'menuitem');
                b.dataset.choice = d[0]; b.textContent = (i + 1) + '.  ' + T(d[1]);
                b.addEventListener('click', function () { choose(d[0]); });
                list.appendChild(b); btns.push(b);
            });
            var help = document.createElement('p'); help.className = 'bf-bo-help'; help.textContent = T('boot.optionsHelp'); box.appendChild(help);
            wrap.appendChild(box); host.appendChild(wrap);
            btns[0].focus();
            BootOptions._el = wrap;
            BootOptions._onKey = function (e) {
                var i = btns.indexOf(document.activeElement), k = e.key;
                if (k === 'ArrowDown' || k === 'ArrowRight' || (k === 'Tab' && !e.shiftKey)) { e.preventDefault(); btns[(i + 1) % btns.length].focus(); }
                else if (k === 'ArrowUp' || k === 'ArrowLeft' || (k === 'Tab' && e.shiftKey)) { e.preventDefault(); btns[(i - 1 + btns.length) % btns.length].focus(); }
                else if (k === 'Escape') { e.preventDefault(); choose('continue'); }
                else if (/^[1-5]$/.test(k)) { e.preventDefault(); choose(defs[+k - 1][0]); }
                else if (k === 'Enter' || k === ' ') { e.preventDefault(); if (i >= 0) choose(defs[i][0]); }
                else return;
                e.stopPropagation();
            };
            document.addEventListener('keydown', BootOptions._onKey, true);
        }
    };
    root.BootOptions = BootOptions;
})(window);
