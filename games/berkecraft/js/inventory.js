(function () {
  'use strict';
  const BC = window.BC = window.BC || {};

  const maxStack = id => { const d = BC.DEFS[id]; return d && !d.isBlock && d.tool ? 1 : 64; };

  function Inventory() {
    this.slots = new Array(36).fill(null);
    this.sel = 0;
  }
  const P = Inventory.prototype;

  P.held = function () { return this.slots[this.sel]; };

  P.add = function (id, n) {
    const mx = maxStack(id);
    for (let i = 0; i < 36 && n > 0; i++) {
      const s = this.slots[i];
      if (s && s.id === id && s.n < mx) { const k = Math.min(n, mx - s.n); s.n += k; n -= k; }
    }
    for (let i = 0; i < 36 && n > 0; i++) {
      if (!this.slots[i]) { const k = Math.min(n, mx); this.slots[i] = { id: id, n: k }; n -= k; }
    }
    return n;
  };
  P.count = function (id) { let c = 0; for (const s of this.slots) if (s && s.id === id) c += s.n; return c; };
  P.remove = function (id, n) {
    for (let i = 35; i >= 0 && n > 0; i--) {
      const s = this.slots[i];
      if (s && s.id === id) { const k = Math.min(n, s.n); s.n -= k; n -= k; if (s.n <= 0) this.slots[i] = null; }
    }
    return n === 0;
  };
  P.useHeld = function () {
    const s = this.slots[this.sel]; if (!s) return;
    s.n--; if (s.n <= 0) this.slots[this.sel] = null;
  };
  P.canCraft = function (r) { for (const [id, n] of r[2]) if (this.count(id) < n) return false; return true; };
  P.craft = function (r) {
    if (!this.canCraft(r)) return false;
    for (const [id, n] of r[2]) this.remove(id, n);
    const left = this.add(r[0], r[1]);
    if (left > 0) return left < r[1] || true;
    return true;
  };
  P.clear = function () { this.slots.fill(null); };

  P.serialize = function () { return { sel: this.sel, slots: this.slots.map(s => s ? [s.id, s.n] : 0) }; };
  P.load = function (o) {
    this.clear(); if (!o) return;
    this.sel = o.sel | 0;
    (o.slots || []).forEach((s, i) => { if (s && i < 36 && BC.DEFS[s[0]]) this.slots[i] = { id: s[0], n: Math.max(1, Math.min(64, s[1] | 0)) }; });
  };

  BC.Inventory = Inventory;
  BC.maxStack = maxStack;
})();
