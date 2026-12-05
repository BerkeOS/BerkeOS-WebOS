
        const ClockApp = {
            activeTab: 'alarms',
            KEY: 'berkeos_alarms',
            _tickStarted: false,

            _key: function() {
                return (typeof SystemUsers !== 'undefined') ? SystemUsers.key(this.KEY) : this.KEY;
            },

            loadAlarms: function() {
                try { return JSON.parse(localStorage.getItem(this._key()) || '[]'); }
                catch (e) { return []; }
            },
            saveAlarms: function(a) {
                localStorage.setItem(this._key(), JSON.stringify(a));
            },
            init: function() {
                if (this._tickStarted) return;
                this._tickStarted = true;
                setInterval(() => this.checkAlarms(), 15000);
            },
            checkAlarms: function() {
                const alarms = this.loadAlarms();
                if (!alarms.length) return;
                const now = (typeof NTPClock !== 'undefined') ? NTPClock.now() : new Date();
                const hh = now.getHours(), mm = now.getMinutes();
                const fireKey = `${now.toDateString()}-${hh}:${mm}`;
                let changed = false;
                alarms.forEach(a => {
                    if (!a.enabled) return;
                    if (a.hour === hh && a.minute === mm && a._firedKey !== fireKey) {
                        a._firedKey = fireKey;
                        changed = true;
                        const timeStr = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
                        showNotification('⏰ ' + (a.label || t('clock.alarm', 'Alarm')), t('clock.alarm_firing', null, { time: timeStr }), '⏰');
                    }
                });
                if (changed) this.saveAlarms(alarms);
            },

            timerTotalSec: 0,
            timerRemainingSec: 0,
            timerInterval: null,
            timerRunning: false,

            swElapsedMs: 0,
            swStartTs: 0,
            swInterval: null,
            swRunning: false,
            swLaps: []
        };

        function setupClockApp(win) {
            renderClockApp();
        }

        function clockSwitchTab(tab) {
            ClockApp.activeTab = tab;
            renderClockApp();
        }

        function renderClockApp() {
            const win = document.querySelector('.window[data-app="clock"]');
            if (!win) return;
            const body = win.querySelector('.window-body');
            body.style.padding = '0';

            const tabs = [
                ['alarms', '⏰', t('clock.tab_alarms', 'Alarmlar')],
                ['timer', '⏳', t('clock.tab_timer', 'Zamanlayıcı')],
                ['stopwatch', '⏱️', t('clock.tab_stopwatch', 'Kronometre')]
                ].concat(typeof renderPomodoroTab === 'function' ? [
                ['pomodoro', '🍅', tl('l.clock_app.pomodoro')],
                ['tasks', '✅', tl('l.clock_app.tasks')]
                ] : []);

            body.innerHTML = `
                <div style="display:flex;flex-direction:column;height:100%;">
                    <div style="display:flex;flex-wrap:wrap;gap:6px;padding:10px 12px;background:rgba(255,255,255,0.03);border-bottom:1px solid rgba(255,255,255,0.06);">
                        ${tabs.map(([id, icon, label]) => `
                            <button onclick="clockSwitchTab('${id}')" style="padding:7px 14px;background:${ClockApp.activeTab === id ? 'rgba(0,212,255,0.15)' : 'rgba(255,255,255,0.04)'};border:1px solid ${ClockApp.activeTab === id ? 'rgba(0,212,255,0.3)' : 'rgba(255,255,255,0.06)'};border-radius:8px;color:${ClockApp.activeTab === id ? '#00D4FF' : '#aaa'};cursor:pointer;font-size:12.5px;">${icon} ${label}</button>
                        `).join('')}
                    </div>
                    <div id="clock-tab-content" style="flex:1;overflow:auto;padding:18px;">
                        ${ClockApp.activeTab === 'alarms' ? renderAlarmsTab() : ClockApp.activeTab === 'timer' ? renderTimerTab() : (ClockApp.activeTab === 'pomodoro' && typeof renderPomodoroTab === 'function') ? renderPomodoroTab() : (ClockApp.activeTab === 'tasks' && typeof renderTasksTab === 'function') ? renderTasksTab() : renderStopwatchTab()}
                    </div>
                </div>
            `;
        }

        function renderAlarmsTab() {
            const alarms = ClockApp.loadAlarms();
            return `
                <div style="display:flex;gap:8px;margin-bottom:16px;flex-wrap:wrap;align-items:center;">
                    <input type="time" id="new-alarm-time" style="padding:8px 10px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.06);border-radius:8px;color:#fff;font-size:14px;outline:none;" value="08:00">
                    <input type="text" id="new-alarm-label" placeholder="${t('clock.alarm_label_placeholder', 'Alarm etiketi (opsiyonel)')}" style="flex:1;min-width:140px;padding:8px 12px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.06);border-radius:8px;color:#fff;font-size:13px;outline:none;">
                    <button onclick="clockAddAlarm()" class="btn-primary" style="padding:8px 16px;font-size:13px;">${t('clock.add_alarm', '+ Alarm Ekle')}</button>
                </div>
                <div style="display:flex;flex-direction:column;gap:8px;">
                    ${alarms.length === 0 ? `<div style="color:#666;text-align:center;padding:30px 0;font-size:13px;">⏰ ${t('clock.no_alarms', 'Henüz alarm yok.')}</div>` : ''}
                    ${alarms.map(a => `
                        <div style="display:flex;align-items:center;gap:12px;background:rgba(255,255,255,0.04);border-radius:10px;padding:12px 14px;">
                            <div style="flex:1;">
                                <div style="color:#fff;font-size:20px;font-weight:600;">${String(a.hour).padStart(2, '0')}:${String(a.minute).padStart(2, '0')}</div>
                                ${a.label ? `<div style="color:#888;font-size:12px;">${Security.escapeHtml(a.label)}</div>` : ''}
                            </div>
                            <label style="position:relative;display:inline-block;width:38px;height:22px;">
                                <input type="checkbox" ${a.enabled ? 'checked' : ''} onchange="clockToggleAlarm('${a.id}', this.checked)" style="opacity:0;width:0;height:0;">
                                <span onclick="const cb=this.previousElementSibling;cb.checked=!cb.checked;clockToggleAlarm('${a.id}', cb.checked);" style="position:absolute;cursor:pointer;inset:0;background:${a.enabled ? '#00D4FF' : 'rgba(255,255,255,0.15)'};border-radius:22px;transition:0.15s;">
                                    <span style="position:absolute;height:16px;width:16px;left:${a.enabled ? '19px' : '3px'};bottom:3px;background:#fff;border-radius:50%;transition:0.15s;"></span>
                                </span>
                            </label>
                            <span onclick="clockDeleteAlarm('${a.id}')" style="cursor:pointer;color:#FF4757;font-size:12px;padding:4px 8px;">🗑️ ${t('clock.delete', 'Sil')}</span>
                        </div>
                    `).join('')}
                </div>
            `;
        }

        function clockAddAlarm() {
            const timeInput = document.getElementById('new-alarm-time');
            const labelInput = document.getElementById('new-alarm-label');
            if (!timeInput || !timeInput.value) return;
            const [hour, minute] = timeInput.value.split(':').map(Number);
            const alarms = ClockApp.loadAlarms();
            alarms.push({ id: 'a' + Date.now(), hour, minute, label: (labelInput?.value || '').trim(), enabled: true });
            alarms.sort((x, y) => (x.hour * 60 + x.minute) - (y.hour * 60 + y.minute));
            ClockApp.saveAlarms(alarms);
            renderClockApp();
        }

        function clockToggleAlarm(id, enabled) {
            const alarms = ClockApp.loadAlarms();
            const a = alarms.find(x => x.id === id);
            if (a) { a.enabled = enabled; ClockApp.saveAlarms(alarms); }
        }

        function clockDeleteAlarm(id) {
            let alarms = ClockApp.loadAlarms();
            alarms = alarms.filter(x => x.id !== id);
            ClockApp.saveAlarms(alarms);
            renderClockApp();
        }

        function renderTimerTab() {
            const remaining = ClockApp.timerRunning || ClockApp.timerRemainingSec > 0 ? ClockApp.timerRemainingSec : 0;
            const hh = Math.floor(remaining / 3600);
            const mm = Math.floor((remaining % 3600) / 60);
            const ss = remaining % 60;
            const showSetup = !ClockApp.timerRunning && ClockApp.timerRemainingSec === 0;

            return `
                <div style="display:flex;flex-direction:column;align-items:center;gap:20px;padding-top:10px;">
                    ${showSetup ? `
                        <div style="display:flex;gap:10px;align-items:center;">
                            <div style="text-align:center;">
                                <input type="number" id="timer-h" min="0" max="23" value="0" style="width:60px;padding:8px;text-align:center;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.06);border-radius:8px;color:#fff;font-size:18px;">
                                <div style="color:#888;font-size:11px;margin-top:4px;">${t('clock.timer_hours', 'Saat')}</div>
                            </div>
                            <span style="color:#888;font-size:20px;">:</span>
                            <div style="text-align:center;">
                                <input type="number" id="timer-m" min="0" max="59" value="5" style="width:60px;padding:8px;text-align:center;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.06);border-radius:8px;color:#fff;font-size:18px;">
                                <div style="color:#888;font-size:11px;margin-top:4px;">${t('clock.timer_minutes', 'Dakika')}</div>
                            </div>
                            <span style="color:#888;font-size:20px;">:</span>
                            <div style="text-align:center;">
                                <input type="number" id="timer-s" min="0" max="59" value="0" style="width:60px;padding:8px;text-align:center;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.06);border-radius:8px;color:#fff;font-size:18px;">
                                <div style="color:#888;font-size:11px;margin-top:4px;">${t('clock.timer_seconds', 'Saniye')}</div>
                            </div>
                        </div>
                    ` : `
                        <div id="timer-display" style="font-size:48px;font-weight:700;color:#00D4FF;font-variant-numeric:tabular-nums;">
                            ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}
                        </div>
                    `}
                    <div style="display:flex;gap:10px;">
                        ${showSetup
                            ? `<button onclick="clockTimerStart()" class="btn-primary" style="padding:10px 24px;font-size:14px;">▶️ ${t('clock.start', 'Başlat')}</button>`
                            : ClockApp.timerRunning
                                ? `<button onclick="clockTimerPause()" class="btn-secondary" style="padding:10px 24px;font-size:14px;">⏸️ ${t('clock.pause', 'Duraklat')}</button>`
                                : `<button onclick="clockTimerResume()" class="btn-primary" style="padding:10px 24px;font-size:14px;">▶️ ${t('clock.start', 'Başlat')}</button>`
                        }
                        ${showSetup ? '' : `<button onclick="clockTimerReset()" class="btn-secondary" style="padding:10px 24px;font-size:14px;">↺ ${t('clock.reset', 'Sıfırla')}</button>`}
                    </div>
                </div>
            `;
        }

        function clockTimerTick() {
            if (!document.querySelector('.window[data-app="clock"]')) {
                clearInterval(ClockApp.timerInterval);
                ClockApp.timerInterval = null;
                return;
            }
            ClockApp.timerRemainingSec--;
            if (ClockApp.timerRemainingSec <= 0) {
                clearInterval(ClockApp.timerInterval);
                ClockApp.timerInterval = null;
                ClockApp.timerRunning = false;
                ClockApp.timerRemainingSec = 0;
                showNotification(t('clock.timer_done_title', '⏱️ Zamanlayıcı'), t('clock.timer_done_msg', 'Süre doldu!'), '⏱️');
            }
            if (ClockApp.activeTab === 'timer') renderClockApp();
        }

        function clockTimerStart() {
            const h = parseInt(document.getElementById('timer-h')?.value) || 0;
            const m = parseInt(document.getElementById('timer-m')?.value) || 0;
            const s = parseInt(document.getElementById('timer-s')?.value) || 0;
            const total = h * 3600 + m * 60 + s;
            if (total <= 0) return;
            ClockApp.timerTotalSec = total;
            ClockApp.timerRemainingSec = total;
            ClockApp.timerRunning = true;
            clearInterval(ClockApp.timerInterval);
            ClockApp.timerInterval = setInterval(clockTimerTick, 1000);
            renderClockApp();
        }

        function clockTimerResume() {
            if (ClockApp.timerRemainingSec <= 0) return;
            ClockApp.timerRunning = true;
            clearInterval(ClockApp.timerInterval);
            ClockApp.timerInterval = setInterval(clockTimerTick, 1000);
            renderClockApp();
        }

        function clockTimerPause() {
            ClockApp.timerRunning = false;
            clearInterval(ClockApp.timerInterval);
            ClockApp.timerInterval = null;
            renderClockApp();
        }

        function clockTimerReset() {
            ClockApp.timerRunning = false;
            clearInterval(ClockApp.timerInterval);
            ClockApp.timerInterval = null;
            ClockApp.timerRemainingSec = 0;
            ClockApp.timerTotalSec = 0;
            renderClockApp();
        }

        function renderStopwatchTab() {
            const ms = ClockApp.swElapsedMs;
            const totalSec = Math.floor(ms / 1000);
            const mm = Math.floor(totalSec / 60);
            const ss = totalSec % 60;
            const cs = Math.floor((ms % 1000) / 10);
            return `
                <div style="display:flex;flex-direction:column;align-items:center;gap:20px;padding-top:10px;">
                    <div id="stopwatch-display" style="font-size:48px;font-weight:700;color:#00D4FF;font-variant-numeric:tabular-nums;">
                        ${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}.${String(cs).padStart(2, '0')}
                    </div>
                    <div style="display:flex;gap:10px;">
                        ${!ClockApp.swRunning
                            ? `<button onclick="clockStopwatchStart()" class="btn-primary" style="padding:10px 24px;font-size:14px;">▶️ ${t('clock.start', 'Başlat')}</button>`
                            : `<button onclick="clockStopwatchPause()" class="btn-secondary" style="padding:10px 24px;font-size:14px;">⏸️ ${t('clock.pause', 'Duraklat')}</button>`
                        }
                        ${ClockApp.swRunning ? `<button onclick="clockStopwatchLap()" class="btn-secondary" style="padding:10px 24px;font-size:14px;">🚩 ${t('clock.lap', 'Tur')}</button>` : ''}
                        <button onclick="clockStopwatchReset()" class="btn-secondary" style="padding:10px 24px;font-size:14px;">↺ ${t('clock.reset', 'Sıfırla')}</button>
                    </div>
                    <div style="width:100%;max-width:260px;display:flex;flex-direction:column;gap:4px;">
                        ${ClockApp.swLaps.length === 0 ? `<div style="color:#666;text-align:center;font-size:12px;">${t('clock.no_laps', 'Henüz tur yok.')}</div>` : ''}
                        ${ClockApp.swLaps.map((lapMs, i) => {
                            const s = Math.floor(lapMs / 1000);
                            return `<div style="display:flex;justify-content:space-between;color:#ccc;font-size:12.5px;padding:4px 8px;background:rgba(255,255,255,0.03);border-radius:6px;">
                                <span>${t('clock.lap', 'Tur')} ${i + 1}</span><span>${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}</span>
                            </div>`;
                        }).reverse().join('')}
                    </div>
                </div>
            `;
        }

        function clockStopwatchTick() {
            if (!document.querySelector('.window[data-app="clock"]')) {
                clearInterval(ClockApp.swInterval);
                ClockApp.swInterval = null;
                return;
            }
            ClockApp.swElapsedMs = Date.now() - ClockApp.swStartTs;
            const disp = document.getElementById('stopwatch-display');
            if (disp && ClockApp.activeTab === 'stopwatch') {
                const totalSec = Math.floor(ClockApp.swElapsedMs / 1000);
                const mm = Math.floor(totalSec / 60), ss = totalSec % 60, cs = Math.floor((ClockApp.swElapsedMs % 1000) / 10);
                disp.textContent = `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
            }
        }

        function clockStopwatchStart() {
            ClockApp.swStartTs = Date.now() - ClockApp.swElapsedMs;
            ClockApp.swRunning = true;
            clearInterval(ClockApp.swInterval);
            ClockApp.swInterval = setInterval(clockStopwatchTick, 30);
            renderClockApp();
        }

        function clockStopwatchPause() {
            ClockApp.swRunning = false;
            clearInterval(ClockApp.swInterval);
            ClockApp.swInterval = null;
            renderClockApp();
        }

        function clockStopwatchLap() {
            ClockApp.swLaps.push(ClockApp.swElapsedMs);
            renderClockApp();
        }

        function clockStopwatchReset() {
            ClockApp.swRunning = false;
            clearInterval(ClockApp.swInterval);
            ClockApp.swInterval = null;
            ClockApp.swElapsedMs = 0;
            ClockApp.swLaps = [];
            renderClockApp();
        }
