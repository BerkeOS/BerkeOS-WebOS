const SelectionMerge = {
    MAX_GAP: 40,
    _raf: 0,

    update: function () {
        this._raf = 0;
        const sel = Array.from(document.querySelectorAll('.desktop-icon.selected'));
        document.querySelectorAll('.desktop-icon.sj').forEach(el => {
            el.classList.remove('sj', 'sj-t', 'sj-r', 'sj-b', 'sj-l', 'sj-d', 'sj-x');
            el.style.removeProperty('--sg-x'); el.style.removeProperty('--sg-y');
        });
        if (sel.length < 2) return;
        const info = sel.map(el => ({
            el, l: parseFloat(el.style.left) || 0, t: parseFloat(el.style.top) || 0,
            w: el.offsetWidth, h: el.offsetHeight, r: null, b: null
        }));
        const near = (a, b) => Math.abs(a - b) < 2;
        info.forEach(a => {
            let best = null;
            info.forEach(b => {
                if (b === a || !near(a.t, b.t)) return;
                const gap = b.l - (a.l + a.w);
                if (gap < -1 || gap > this.MAX_GAP) return;
                if (!best || gap < best.gap) best = { o: b, gap: Math.max(0, gap) };
            });
            a.r = best;
            best = null;
            info.forEach(b => {
                if (b === a || !near(a.l, b.l)) return;
                const gap = b.t - (a.t + a.h);
                if (gap < -1 || gap > this.MAX_GAP) return;
                if (!best || gap < best.gap) best = { o: b, gap: Math.max(0, gap) };
            });
            a.b = best;
        });
        info.forEach(a => {
            const c = a.el.classList;
            const x = !!(a.r && a.b && a.r.o.b && a.b.o.r && a.r.o.b.o === a.b.o.r.o);
            const d = x;
            a.el.classList.add('sj');
            if (a.r) { c.add('sj-r'); a.r.o.el.classList.add('sj-l'); a.el.style.setProperty('--sg-x', a.r.gap + 'px'); }
            if (a.b) { c.add('sj-b'); a.b.o.el.classList.add('sj-t'); a.el.style.setProperty('--sg-y', a.b.gap + 'px'); }
            if (d) c.add('sj-d');
            if (x) c.add('sj-x');
        });
        info.forEach(a => a.el.classList.add('sj'));
    },

    schedule: function () { if (!this._raf) this._raf = requestAnimationFrame(() => this.update()); },

    init: function () {
        if (this._mo) return;
        this._mo = new MutationObserver(recs => {
            for (const r of recs) {
                const t = r.target;
                if (!t.classList || !t.classList.contains('desktop-icon')) continue;
                const was = /(^|\s)selected(\s|$)/.test(r.oldValue || '');
                if (was !== t.classList.contains('selected')) { this.schedule(); return; }
            }
        });
        this._mo.observe(document.body, { attributes: true, subtree: true, attributeFilter: ['class'], attributeOldValue: true });
        ['pointerup', 'mouseup', 'touchend'].forEach(ev => document.addEventListener(ev, () => setTimeout(() => this.schedule(), 120), true));
        window.addEventListener('resize', () => this.schedule());
    }
};
window.SelectionMerge = SelectionMerge;
