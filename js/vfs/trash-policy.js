const TrashPolicy = {
    KEY: 'berkeos_trash_policy',
    OPTIONS: [0, 7, 14, 30, 60, 90],
    _timer: null,

    get days() {
        const v = LiteStore.get(this.KEY, null);
        const d = v && Number(v.days);
        return this.OPTIONS.includes(d) ? d : 0;
    },
    set: function (days) {
        days = Number(days);
        if (!this.OPTIONS.includes(days)) days = 0;
        LiteStore.set(this.KEY, { days });
        return days;
    },
    label: function (d) {
        return d === 0 ? tl('l.trash_policy.off') : tl('l.trash_policy.d_days', { d });
    },
    countExpired: function (days) {
        return (typeof VirtualFS !== 'undefined') ? VirtualFS._expiredTrash(days).length : 0;
    },
    leftLabel: function (entry) {
        const d = this.days;
        if (!d || !entry) return '';
        const ts = Date.parse(entry.deletedAt);
        if (!isFinite(ts)) return '';
        const left = Math.ceil((ts + d * 86400000 - Date.now()) / 86400000);
        if (left <= 0) return '⏳ ' + tl('l.trash_policy.deleting_soon');
        return '⏳ ' + tl('l.trash_policy.deletes_in_left_day_v', { left, v: left === 1 ? '' : 's' });
    },
    runNow: function (verbose) {
        if (typeof VirtualFS === 'undefined') return 0;
        const d = this.days;
        if (!d) {
            if (verbose && typeof showNotification === 'function') showNotification('🗑️ ' + tl('l.trash_policy.recycle_bin'), tl('l.trash_policy.auto_clean_is_off_turn_it_on_from_th'), '🗑️', true);
            return 0;
        }
        const n = VirtualFS.purgeExpiredTrash(d);
        if (typeof showNotification === 'function' && (n > 0 || verbose)) {
            showNotification('🗑️ ' + tl('l.trash_policy.recycle_bin'),
                n > 0 ? tl('l.trash_policy.n_item_s_older_than_d_days_were_permanen', { n, d })
                      : tl('l.trash_policy.no_old_items_to_delete'), '🗑️', true);
        }
        if (n > 0 && typeof renderExplorer === 'function' && VirtualFS.viewingTrash && document.querySelector('.window[data-app="explorer"]')) {
            try { renderExplorer(); } catch (e) {}
        }
        return n;
    },
    init: function () {
        if (this._timer) return;
        setTimeout(() => this.runNow(false), 12000);
        this._timer = setInterval(() => this.runNow(false), 30 * 60 * 1000);
    }
};
window.TrashPolicy = TrashPolicy;
document.addEventListener('DOMContentLoaded', () => TrashPolicy.init());
