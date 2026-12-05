const BerkeCoin = {
    KEY: 'berkeos_berkecoin',
    COIN_VALUE: 10,
    JOKE_COST: 50,

    get: function() {
        try { return Math.max(0, parseInt(localStorage.getItem(this.KEY), 10) || 0); }
        catch (e) { return 0; }
    },

    _set: function(n) {
        n = Math.max(0, Math.floor(n));
        try { localStorage.setItem(this.KEY, String(n)); } catch (e) {}
        window.dispatchEvent(new CustomEvent('berkecoin:change', { detail: { balance: n } }));
        return n;
    },

    add: function(n) {
        n = Math.floor(Number(n));
        if (!isFinite(n) || n <= 0) return this.get();
        return this._set(this.get() + n);
    },

    spend: function(n) {
        n = Math.floor(Number(n));
        if (!isFinite(n) || n <= 0) return false;
        const cur = this.get();
        if (cur < n) return false;
        this._set(cur - n);
        return true;
    }
};
window.BerkeCoin = BerkeCoin;

window.addEventListener('storage', (e) => {
    if (e.key === BerkeCoin.KEY) {
        window.dispatchEvent(new CustomEvent('berkecoin:change', { detail: { balance: BerkeCoin.get() } }));
    }
});
