(function () {
  'use strict';
  const BC = window.BC = window.BC || {};
  const $ = id => document.getElementById(id);
  const t = (k, p) => BC.t(k, p);

  const CATS = ['all', 'building', 'nature', 'ores', 'tools', 'food'];
  const UIinv = {
    open: false, cursor: null, g: null, cat: 'all', q: '', showAll: false,

    show: function (g) {
      this.g = g; this.open = true; this.cursor = null;
      BC.UI.show('s-inv');
      this.render();
    },
    close: function () {
      if (!this.open) return;
      const g = this.g;
      if (this.cursor) { if (g.mode !== 'creative') { const left = g.inv.add(this.cursor.id, this.cursor.n); if (left > 0) g.throwItem(this.cursor.id, left); } this.cursor = null; }
      this.open = false; this.updateCursor();
    },
    relabel: function () { if (this.open) this.render(); },

    updateCursor: function () {
      const el = $('cursor-item');
      if (!this.open || !this.cursor) { el.classList.add('hidden'); return; }
      el.classList.remove('hidden');
      el.innerHTML = '<img src="' + BC.iconURL(this.cursor.id, 40) + '">' + (this.cursor.n > 1 ? '<span>' + this.cursor.n + '</span>' : '');
    },

    slotEl: function (stack, onclick, cls) {
      const d = document.createElement('div'); d.className = 'islot' + (cls ? ' ' + cls : '');
      if (stack) {
        d.innerHTML = '<img src="' + BC.iconURL(stack.id, 40) + '" draggable="false">' + (stack.n > 1 ? '<span>' + stack.n + '</span>' : '');
        d.title = BC.name(stack.id);
      }
      d.onmousedown = e => { e.preventDefault(); e.stopPropagation(); BC.Audio.click(); onclick(e); };
      d.oncontextmenu = e => e.preventDefault();
      return d;
    },

    clickSlot: function (i, e) {
      const inv = this.g.inv, s = inv.slots[i], c = this.cursor, right = e.button === 2;
      if (e.shiftKey && s && !c) {
        const rest = i < 9 ? [9, 36] : [0, 9]; let n = s.n;
        const mx = BC.maxStack(s.id);
        for (let k = rest[0]; k < rest[1] && n > 0; k++) { const o = inv.slots[k]; if (o && o.id === s.id && o.n < mx) { const m = Math.min(n, mx - o.n); o.n += m; n -= m; } }
        for (let k = rest[0]; k < rest[1] && n > 0; k++) if (!inv.slots[k]) { inv.slots[k] = { id: s.id, n: n }; n = 0; }
        if (n === 0) inv.slots[i] = null; else s.n = n;
      } else if (!c) {
        if (s) { if (right && s.n > 1) { const h = Math.ceil(s.n / 2); this.cursor = { id: s.id, n: h }; s.n -= h; } else { this.cursor = s; inv.slots[i] = null; } }
      } else if (!s) {
        if (right) { inv.slots[i] = { id: c.id, n: 1 }; c.n--; if (c.n <= 0) this.cursor = null; } else { inv.slots[i] = c; this.cursor = null; }
      } else if (s.id === c.id) {
        const mx = BC.maxStack(s.id), room = mx - s.n, m = right ? Math.min(1, room) : Math.min(c.n, room);
        s.n += m; c.n -= m; if (c.n <= 0) this.cursor = null;
      } else { inv.slots[i] = c; this.cursor = s; }
      this.render();
    },

    render: function () {
      const g = this.g, root = $('inv-root'); root.innerHTML = '';
      const panel = document.createElement('div'); panel.className = 'inv-panel'; root.appendChild(panel);
      const creative = g.mode === 'creative';
      const h = document.createElement('h3'); h.textContent = t(creative ? 'inv.creative' : 'inv.title'); panel.appendChild(h);

      if (creative) {
        const bar = document.createElement('div'); bar.className = 'inv-bar';
        const q = document.createElement('input'); q.className = 'mc-input sm'; q.placeholder = t('inv.search'); q.value = this.q;
        q.oninput = () => { this.q = q.value; this.fillPalette(); };
        q.onmousedown = e => e.stopPropagation(); q.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') { q.blur(); } };
        bar.appendChild(q);
        const chips = document.createElement('div'); chips.className = 'chips';
        CATS.forEach(c => {
          const b = document.createElement('button'); b.className = 'chip' + (c === this.cat ? ' sel' : ''); b.textContent = t('cat.' + c);
          b.onmousedown = e => { e.stopPropagation(); BC.Audio.click(); this.cat = c; this.render(); };
          chips.appendChild(b);
        });
        bar.appendChild(chips); panel.appendChild(bar);
        const pal = document.createElement('div'); pal.className = 'palette'; pal.id = 'palette'; panel.appendChild(pal);
        this.fillPalette();
      } else {
        const lab = document.createElement('div'); lab.className = 'lbl'; lab.textContent = t('inv.crafting'); panel.appendChild(lab);
        const wrap = document.createElement('div'); wrap.className = 'recipes'; panel.appendChild(wrap);
        const list = BC.RECIPES.map(r => ({ r: r, can: g.inv.canCraft(r) })).sort((a, b) => (b.can ? 1 : 0) - (a.can ? 1 : 0));
        const shown = list.filter(x => x.can || this.showAll);
        if (!shown.length) { const e = document.createElement('div'); e.className = 'empty'; e.textContent = t('inv.noRecipe'); wrap.appendChild(e); }
        shown.forEach(x => {
          const r = x.r, d = document.createElement('div'); d.className = 'recipe' + (x.can ? ' can' : '');
          const need = r[2].map(([id, n]) => BC.name(id) + ' ×' + n).join(', ');
          d.title = BC.name(r[0]) + ' ×' + r[1] + '\n' + need;
          d.innerHTML = '<img src="' + BC.iconURL(r[0], 40) + '"><span class="rc">×' + r[1] + '</span><div class="needs">' + r[2].map(([id, n]) => '<i><img src="' + BC.iconURL(id, 40) + '">' + n + '</i>').join('') + '</div>';
          d.onmousedown = e => {
            e.preventDefault(); e.stopPropagation();
            if (g.inv.craft(r)) { BC.Audio.craft(); BC.UI.toast(t('toast.crafted', { name: BC.name(r[0]) })); this.render(); }
          };
          wrap.appendChild(d);
        });
        const tog = document.createElement('button'); tog.className = 'chip' + (this.showAll ? ' sel' : ''); tog.textContent = t('inv.allRecipes');
        tog.onmousedown = e => { e.stopPropagation(); this.showAll = !this.showAll; this.render(); };
        panel.appendChild(tog);
        const grid = document.createElement('div'); grid.className = 'igrid'; panel.appendChild(grid);
        for (let i = 9; i < 36; i++) grid.appendChild(this.slotEl(g.inv.slots[i], e => this.clickSlot(i, e)));
      }

      const hl = document.createElement('div'); hl.className = 'lbl'; hl.textContent = t('inv.hotbar'); panel.appendChild(hl);
      const row = document.createElement('div'); row.className = 'hrow'; panel.appendChild(row);
      const hg = document.createElement('div'); hg.className = 'igrid one'; row.appendChild(hg);
      for (let i = 0; i < 9; i++) hg.appendChild(this.slotEl(g.inv.slots[i], e => this.clickSlot(i, e), i === g.inv.sel ? 'cur' : ''));
      if (creative) {
        const tr = this.slotEl(null, () => { this.cursor = null; this.render(); }, 'trash'); tr.title = t('inv.trash'); tr.innerHTML = '<b>🗑</b>';
        row.appendChild(tr);
      }
      $('s-inv').onmousedown = e => {
        if (e.target === $('s-inv') || e.target === root) {
          if (this.cursor) { g.throwItem(this.cursor.id, this.cursor.n); this.cursor = null; this.render(); }
        }
      };
      this.updateCursor();
    },

    fillPalette: function () {
      const pal = $('palette'); if (!pal) return; pal.innerHTML = '';
      const q = this.q.trim().toLowerCase();
      BC.CREATIVE_LIST.forEach(id => {
        const d = BC.DEFS[id];
        if (this.cat !== 'all' && d.cat !== this.cat && !(this.cat === 'food' && !d.isBlock && d.cat === 'food')) return;
        if (q && BC.name(id).toLowerCase().indexOf(q) < 0) return;
        const mx = BC.maxStack(id);
        pal.appendChild(this.slotEl({ id: id, n: 1 }, e => {
          const g = this.g;
          if (e.shiftKey) { g.inv.add(id, mx); this.render(); return; }
          this.cursor = { id: id, n: e.button === 2 ? 1 : mx }; this.updateCursor();
        }));
      });
    }
  };
  document.addEventListener('mousemove', e => {
    if (!UIinv.open) return;
    const el = $('cursor-item'); el.style.left = e.clientX + 'px'; el.style.top = e.clientY + 'px';
  });
  BC.InvUI = UIinv;
})();
