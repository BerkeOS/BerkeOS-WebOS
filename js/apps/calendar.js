
        const CalendarState = {
            viewYear: 0,
            viewMonth: 0,
            selectedDateKey: null
        };

        const CALENDAR_EVENT_COLORS = ['#00D4FF', '#FF6B35', '#34C759', '#FFCC00', '#AF52DE', '#FF3B30'];

        function calendarLoadEvents() {
            try {
                return JSON.parse(localStorage.getItem('berkeos_calendar_events') || '{}');
            } catch (e) {
                return {};
            }
        }

        function calendarSaveEvents(events) {
            localStorage.setItem('berkeos_calendar_events', JSON.stringify(events));
        }

        function calendarDateKey(y, m, d) {
            return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        }

        function setupCalendar(win) {
            const now = new Date();
            CalendarState.viewYear = now.getFullYear();
            CalendarState.viewMonth = now.getMonth();
            CalendarState.selectedDateKey = calendarDateKey(now.getFullYear(), now.getMonth(), now.getDate());
            renderCalendar();
        }

        function calendarNavMonth(delta) {
            CalendarState.viewMonth += delta;
            if (CalendarState.viewMonth > 11) { CalendarState.viewMonth = 0; CalendarState.viewYear++; }
            if (CalendarState.viewMonth < 0) { CalendarState.viewMonth = 11; CalendarState.viewYear--; }
            renderCalendar();
        }

        function calendarGoToday() {
            const now = new Date();
            CalendarState.viewYear = now.getFullYear();
            CalendarState.viewMonth = now.getMonth();
            CalendarState.selectedDateKey = calendarDateKey(now.getFullYear(), now.getMonth(), now.getDate());
            renderCalendar();
        }

        function calendarSelectDay(key) {
            CalendarState.selectedDateKey = key;
            renderCalendar();
        }

        function calendarAddEvent() {
            if (!CalendarState.selectedDateKey) return;
            const title = prompt('Etkinlik başlığı:');
            if (!title) return;
            const time = prompt('Saat (opsiyonel, ör. 14:30):', '') || '';

            const events = calendarLoadEvents();
            const key = CalendarState.selectedDateKey;
            if (!events[key]) events[key] = [];
            events[key].push({
                id: 'ev_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
                title,
                time,
                color: CALENDAR_EVENT_COLORS[events[key].length % CALENDAR_EVENT_COLORS.length]
            });
            calendarSaveEvents(events);
            showNotification('📅 Etkinlik Eklendi', `${title}${time ? ' — ' + time : ''}`, '📅', true);
            renderCalendar();
        }

        function calendarDeleteEvent(key, id) {
            const events = calendarLoadEvents();
            if (!events[key]) return;
            events[key] = events[key].filter(ev => ev.id !== id);
            if (!events[key].length) delete events[key];
            calendarSaveEvents(events);
            renderCalendar();
        }

        function renderCalendar() {
            const win = document.querySelector('.window[data-app="calendar"]');
            if (!win) return;
            const body = win.querySelector('.window-body');
            const events = calendarLoadEvents();

            const y = CalendarState.viewYear, m = CalendarState.viewMonth;
            const firstDay = new Date(y, m, 1);
            const startOffset = (firstDay.getDay() + 6) % 7;
            const daysInMonth = new Date(y, m + 1, 0).getDate();
            const monthName = firstDay.toLocaleString(getCurrentLocale(), { month: 'long' });
            const now = new Date();
            const todayKey = calendarDateKey(now.getFullYear(), now.getMonth(), now.getDate());

            let cells = '';
            for (let i = 0; i < startOffset; i++) cells += `<div></div>`;
            for (let d = 1; d <= daysInMonth; d++) {
                const key = calendarDateKey(y, m, d);
                const dayEvents = events[key] || [];
                const isToday = key === todayKey;
                const isSelected = key === CalendarState.selectedDateKey;
                cells += `
                    <div onclick="calendarSelectDay('${key}')" style="padding:6px 4px;border-radius:8px;cursor:pointer;text-align:center;min-height:44px;display:flex;flex-direction:column;align-items:center;gap:3px;
                         ${isSelected ? 'background:rgba(0,212,255,0.18);outline:1px solid rgba(0,212,255,0.4);' : isToday ? 'background:rgba(255,255,255,0.06);' : ''}">
                        <span style="font-size:13px;color:${isToday ? '#00D4FF' : '#ccc'};font-weight:${isToday ? '700' : '400'};">${d}</span>
                        <div style="display:flex;gap:2px;">
                            ${dayEvents.slice(0, 3).map(ev => `<span style="width:5px;height:5px;border-radius:50%;background:${ev.color};"></span>`).join('')}
                        </div>
                    </div>
                `;
            }

            const selectedEvents = events[CalendarState.selectedDateKey] || [];
            const selectedDateObj = CalendarState.selectedDateKey ? new Date(CalendarState.selectedDateKey + 'T00:00:00') : null;
            const selectedLabel = selectedDateObj
                ? selectedDateObj.toLocaleDateString(getCurrentLocale(), { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' })
                : t('calendar.pick_day', 'Bir gün seç');

            body.innerHTML = `
                <div style="display:flex;height:100%;background:rgba(0,0,0,0.15);">
                    <div style="flex:1.4;display:flex;flex-direction:column;padding:16px;border-right:1px solid rgba(255,255,255,0.06);">
                        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
                            <button onclick="calendarNavMonth(-1)" style="${calBtnStyle()}">◀</button>
                            <div style="color:#fff;font-size:16px;font-weight:600;">${monthName} ${y}</div>
                            <button onclick="calendarNavMonth(1)" style="${calBtnStyle()}">▶</button>
                        </div>
                        <button onclick="calendarGoToday()" style="align-self:center;margin-bottom:12px;${calBtnStyle()}">📍 ${t('calendar.today', 'Bugün')}</button>
                        <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center;font-size:11px;color:#666;margin-bottom:6px;">
                            ${[t('calendar.day_mon','Pt'), t('calendar.day_tue','Sa'), t('calendar.day_wed','Ça'), t('calendar.day_thu','Pe'), t('calendar.day_fri','Cu'), t('calendar.day_sat','Ct'), t('calendar.day_sun','Pz')].map(d => `<span>${d}</span>`).join('')}
                        </div>
                        <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;">
                            ${cells}
                        </div>
                    </div>
                    <div style="width:260px;padding:16px;display:flex;flex-direction:column;overflow-y:auto;">
                        <div style="color:#fff;font-size:14px;font-weight:600;margin-bottom:4px;">${selectedLabel}</div>
                        <button onclick="calendarAddEvent()" style="margin:10px 0;padding:8px;background:rgba(0,212,255,0.15);border:1px solid rgba(0,212,255,0.2);border-radius:8px;color:#00D4FF;cursor:pointer;font-size:13px;">+ ${t('calendar.add_event', 'Etkinlik Ekle')}</button>
                        <div style="display:flex;flex-direction:column;gap:6px;">
                            ${selectedEvents.length === 0
                                ? `<div style="color:#555;font-size:12px;text-align:center;padding:20px 0;">${t('calendar.no_events', 'Bu gün için etkinlik yok')}</div>`
                                : selectedEvents.map(ev => `
                                    <div style="display:flex;align-items:center;gap:8px;padding:8px 10px;background:rgba(255,255,255,0.04);border-left:3px solid ${ev.color};border-radius:6px;">
                                        <div style="flex:1;min-width:0;">
                                            <div style="color:#eee;font-size:13px;word-break:break-word;">${Security.escapeHtml(ev.title)}</div>
                                            ${ev.time ? `<div style="color:#888;font-size:11px;">🕐 ${Security.escapeHtml(ev.time)}</div>` : ''}
                                        </div>
                                        <span onclick="calendarDeleteEvent('${CalendarState.selectedDateKey}', '${ev.id}')" style="cursor:pointer;color:#666;font-size:14px;">✕</span>
                                    </div>
                                `).join('')}
                        </div>
                    </div>
                </div>
            `;
        }

        function calBtnStyle() {
            return 'padding:5px 10px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.08);border-radius:6px;color:#ccc;cursor:pointer;font-size:13px;';
        }
