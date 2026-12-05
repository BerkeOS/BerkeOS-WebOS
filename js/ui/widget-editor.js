
        function toggleWidgetEdit(e) {
            if (e) e.stopPropagation();
            const board = document.getElementById('desktop-widgets');
            const toolbar = document.getElementById('widget-edit-toolbar');
            const entering = !toolbar.classList.contains('active');
            toolbar.classList.toggle('active', entering);
            board.classList.toggle('edit-mode', entering);
        }

        function toggleWidgetAddMenu(e) {
            if (e) e.stopPropagation();
            widgetAddAction('widgets');
        }

        function widgetAddAction(kind) {  }

        function widgetEditAction(action) {
            const W = window.WidgetDnD;
            if (action === 'done') {
                toggleWidgetEdit();
            } else if (action === 'back') {
                if (W && W.undo && W.undo()) showNotification(t('widgeteditor.title', '🧩 Widget'), t('widgeteditor.undone', 'Son değişiklik geri alındı.'), '↩', true);
                else showNotification(t('widgeteditor.title', '🧩 Widget'), t('widgeteditor.nothing_to_undo', 'Geri alınacak değişiklik yok.'), '↩', true);
            } else if (action === 'magic') {
                const n = (W && W.arrange) ? W.arrange() : 0;
                showNotification(t('widgeteditor.magic_title', '🪄 Widget'), n ? t('widgeteditor.arranged', 'Widget\'lar otomatik düzenlendi.') : t('widgeteditor.no_widgets', 'Düzenlenecek widget yok.'), '🪄', true);
            } else if (action === 'refresh') {
                try { updateClock(); } catch (e) {}
                try { if (typeof musicSyncWidget === 'function') musicSyncWidget(); } catch (e) {}
                try { if (typeof WeatherService !== 'undefined' && WeatherService.refresh) WeatherService.refresh(true); } catch (e) {}
                try { if (typeof SystemMonitor !== 'undefined' && SystemMonitor.refresh) SystemMonitor.refresh(); } catch (e) {}
                showNotification(t('widgeteditor.refresh_title', '🔄 Widget'), t('widgeteditor.data_refreshed', 'Widget verileri yenilendi.'), '🔄', true);
            }
        }
