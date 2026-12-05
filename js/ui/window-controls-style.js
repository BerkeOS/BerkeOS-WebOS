const WinCtlStyle = {
    KEY: 'berkeos_winctl_style',
    get: function () {
        try { return localStorage.getItem(this.KEY) === 'mac' ? 'mac' : 'default'; } catch (e) { return 'default'; }
    },
    apply: function () {
        document.documentElement.classList.toggle('winctl-mac', this.get() === 'mac');
    },
    set: function (style) {
        try { localStorage.setItem(this.KEY, style === 'mac' ? 'mac' : 'default'); } catch (e) {}
        this.apply();
        if (typeof switchSettingsTab === 'function') { try { switchSettingsTab('personalization'); } catch (e) {} }
    },
    renderSettings: function () {
        const cur = this.get();
        const btn = (id, label, dots) => {
            const on = cur === id;
            return '<button onclick="WinCtlStyle.set(\'' + id + '\')" class="btn-secondary" style="flex:1;padding:10px 8px;font-size:12px;display:flex;flex-direction:column;align-items:center;gap:8px;'
                + 'background:' + (on ? 'rgba(0,212,255,0.15)' : 'rgba(255,255,255,0.04)') + ';'
                + 'border:1px solid ' + (on ? 'rgba(0,212,255,0.3)' : 'rgba(255,255,255,0.06)') + ';'
                + 'color:' + (on ? '#00D4FF' : '#aaa') + ';">' + dots + '<span>' + label + '</span></button>';
        };
        const dot = (c) => '<span style="width:12px;height:12px;border-radius:50%;background:' + c + ';display:inline-block;"></span>';
        const macDots = '<span style="display:flex;gap:6px;">' + dot('#FF5F57') + dot('#FEBC2E') + dot('#28C840') + '</span>';
        const defDots = '<span style="display:flex;gap:6px;color:#bbb;font-size:12px;letter-spacing:4px;">─ □ ✕</span>';
        return '<div class="settings-section">'
            + '<h4>🪟 ' + tl('l.window_controls_style.window_buttons') + '</h4>'
            + '<div style="color:#888;font-size:11.5px;margin-bottom:12px;">'
            + tl('l.window_controls_style.choose_how_the_close_minimize_maximi')
            + '</div>'
            + '<div style="display:flex;gap:8px;">'
            + btn('default', tl('l.personalization.default'), defDots)
            + btn('mac', 'macOS', macDots)
            + '</div></div>';
    }
};
window.WinCtlStyle = WinCtlStyle;
WinCtlStyle.apply();
