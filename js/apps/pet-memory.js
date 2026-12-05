(function () {
    'use strict';
    if (typeof window === 'undefined' || window.PetMemory) return;
    const KEY = 'berkeos_pet_memory', MAX = 30, NUDGE_MIN = 90;
    const T = (typeof window !== 'undefined' && window.WowT) || ((tr, en) => tr);
    const load = () => { try { const a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
    const save = a => { try { localStorage.setItem(KEY, JSON.stringify(a.slice(-MAX))); } catch (e) { } };

    function parse(txt) {
        const s = String(txt || '').trim();
        if (/^(her ?şeyi unut|hepsini unut|forget (everything|all))\b/i.test(s)) return { type: 'clear' };
        const m = /^(hatırla|hatirla|remember)\s*[:,\-]?\s+(.{2,200})$/i.exec(s);
        return m ? { type: 'add', text: m[2].trim() } : null;
    }
    if (typeof module !== 'undefined' && module.exports) module.exports = { parse };
    if (typeof document === 'undefined') return;

    function onUserText(txt) {
        const c = parse(txt); if (!c) return;
        if (c.type === 'clear') { save([]); return; }
        const a = load(); if (!a.some(x => x.t.toLowerCase() === c.text.toLowerCase())) { a.push({ t: c.text, at: Date.now() }); save(a); }
    }
    function memoryBlock() {
        const a = load(); if (!a.length) return '';
        return '\n\nThings the user asked you to remember (use naturally, never invent others): ' + a.map(x => '- ' + x.t).join('; ');
    }

    window.PetMemory = { list: load, add: t => onUserText('remember: ' + t), clear: () => save([]), parse };

    let tries = 0;
    (function wrap() {
        if (typeof BerkePet === 'undefined' || typeof BerkePet.ai !== 'function') { setTimeout(wrap, tries++ < 40 ? 500 : 3000); return; }
        if (BerkePet._memWrapped) return; BerkePet._memWrapped = true;
        const orig = BerkePet.ai;
        BerkePet.ai = function (messages, o) {
            try {
                const sys = messages && messages[0];
                if (sys && sys.role === 'system' && /a cute desktop pet living in BerkeOS/.test(sys.content || '')) {
                    const last = [...messages].reverse().find(m => m.role === 'user');
                    if (last) onUserText(last.content);
                    const blk = memoryBlock();
                    if (blk) messages = [Object.assign({}, sys, { content: sys.content + blk })].concat(messages.slice(1));
                }
            } catch (e) { }
            return orig.call(this, messages, o);
        };
    })();

    const nudged = {};
    setInterval(() => {
        try {
            if (!window.BerkePet || !BerkePet.cfg || !BerkePet.cfg.on || !window.ScreenTime || document.hidden) return;
            const today = ScreenTime.totals(1), now = Date.now();
            for (const id in today) {
                const min = today[id] / 60; if (min < NUDGE_MIN) continue;
                if (nudged[id] && now - nudged[id] < NUDGE_MIN * 60000) continue;
                nudged[id] = now;
                let name = id; try { name = BerkeDW.apps.find(a => a.id === id).name; } catch (e) { }
                BerkePet.say(T('Bugün {app} ile {min} dakika geçirdin. Biraz mola verip su içmeye ne dersin? 💧', 'You spent {min} min in {app} today. How about a short break? 💧').replace('{app}', name).replace('{min}', String(Math.round(min))));
                break;
            }
        } catch (e) { }
    }, 120000);
})();
