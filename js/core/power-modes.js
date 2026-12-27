
        const PowerModes = {
            current: localStorage.getItem('berkeos_power_mode') || 'performance',
            set: function(mode) {
                this.current = mode;
                localStorage.setItem('berkeos_power_mode', mode);
                const label = { saver: t('power.saver', '🔋 Enerji Tasarrufu'), balanced: t('power.balanced', '⚖️ Dengeli'), performance: t('power.performance', '⚡ Performans') }[mode];
                showNotification(t('power.notif_title', '⚡ Güç Modu'), t('power.switched_to', null, {mode: label}), '⚡');
                updatePowerModeBadge();
                try { document.dispatchEvent(new CustomEvent('berkeos:powermode', { detail: { mode: mode } })); } catch (e) {}
            }
        };

        function updatePowerModeBadge() {
            const el = document.getElementById('power-mode-badge');
            if (!el) return;
            const map = { saver: TrayIcons.powerSaver, balanced: TrayIcons.powerBalanced, performance: TrayIcons.powerPerformance };
            el.innerHTML = map[PowerModes.current] || TrayIcons.powerBalanced;
        }

        function togglePowerModeMenu() {
            const existing = document.getElementById('power-mode-panel');
            if (existing) { existing.remove(); return; }
            const popup = document.createElement('div');
            popup.id = 'power-mode-panel';
            popup.className = 'glass';
            popup.style.cssText = 'position:fixed;bottom:56px;right:16px;width:220px;z-index:9998;border-radius:12px;padding:10px;';
            const modes = [['saver', t('power.saver', '🔋 Enerji Tasarrufu')], ['balanced', t('power.balanced', '⚖️ Dengeli')], ['performance', t('power.performance', '⚡ Performans')]];
            popup.innerHTML = modes.map(([id, label]) => `
                <div onclick="PowerModes.set('${id}'); document.getElementById('power-mode-panel').remove();" style="padding:8px 12px;border-radius:8px;cursor:pointer;font-size:13px;color:${PowerModes.current === id ? '#00D4FF' : '#ddd'};background:${PowerModes.current === id ? 'rgba(0,212,255,0.1)' : 'transparent'};margin-bottom:2px;">${label}</div>
            `).join('');
            document.body.appendChild(popup);
            setTimeout(() => {
                document.addEventListener('click', function closeCb(e) {
                    if (!popup.contains(e.target) && e.target.id !== 'power-mode-badge') {
                        popup.remove();
                        document.removeEventListener('click', closeCb);
                    }
                });
            }, 10);
        }

        function closeBatteryPanel() {
            const p = document.getElementById('battery-panel');
            if (!p) return;
            clearInterval(p._tick);
            document.removeEventListener('mousedown', p._out, true);
            document.removeEventListener('keydown', p._key, true);
            p.remove();
        }
        function toggleBatteryPanel(anchor) {
            if (document.getElementById('battery-panel')) { closeBatteryPanel(); return; }
            document.querySelectorAll('.volume-slider, .calendar-popup, #power-mode-panel').forEach(e => e.remove());
            if (typeof NetworkPanel !== 'undefined' && NetworkPanel._panel) NetworkPanel.close();
            if (document.querySelector('.notif-panel') && typeof closeNotificationPanel === 'function') closeNotificationPanel();

            const panel = document.createElement('div');
            panel.id = 'battery-panel';
            const fromMenubar = !!(anchor && anchor.closest && anchor.closest('#berke-menubar'));
            panel.style.cssText = 'z-index:99980;width:252px;bottom:auto;';
            panel.dataset.from = fromMenubar ? 'menubar' : 'bar';
            if (fromMenubar && window.Menubar && Menubar.skin) Menubar.skin(panel);
            const paint = () => {
                const b = (typeof hardware !== 'undefined' && hardware.battery) ? hardware.battery : { level: 100, charging: true };
                const lvl = Math.max(0, Math.min(100, Math.round(b.level)));
                const col = lvl <= 20 && !b.charging ? '#ff5a52' : '#30d158';
                const modes = [['saver', t('power.saver', '🔋 Enerji Tasarrufu')], ['balanced', t('power.balanced', '⚖️ Dengeli')], ['performance', t('power.performance', '⚡ Performans')]];
                panel.innerHTML = `
                    <div style="display:flex;align-items:baseline;justify-content:space-between;">
                        <div style="font-size:34px;font-weight:300;line-height:1;">${lvl}<span style="font-size:16px;opacity:.7;">%</span></div>
                        <div style="font-size:12px;opacity:.75;">${b.charging ? '⚡ ' + t('power.charging', 'Şarj oluyor') : t('power.on_battery', 'Pilde')}</div>
                    </div>
                    <div style="height:8px;border-radius:99px;background:rgba(128,128,128,.28);margin:12px 0 14px;overflow:hidden;"><div style="width:${lvl}%;height:100%;border-radius:99px;background:${col};transition:width .4s ease;"></div></div>
                    <div style="font-size:11px;letter-spacing:.06em;text-transform:uppercase;opacity:.55;margin-bottom:6px;">${t('power.mode_h', 'Güç Modu')}</div>
                    ${modes.map(([id, label]) => `
                        <div data-pm="${id}" style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px;border-radius:9px;cursor:pointer;font-size:13px;margin-bottom:2px;color:${PowerModes.current === id ? 'var(--pp-acc, #4fd8ff)' : 'inherit'};background:${PowerModes.current === id ? 'color-mix(in srgb, var(--pp-acc, #4fd8ff) 18%, transparent)' : 'transparent'};">
                            <span>${label}</span>${PowerModes.current === id ? '<span>✓</span>' : ''}
                        </div>`).join('')}`;
            };
            paint();
            panel.addEventListener('click', (e) => {
                const row = e.target.closest('[data-pm]'); if (!row) return;
                if (PowerModes.current !== row.dataset.pm) PowerModes.set(row.dataset.pm);
                paint();
            });
            panel.addEventListener('mouseover', (e) => { const r = e.target.closest('[data-pm]'); if (r && PowerModes.current !== r.dataset.pm) r.style.background = 'rgba(128,128,128,.18)'; });
            panel.addEventListener('mouseout', (e) => { const r = e.target.closest('[data-pm]'); if (r && PowerModes.current !== r.dataset.pm) r.style.background = 'transparent'; });
            document.body.appendChild(panel);

            const ar = anchor ? anchor.getBoundingClientRect() : { left: innerWidth - 60, right: innerWidth - 16, top: innerHeight - 50, bottom: innerHeight - 10 };
            const w = panel.offsetWidth, h = panel.offsetHeight;
            const below = ar.top < innerHeight / 2;
            const left = Math.max(8, Math.min(ar.right - w, innerWidth - w - 8));
            const top = below ? Math.min(ar.bottom + 8, innerHeight - h - 8) : Math.max(8, ar.top - h - 10);
            panel.style.left = left + 'px'; panel.style.top = top + 'px';
            if (below) panel.style.transformOrigin = 'top right';

            panel._tick = setInterval(() => { if (!panel.isConnected) return closeBatteryPanel(); paint(); }, 2000);
            panel._out = (e) => { if (!panel.contains(e.target) && !(anchor && anchor.contains(e.target))) closeBatteryPanel(); };
            panel._key = (e) => { if (e.key === 'Escape') closeBatteryPanel(); };
            document.addEventListener('mousedown', panel._out, true);
            document.addEventListener('keydown', panel._key, true);
        }
        window.toggleBatteryPanel = toggleBatteryPanel;
        window.closeBatteryPanel = closeBatteryPanel;


        (function () {
            if (window.__berkePowerFx) return; window.__berkePowerFx = true;
            const MODES = ['saver', 'balanced', 'performance'];
            const CAP_FPS = { saver: 30, balanced: 0, performance: 0 };
            const root = document.documentElement;

            const origRAF = window.requestAnimationFrame.bind(window);
            const origCAF = window.cancelAnimationFrame.bind(window);
            const pending = new Map();
            let nextId = 1e9, gateT = -1;
            function schedule(id, cb) {
                pending.set(id, origRAF(function (ts) {
                    const cap = CAP_FPS[PowerModes.current] || 0;
                    if (cap && ts !== gateT) {
                        if (gateT >= 0 && ts - gateT < 1000 / cap - 2) { schedule(id, cb); return; }
                        gateT = ts;
                    }
                    pending.delete(id);
                    cb(ts);
                }));
            }
            window.requestAnimationFrame = function (cb) {
                if (typeof cb !== 'function') return origRAF(cb);
                const id = nextId++; schedule(id, cb); return id;
            };
            window.cancelAnimationFrame = function (id) {
                if (pending.has(id)) { origCAF(pending.get(id)); pending.delete(id); } else origCAF(id);
            };

            const st = document.createElement('style');
            st.id = 'power-mode-fx';
            st.textContent =
                'html.pm-saver *, html.pm-saver *::before, html.pm-saver *::after {' +
                ' animation-iteration-count: 1 !important; }';
            (document.head || root).appendChild(st);

            PowerModes.apply = function () {
                const m = MODES.indexOf(this.current) >= 0 ? this.current : 'balanced';
                MODES.forEach(x => root.classList.toggle('pm-' + x, x === m));
                root.dataset.powerMode = m;
                gateT = -1;
                try { window.dispatchEvent(new CustomEvent('berke-powermode', { detail: { mode: m } })); } catch (e) {}
            };
            const baseSet = PowerModes.set;
            PowerModes.set = function (mode) {
                if (MODES.indexOf(mode) < 0) mode = 'balanced';
                baseSet.call(this, mode);
                this.apply();
            };
            window.addEventListener('storage', function (e) {
                if (e.key === 'berkeos_power_mode' && MODES.indexOf(e.newValue) >= 0) { PowerModes.current = e.newValue; PowerModes.apply(); updatePowerModeBadge(); }
            });
            PowerModes.apply();
        })();
