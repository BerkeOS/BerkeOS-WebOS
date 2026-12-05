
        const Themes = {
            BerkeDark: { background: 'linear-gradient(135deg, #0A0A1A, #1A1A3E, #0D1B2A, #2D1B0E)', taskbar: 'rgba(10,10,26,0.85)',
                window: 'rgba(20,20,40,0.92)', accent: '#00D4FF' },
            BerkeLight: { background: 'linear-gradient(135deg, #F0F4F8, #E8ECF1, #D5DCE6)', taskbar: 'rgba(240,244,248,0.85)',
                window: 'rgba(255,255,255,0.92)', accent: '#0066CC' },
            BerkeNeon: { background: 'linear-gradient(135deg, #0A0A0A, #1A0033, #000033)', taskbar: 'rgba(10,0,10,0.85)',
                window: 'rgba(20,0,30,0.92)', accent: '#FF00FF' },
            BerkeNature: { background: 'linear-gradient(135deg, #0A1A0A, #1A3A1A, #0D2B0D)', taskbar: 'rgba(10,20,10,0.85)',
                window: 'rgba(20,40,20,0.92)', accent: '#00FF88' },
            BerkeOcean: { background: 'linear-gradient(135deg, #001A2A, #00334A, #001A33)', taskbar: 'rgba(0,20,30,0.85)',
                window: 'rgba(0,30,50,0.92)', accent: '#0088FF' },

            BerkeDefault: { background: 'linear-gradient(135deg, #0A0A1A, #1A1A3E, #0D1B2A, #2D1B0E)', taskbar: 'rgba(24,38,52,0.1)',
                window: 'rgba(0,0,0,0.1)', accent: '#00d4ff',
                settings: {
                "berkeos_icon_size": "32",
                "berkeos_taskbar_opacity": "10",
                "berkeos_taskbar_color": "#182634",
                "berkeos_taskbar_blur": "30",
                "berkeos_selbox_accent": "#ffffff",
                "berkeos_selbox_opacity": "16",
                "berkeos_selbox_blur": "0",
                "berkeos_musicwidget_accent": "#ffffff",
                "berkeos_musicwidget_opacity": "10",
                "berkeos_musicwidget_blur": "50",
                "berkeos_musicwidget_radius": "32",
                "berkeos_musicwidget_width": "200",
                "berkeos_musicwidget_cover1": "#000000",
                "berkeos_musicwidget_cover2": "#2b2a2c",
                "berkeos_musicwidget_cover3": "#2e2e33",
                "berkeos_clockwidget_accent": "#e00000",
                "berkeos_clockwidget_opacity": "0",
                "berkeos_clockwidget_blur": "0",
                "berkeos_clockwidget_radius": "14",
                "berkeos_weatherwidget_accent": "#000000",
                "berkeos_weatherwidget_opacity": "25",
                "berkeos_weatherwidget_blur": "0",
                "berkeos_weatherwidget_radius": "32",
                "berkeos_weatherwidget_width": "220",
                "berkeos_startmenu_accent": "#ffffff",
                "berkeos_startmenu_opacity": "30",
                "berkeos_startmenu_blur": "42",
                "berkeos_startmenu_radius": "4",
                "berkeos_startmenu_columns": "3",
                "berkeos_startmenu_compact": "false",
                "berkeos_window_theme": "{\"colorHex\":\"#000000\",\"opacity\":10,\"blur\":14,\"radius\":0}"
            } },

            BerkeSunset: { background: 'linear-gradient(135deg, #2B0A1F, #5C1A33, #A8412A, #E8893A)', taskbar: 'rgba(43,10,31,0.85)',
                window: 'rgba(52,18,34,0.92)', accent: '#FF8A3D' },
            BerkeAurora: { background: 'linear-gradient(135deg, #04121F, #0B3A3F, #1B6B5A, #3A2B6B)', taskbar: 'rgba(4,18,31,0.85)',
                window: 'rgba(8,32,40,0.92)', accent: '#5CFFC8' },
            BerkeDracula: { background: 'linear-gradient(135deg, #1E1F29, #282A36, #343746)', taskbar: 'rgba(30,31,41,0.88)',
                window: 'rgba(40,42,54,0.94)', accent: '#BD93F9' },
            BerkeNord: { background: 'linear-gradient(135deg, #242933, #2E3440, #3B4252)', taskbar: 'rgba(36,41,51,0.88)',
                window: 'rgba(46,52,64,0.94)', accent: '#88C0D0' },
            BerkeRose: { background: 'linear-gradient(135deg, #1F0F1A, #3D1A33, #5A2545)', taskbar: 'rgba(31,15,26,0.85)',
                window: 'rgba(48,20,40,0.92)', accent: '#FF6FAE' },
            BerkeForest: { background: 'linear-gradient(135deg, #07140D, #10281A, #1B3B22, #2B2A14)', taskbar: 'rgba(7,20,13,0.86)',
                window: 'rgba(14,32,20,0.93)', accent: '#9BE564' },
            BerkeMidnight: { background: 'linear-gradient(135deg, #02030D, #070B26, #0C1240)', taskbar: 'rgba(2,3,13,0.88)',
                window: 'rgba(8,12,36,0.94)', accent: '#6C8CFF' },
            BerkeCyber: { background: 'linear-gradient(135deg, #0D0221, #261447, #0F084B, #00131F)', taskbar: 'rgba(13,2,33,0.86)',
                window: 'rgba(24,10,48,0.93)', accent: '#F9F002' },
            BerkeAero: { background: 'linear-gradient(135deg, #0B4F7A, #1D9BE0, #3DB88B, #0B6B2A)', taskbar: 'rgba(11,79,122,0.78)',
                window: 'rgba(14,70,104,0.88)', accent: '#7DF0FF' },
            BerkeMono: { background: 'linear-gradient(135deg, #0A0A0A, #161616, #222222)', taskbar: 'rgba(10,10,10,0.9)',
                window: 'rgba(24,24,24,0.95)', accent: '#E0E0E0' }
        };

        function applyTheme(themeName, userPicked) {
            const theme = Themes[themeName];
            if (!theme) return;
            if (theme.settings && userPicked) {
                let changed = false;
                try {
                    Object.keys(theme.settings).forEach(k => {
                        const v = String(theme.settings[k]);
                        if (localStorage.getItem(k) !== v) { localStorage.setItem(k, v); changed = true; }
                    });
                    localStorage.setItem('berkeos_theme', themeName);
                } catch (e) {}
                if (changed) { setTimeout(() => location.reload(), 300); }
            }
            let _hasWp = false;
            try {
                const _k = (typeof wpKey === 'function') ? wpKey : (n) => 'berkeos_' + n;
                _hasWp = !!(localStorage.getItem(_k('wallpaper_url')) || localStorage.getItem(_k('wallpaper_solid')));
            } catch (e) {}
            if (!_hasWp) document.getElementById('bg-container').style.background = theme.background;
            document.getElementById('taskbar').style.background = theme.taskbar;
            document.querySelectorAll('.window').forEach(win => { win.style.background = theme.window; });
            document.querySelectorAll('.terminal-prompt, .taskbar-start .logo, .btn-primary').forEach(el => {
                el.style.color = theme.accent;
            });
            BerkeOS.store.theme = themeName;
            try { localStorage.setItem('berkeos_theme', themeName); } catch (e) {}
        }
