
const IconPacks = {
    lucide: {
        strokeWidth: 1.75,
        icons: {
            folder:       '<path d="M3 6a1 1 0 0 1 1-1h4l2 2h9a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6z"/>',
            folderOpen:   '<path d="M3 6a1 1 0 0 1 1-1h4l2 2h9a1 1 0 0 1 1 1v1H5.5a1 1 0 0 0-.95.68L2 17V6z"/><path d="M2 17l2.55-7.32A1 1 0 0 1 5.5 9H21l-2.7 8.7a1 1 0 0 1-.95.68H3a1 1 0 0 1-1-1.38z"/>',
            file:         '<path d="M6 3h8l4 4v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v4h4"/>',
            image:        '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M3 16l5-5 4 4 3-3 6 6"/>',
            trash:        '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13"/><path d="M10 11v6"/><path d="M14 11v6"/>',
            settings:     '<circle cx="12" cy="12" r="3"/><path d="M19.4 13a7.9 7.9 0 0 0 0-2l2-1.4-2-3.4-2.3.7a8 8 0 0 0-1.7-1L15 3h-6l-.4 2.9a8 8 0 0 0-1.7 1l-2.3-.7-2 3.4L4.6 11a7.9 7.9 0 0 0 0 2l-2 1.4 2 3.4 2.3-.7a8 8 0 0 0 1.7 1L9 21h6l.4-2.9a8 8 0 0 0 1.7-1l2.3.7 2-3.4-2-1.4z"/>',
            lock:         '<rect x="4" y="11" width="16" height="9" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
            unlock:       '<rect x="4" y="11" width="16" height="9" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-1.9"/>',
            download:     '<path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M4 19h16"/>',
            upload:       '<path d="M12 21V9"/><path d="M7 14l5-5 5 5"/><path d="M4 19h16"/>',
            plus:         '<path d="M12 5v14"/><path d="M5 12h14"/>',
            edit:         '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/>',
            archive:      '<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8"/><path d="M10 12h4"/>',
            terminal:     '<path d="M4 5h16v14H4z"/><path d="M7 9l3 3-3 3"/><path d="M13 15h4"/>',
            music:        '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
            video:        '<rect x="2" y="5" width="14" height="14" rx="2"/><path d="M16 10l6-4v12l-6-4"/>',
            refresh:      '<path d="M20 11A8 8 0 0 0 6 6.3L3 9"/><path d="M4 13a8 8 0 0 0 14 4.7L21 15"/><path d="M3 5v4h4"/><path d="M21 19v-4h-4"/>',
            x:            '<path d="M6 6l12 12"/><path d="M18 6L6 18"/>',
            stop:         '<rect x="6" y="6" width="12" height="12" rx="2"/>',
            check:        '<path d="M5 12l5 5 9-9"/>',
            search:       '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M20 20l-4.3-4.3"/>',
            star:         '<path d="M12 3l2.6 5.8 6.4.6-4.8 4.3 1.4 6.3L12 17l-5.6 3 1.4-6.3-4.8-4.3 6.4-.6z"/>',
            heart:        '<path d="M12 20s-7-4.4-9.5-8.8C1 8 2 4.5 5.5 4a5 5 0 0 1 6.5 3 5 5 0 0 1 6.5-3C22 4.5 23 8 21.5 11.2 19 15.6 12 20 12 20z"/>',
            arrowLeft:    '<path d="M19 12H5"/><path d="M11 6l-6 6 6 6"/>',
            arrowRight:   '<path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>',
            copy:         '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
            clipboard:    '<rect x="6" y="4" width="12" height="17" rx="2"/><rect x="9" y="2" width="6" height="4" rx="1"/><path d="M9 12h6"/><path d="M9 16h6"/>',
            scissors:     '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.5 8 21 20"/><path d="M8.5 16 21 4"/>',
            info:         '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>',
            clock:        '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>',
            brush:        '<path d="M9.5 14.5c-1.5 1.5-2 3-2 5.5 2.5 0 4-.5 5.5-2l7-7a2.1 2.1 0 0 0-3-3z"/><path d="M4 20c1-1 1-3 0-4"/>',
            home:         '<path d="M4 11 12 4l8 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-6h4v6"/>',
            palette:      '<circle cx="12" cy="12" r="9"/><circle cx="8" cy="10" r="1.2" fill="currentColor" stroke="none"/><circle cx="12" cy="8" r="1.2" fill="currentColor" stroke="none"/><circle cx="16" cy="10" r="1.2" fill="currentColor" stroke="none"/><path d="M12 21a9 9 0 0 1 0-18 8 8 0 0 1 0 16c-1.2 0-2-.7-2-1.8 0-1 .8-1.7 2-1.7h3.5A3.5 3.5 0 0 0 21 12"/>',
            wrench:       '<path d="M14.5 6.5a4 4 0 0 0-5.4 4.6L4 16.2V20h3.8l5.1-5.1a4 4 0 0 0 4.6-5.4l-3 3-2.1-2.1z"/>',
            bot:          '<rect x="5" y="9" width="14" height="10" rx="2"/><path d="M12 9V5"/><circle cx="12" cy="4" r="1.3" fill="currentColor" stroke="none"/><circle cx="9" cy="14" r="1.3" fill="currentColor" stroke="none"/><circle cx="15" cy="14" r="1.3" fill="currentColor" stroke="none"/><path d="M3 12h2"/><path d="M19 12h2"/>',
            puzzle:       '<path d="M9 4h4a1 1 0 0 1 1 1v1.6a1.6 1.6 0 0 0 3 0V6a1 1 0 0 1 1-1h1a2 2 0 0 1 2 2v1a1 1 0 0 1-1 1h-1.6a1.6 1.6 0 0 0 0 3H20a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-1a2 2 0 0 1-2-2v-1a1 1 0 0 0-1-1h-.6a1.6 1.6 0 0 1 0-3H15a1 1 0 0 0 1-1V9a2 2 0 0 0-2-2h-1a1 1 0 0 1-1-1V4.6A1.6 1.6 0 0 0 9 4z"/>',
            zap:          '<path d="M13 2 4 14h6l-1 8 9-12h-6l1-8z"/>',
            globe:        '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18"/><path d="M12 3a14 14 0 0 0 0 18"/>',
            box:          '<path d="M3.5 8 12 3.5 20.5 8 12 12.5z"/><path d="M3.5 8v8L12 20.5V12.5"/><path d="M20.5 8v8L12 20.5"/>',
            rocket:       '<path d="M12 2c3 1 5.5 4 5.5 8 0 3-1.5 5.5-2.5 7l-3-1-3 1c-1-1.5-2.5-4-2.5-7C6.5 6 9 3 12 2z"/><circle cx="12" cy="9" r="1.6"/><path d="M9 16l-2 4"/><path d="M15 16l2 4"/>',
            monitor:      '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8"/><path d="M12 16v4"/>',
            gamepad:      '<rect x="2.5" y="7" width="19" height="11" rx="4"/><path d="M7 10.5v4"/><path d="M5 12.5h4"/><circle cx="16" cy="10.5" r="1" fill="currentColor" stroke="none"/><circle cx="18.5" cy="13" r="1" fill="currentColor" stroke="none"/>',
            cloud:        '<path d="M7 18a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 18 10a4 4 0 0 1-1 8H7z"/>',
            mic:          '<rect x="9" y="2" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v4"/><path d="M8 22h8"/>',
            key:          '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9"/><path d="M16 7l3 3"/><path d="M13 10l2.5 2.5"/>',
            tv:           '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M8 21h8"/><path d="M12 18v3"/>',
            store:        '<path d="M4 9 5 4h14l1 5"/><path d="M4 9v10a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V9"/><path d="M4 9h16"/><path d="M9 20v-5h6v5"/>',
            broom:        '<path d="M19 3 9 13"/><path d="M6 20l3-7 4 4-7 3z"/><path d="M9 13l2 2"/>',
            undo:         '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-2"/>',
            bell:         '<path d="M6 8a6 6 0 0 1 12 0c0 4 1.5 5.5 2 6H4c.5-.5 2-2 2-6z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
            calendar:     '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18"/><path d="M8 3v4"/><path d="M16 3v4"/>',
            calculator:   '<rect x="4" y="2" width="16" height="20" rx="2"/><rect x="7" y="5" width="10" height="4" rx="1"/><circle cx="8" cy="13" r="1" fill="currentColor" stroke="none"/><circle cx="12" cy="13" r="1" fill="currentColor" stroke="none"/><circle cx="16" cy="13" r="1" fill="currentColor" stroke="none"/><circle cx="8" cy="17" r="1" fill="currentColor" stroke="none"/><circle cx="12" cy="17" r="1" fill="currentColor" stroke="none"/><circle cx="16" cy="17" r="1" fill="currentColor" stroke="none"/>',
            table:        '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18"/><path d="M9 4v16"/>',
            device:       '<rect x="4" y="3" width="16" height="12" rx="2"/><path d="M8 21h8"/><path d="M12 17v4"/><circle cx="9" cy="9" r="1.3" fill="currentColor" stroke="none"/><circle cx="15" cy="9" r="1.3" fill="currentColor" stroke="none"/>'
        }
    },
    tabler: {
        strokeWidth: 2,
        icons: {
            folder:       '<path d="M4 6.5A1.5 1.5 0 0 1 5.5 5h3.6a1.5 1.5 0 0 1 1.1.47L11.5 7H18.5A1.5 1.5 0 0 1 20 8.5v9A1.5 1.5 0 0 1 18.5 19h-13A1.5 1.5 0 0 1 4 17.5z"/>',
            folderOpen:   '<path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h3.6a1.5 1.5 0 0 1 1.1.47L11.5 9H19a1 1 0 0 1 .96 1.28l-1.8 6.3A1.5 1.5 0 0 1 16.75 17.6H4z"/><path d="M4 8.5v9a1.1 1.1 0 0 0 1.1 1.1"/>',
            file:         '<path d="M14 3.2V7a1 1 0 0 0 1 1h3.8"/><path d="M6.5 3h7.3L18 6.3V19.5A1.5 1.5 0 0 1 16.5 21h-10A1.5 1.5 0 0 1 5 19.5v-15A1.5 1.5 0 0 1 6.5 3z"/>',
            image:        '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9.5" r="1.8"/><path d="M3 15.5l4.5-4.5a1.5 1.5 0 0 1 2.1 0l6.4 6.4"/><path d="M14.5 13l1.2-1.2a1.5 1.5 0 0 1 2.1 0L21 14.9"/>',
            trash:        '<path d="M4.5 7h15"/><path d="M9.5 7V4.6a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1V7"/><path d="M6.5 7l.9 12.2a1.5 1.5 0 0 0 1.5 1.3h6.2a1.5 1.5 0 0 0 1.5-1.3L17.5 7"/><path d="M10.3 11v6"/><path d="M13.7 11v6"/>',
            settings:     '<path d="M10.3 3.2a1.9 1.9 0 0 1 3.4 0l.4.9a1.9 1.9 0 0 0 2.4 1l.9-.3a1.9 1.9 0 0 1 2.4 2.4l-.3.9a1.9 1.9 0 0 0 1 2.4l.9.4a1.9 1.9 0 0 1 0 3.4l-.9.4a1.9 1.9 0 0 0-1 2.4l.3.9a1.9 1.9 0 0 1-2.4 2.4l-.9-.3a1.9 1.9 0 0 0-2.4 1l-.4.9a1.9 1.9 0 0 1-3.4 0l-.4-.9a1.9 1.9 0 0 0-2.4-1l-.9.3a1.9 1.9 0 0 1-2.4-2.4l.3-.9a1.9 1.9 0 0 0-1-2.4l-.9-.4a1.9 1.9 0 0 1 0-3.4l.9-.4a1.9 1.9 0 0 0 1-2.4l-.3-.9a1.9 1.9 0 0 1 2.4-2.4l.9.3a1.9 1.9 0 0 0 2.4-1z"/><circle cx="12" cy="12" r="3"/>',
            lock:         '<rect x="4.5" y="11.5" width="15" height="8.5" rx="2.5"/><path d="M8.5 11.5V8a3.5 3.5 0 0 1 7 0v3.5"/>',
            unlock:       '<rect x="4.5" y="11.5" width="15" height="8.5" rx="2.5"/><path d="M8.5 11.5V8a3.5 3.5 0 0 1 6.6-1.6"/>',
            download:     '<path d="M12 4v11.5"/><path d="M8 12l4 4.5 4-4.5"/><path d="M5 19.5h14"/>',
            upload:       '<path d="M12 20V8.5"/><path d="M8 12l4-4.5 4 4.5"/><path d="M5 19.5h14"/>',
            plus:         '<path d="M12 5.5v13"/><path d="M5.5 12h13"/>',
            edit:         '<path d="M13.5 5.5l3.6 3.6"/><path d="M4 20l1-3.8L15.6 5.6a1.9 1.9 0 0 1 2.7 0l1.1 1.1a1.9 1.9 0 0 1 0 2.7L8.8 20z"/>',
            archive:      '<rect x="3" y="4.5" width="18" height="3.5" rx="1.2"/><path d="M5 8v10a1.2 1.2 0 0 0 1.2 1.2h11.6A1.2 1.2 0 0 0 19 18V8"/><path d="M10.2 12.5h3.6"/>',
            terminal:     '<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M7.5 9.5l3 2.8-3 2.8"/><path d="M13 15.1h4"/>',
            music:        '<path d="M9.2 18.2V5.3l10.6-2v12.4"/><circle cx="6.2" cy="18.2" r="3.2"/><circle cx="16.8" cy="16.2" r="3.2"/>',
            video:        '<rect x="2" y="5.5" width="14" height="13" rx="2.5"/><path d="M16 10.2l6-3.8v11.2l-6-3.8"/>',
            refresh:      '<path d="M19.5 10.8A7.8 7.8 0 0 0 6.4 6.1L3.5 8.8"/><path d="M4.5 13.2a7.8 7.8 0 0 0 13.1 4.7l2.9-2.7"/><path d="M3 5v4h4"/><path d="M21 19v-4h-4"/>',
            x:            '<path d="M6.5 6.5l11 11"/><path d="M17.5 6.5l-11 11"/>',
            stop:         '<rect x="6" y="6.2" width="12" height="12" rx="2.3"/>',
            check:        '<path d="M4.5 12.5l4.5 4.5 10.5-10.5"/>',
            search:       '<circle cx="10.8" cy="10.8" r="6.8"/><path d="M19.5 19.5l-3.8-3.8"/>',
            star:         '<path d="M12 3.2l2.8 5.9 6.5.7-4.9 4.4 1.4 6.4L12 17.2l-5.8 3.4 1.4-6.4-4.9-4.4 6.5-.7z"/>',
            heart:        '<path d="M12 20.3s-7.3-4.6-9.9-9.2c-1.6-3-.5-6.7 2.9-7.3a5.2 5.2 0 0 1 7 3 5.2 5.2 0 0 1 7-3c3.4.6 4.5 4.3 2.9 7.3-2.6 4.6-9.9 9.2-9.9 9.2z"/>',
            arrowLeft:    '<path d="M19.5 12H5.2"/><path d="M11 5.8l-5.8 6.2 5.8 6.2"/>',
            arrowRight:   '<path d="M4.5 12h14.3"/><path d="M13 5.8l5.8 6.2-5.8 6.2"/>',
            copy:         '<rect x="9.2" y="9.2" width="11.3" height="11.3" rx="2.3"/><path d="M5 14.5V5.7A1.7 1.7 0 0 1 6.7 4h8.8"/>',
            clipboard:    '<rect x="6" y="4" width="12" height="17" rx="2.5"/><rect x="9" y="2" width="6" height="4" rx="1.2"/><path d="M9 12.2h6"/><path d="M9 16.2h6"/>',
            scissors:     '<circle cx="6.2" cy="6.2" r="3.2"/><circle cx="6.2" cy="17.8" r="3.2"/><path d="M8.8 8.2 20.5 19.5"/><path d="M8.8 15.8 20.5 4.5"/>',
            info:         '<circle cx="12" cy="12" r="9.2"/><path d="M12 11.2v5.3"/><path d="M12 7.8h.01"/>',
            clock:        '<circle cx="12" cy="12" r="9.2"/><path d="M12 7.2v5l3.2 3.2"/>',
            brush:        '<path d="M9.7 14.7c-1.6 1.5-2.1 3.1-2.1 5.6 2.6 0 4.2-.5 5.7-2.1l6.8-6.8a2.1 2.1 0 0 0-3-3z"/><path d="M4 20c1.1-1.1 1.1-3.1 0-4.2"/>',
            home:         '<path d="M4 11.3 12 4.5l8 6.8"/><path d="M6.2 9.7V20h11.6V9.7"/><path d="M10.2 20v-6.2h3.6V20"/>',
            palette:      '<circle cx="12" cy="12" r="9.2"/><circle cx="8" cy="10" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="8" r="1.3" fill="currentColor" stroke="none"/><circle cx="16" cy="10" r="1.3" fill="currentColor" stroke="none"/><path d="M12 21.2a9.2 9.2 0 0 1 0-18.4 8.2 8.2 0 0 1 0 16.4c-1.3 0-2.1-.7-2.1-1.9 0-1 .8-1.7 2.1-1.7h3.6a3.6 3.6 0 0 0 3.6-3.6"/>',
            wrench:       '<path d="M14.7 6.7a4.2 4.2 0 0 0-5.7 4.8L4.2 16.3V20h3.7l5.2-5.2a4.2 4.2 0 0 0 4.8-5.7l-3.1 3.1-2.2-2.2z"/>',
            bot:          '<rect x="5" y="9.2" width="14" height="10" rx="2.3"/><path d="M12 9.2V5.3"/><circle cx="12" cy="4.2" r="1.4" fill="currentColor" stroke="none"/><circle cx="9" cy="14.2" r="1.4" fill="currentColor" stroke="none"/><circle cx="15" cy="14.2" r="1.4" fill="currentColor" stroke="none"/><path d="M3 12.2h2"/><path d="M19 12.2h2"/>',
            puzzle:       '<path d="M9.2 4.2h3.8a1.1 1.1 0 0 1 1.1 1.1v1.5a1.7 1.7 0 0 0 3.2 0V6.3a1.1 1.1 0 0 1 1.1-1.1h.9a2.1 2.1 0 0 1 2.1 2.1v.9a1.1 1.1 0 0 1-1.1 1.1h-1.5a1.7 1.7 0 0 0 0 3.2H20a1.1 1.1 0 0 1 1.1 1.1v3.8a1.1 1.1 0 0 1-1.1 1.1h-.9a2.1 2.1 0 0 1-2.1-2.1v-.9a1.1 1.1 0 0 0-1.1-1.1h-.5a1.7 1.7 0 0 1 0-3.2h.5a1.1 1.1 0 0 0 1.1-1.1V9a2.1 2.1 0 0 0-2.1-2.1h-.9a1.1 1.1 0 0 1-1.1-1.1V4.7a1.7 1.7 0 0 0-3.2 0z"/>',
            zap:          '<path d="M13.2 2.2 4.2 14.2h6l-1 8 9-12h-6l1-8z"/>',
            globe:        '<circle cx="12" cy="12" r="9.2"/><path d="M2.8 12h18.4"/><path d="M12 2.8a14.4 14.4 0 0 1 0 18.4"/><path d="M12 2.8a14.4 14.4 0 0 0 0 18.4"/>',
            box:          '<path d="M3.5 8.2 12 3.7l8.5 4.5-8.5 4.5z"/><path d="M3.5 8.2v8L12 20.7v-8"/><path d="M20.5 8.2v8L12 20.7"/>',
            rocket:       '<path d="M12 2.2c3.1 1 5.7 4.1 5.7 8.3 0 3.1-1.5 5.7-2.6 7.2l-3.1-1-3.1 1c-1-1.5-2.6-4.1-2.6-7.2C6.3 6.3 8.9 3.2 12 2.2z"/><circle cx="12" cy="9.2" r="1.7"/><path d="M9 16.4l-2 4.1"/><path d="M15 16.4l2 4.1"/>',
            monitor:      '<rect x="3" y="4.2" width="18" height="12" rx="2.3"/><path d="M8 20.2h8"/><path d="M12 16.2v4"/>',
            gamepad:      '<rect x="2.5" y="7.2" width="19" height="11" rx="4.3"/><path d="M7 10.7v4"/><path d="M5 12.7h4"/><circle cx="16" cy="10.7" r="1.1" fill="currentColor" stroke="none"/><circle cx="18.5" cy="13.2" r="1.1" fill="currentColor" stroke="none"/>',
            cloud:        '<path d="M7 18.2a4.6 4.6 0 0 1-.5-9.2A6.2 6.2 0 0 1 18 10.2a4.1 4.1 0 0 1-1 8H7z"/>',
            mic:          '<rect x="9" y="2.2" width="6" height="11" rx="3"/><path d="M5 11.2a7 7 0 0 0 14 0"/><path d="M12 18.2v4"/><path d="M8 22.2h8"/>',
            key:          '<circle cx="8" cy="15.2" r="4.1"/><path d="M11 12.2l9-9"/><path d="M16 7.2l3 3"/><path d="M13 10.2l2.5 2.5"/>',
            tv:           '<rect x="3" y="6.2" width="18" height="12" rx="2.3"/><path d="M8 21.2h8"/><path d="M12 18.2v3"/>',
            store:        '<path d="M4 9.2 5 4.2h14l1 5"/><path d="M4 9.2v10a1.1 1.1 0 0 0 1.1 1.1h13.8a1.1 1.1 0 0 0 1.1-1.1v-10"/><path d="M4 9.2h16"/><path d="M9 20.2v-5h6v5"/>',
            broom:        '<path d="M19 3.2 9 13.2"/><path d="M6 20.2l3-7 4 4-7 3z"/><path d="M9 13.2l2 2"/>',
            undo:         '<path d="M9 14.2 4 9.2l5-5"/><path d="M4 9.2h10a6.1 6.1 0 0 1 0 12.2h-2"/>',
            bell:         '<path d="M6 8.2a6 6 0 0 1 12 0c0 4 1.5 5.5 2 6H4c.5-.5 2-2 2-6z"/><path d="M10 20.2a2 2 0 0 0 4 0"/>',
            calendar:     '<rect x="3" y="5.2" width="18" height="16" rx="2.3"/><path d="M3 10.2h18"/><path d="M8 3.2v4"/><path d="M16 3.2v4"/>',
            calculator:   '<rect x="4" y="2.2" width="16" height="20" rx="2.3"/><rect x="7" y="5.2" width="10" height="4" rx="1.2"/><circle cx="8" cy="13.2" r="1.1" fill="currentColor" stroke="none"/><circle cx="12" cy="13.2" r="1.1" fill="currentColor" stroke="none"/><circle cx="16" cy="13.2" r="1.1" fill="currentColor" stroke="none"/><circle cx="8" cy="17.2" r="1.1" fill="currentColor" stroke="none"/><circle cx="12" cy="17.2" r="1.1" fill="currentColor" stroke="none"/><circle cx="16" cy="17.2" r="1.1" fill="currentColor" stroke="none"/>',
            table:        '<rect x="3" y="4.2" width="18" height="16" rx="2.3"/><path d="M3 10.2h18"/><path d="M9 4.2v16"/>',
            device:       '<rect x="4" y="3.2" width="16" height="12" rx="2.3"/><path d="M8 21.2h8"/><path d="M12 17.2v4"/><circle cx="9" cy="9.2" r="1.4" fill="currentColor" stroke="none"/><circle cx="15" cy="9.2" r="1.4" fill="currentColor" stroke="none"/>'
        }
    },
    emoji: {
        strokeWidth: null,
        icons: {
            folder: '📁', folderOpen: '📂', file: '📄', image: '🖼️', trash: '🗑️',
            settings: '⚙️', lock: '🔒', unlock: '🔓', download: '📥', upload: '📤',
            plus: '➕', edit: '✏️', archive: '🗜️', terminal: '💻', music: '🎵',
            video: '🎬', refresh: '🔄', x: '❌', stop: '⏹️', check: '✅', search: '🔍',
            star: '⭐', heart: '❤️', arrowLeft: '⬅️', arrowRight: '➡️', copy: '📋',
            clipboard: '📋', scissors: '✂️', info: 'ℹ️', clock: '🕓', brush: '🎨',
            home: '🏠', palette: '🎨', wrench: '🛠️', bot: '🤖', puzzle: '🧩',
            zap: '⚡', globe: '🌐', box: '📦', rocket: '🚀', monitor: '🖥️',
            gamepad: '🎮', cloud: '🌊', mic: '🎤', key: '🔑', tv: '📺',
            store: '🛒', broom: '🧹', undo: '⏪', bell: '🔔', calendar: '📅',
            calculator: '🧮', table: '📊', device: '🔧'
        }
    }
};

Object.assign(IconPacks.lucide.icons, {
    alert:   '<path d="M12 3 2.5 20h19L12 3z"/><path d="M12 10v4"/><path d="M12 17h.01"/>',
    camera:  '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/>',
    save:    '<path d="M5 3h11l4 4v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M8 3v5h7V3"/><rect x="7" y="13" width="10" height="8"/>',
    link:    '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    message: '<path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5 4V6a1 1 0 0 1 1-1z"/>',
    pin:     '<path d="M9 4h6l-1 6 3 3H7l3-3-1-6z"/><path d="M12 13v8"/>',
    bulb:    '<path d="M9 18h6"/><path d="M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>'
});
Object.assign(IconPacks.tabler.icons, {
    alert:   '<path d="M12 3.5 2.8 19.7a1 1 0 0 0 .9 1.5h16.6a1 1 0 0 0 .9-1.5L12 3.5z"/><path d="M12 10v4.2"/><path d="M12 17.2h.01"/>',
    camera:  '<path d="M5 7.5h2.2l1.6-2.5h6.4l1.6 2.5H19A2 2 0 0 1 21 9.5v8.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9.5a2 2 0 0 1 2-2z"/><circle cx="12" cy="13.5" r="3.6"/>',
    save:    '<path d="M6.5 3.5h9.8L20.5 7.7V18.5a2 2 0 0 1-2 2h-12a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2z"/><circle cx="12" cy="14" r="2.8"/><path d="M7.5 3.5v4h6.5v-4"/>',
    link:    '<path d="M9.8 14.2a4.2 4.2 0 0 0 5.9 0l3-3a4.2 4.2 0 0 0-5.9-5.9l-1 1"/><path d="M14.2 9.8a4.2 4.2 0 0 0-5.9 0l-3 3a4.2 4.2 0 0 0 5.9 5.9l1-1"/>',
    message: '<path d="M4.5 5h15A1.5 1.5 0 0 1 21 6.5v9a1.5 1.5 0 0 1-1.5 1.5H10l-4.5 3.5V17h-1A1.5 1.5 0 0 1 3 15.5v-9A1.5 1.5 0 0 1 4.5 5z"/>',
    pin:     '<path d="M9.2 4.2h5.6l-.9 5.6 3.1 3.1H7l3.1-3.1-.9-5.6z"/><path d="M12 13v7.8"/>',
    bulb:    '<path d="M9 17.5h6"/><path d="M10 21h4"/><path d="M12 3.2a6.1 6.1 0 0 0-3.6 11c.6.5 1 1.1 1 1.8v.5h5.2v-.5c0-.7.4-1.3 1-1.8A6.1 6.1 0 0 0 12 3.2z"/>'
});
Object.assign(IconPacks.lucide.icons, {
    shield:  '<path d="M12 3 4.5 6v5.5c0 4.6 3.1 8.2 7.5 9.5 4.4-1.3 7.5-4.9 7.5-9.5V6L12 3z"/><path d="M9 12l2.2 2.2L15.5 10"/>',
    sun:     '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2"/><path d="M12 19.5v2"/><path d="M2.5 12h2"/><path d="M19.5 12h2"/><path d="M5.3 5.3l1.4 1.4"/><path d="M17.3 17.3l1.4 1.4"/><path d="M5.3 18.7l1.4-1.4"/><path d="M17.3 6.7l1.4-1.4"/>',
    hexagon: '<path d="M12 3 20 7.5v9L12 21 4 16.5v-9L12 3z"/>',
    layout:  '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 15h18"/><path d="M7 17.5h.01"/><path d="M11 17.5h6"/>'
});
Object.assign(IconPacks.tabler.icons, {
    shield:  '<path d="M12 3.2 4.5 6.2v5.4c0 4.7 3.2 8.3 7.5 9.6 4.3-1.3 7.5-4.9 7.5-9.6V6.2L12 3.2z"/><path d="M9 12l2.2 2.3L15.5 10"/>',
    sun:     '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.6v2"/><path d="M12 19.4v2"/><path d="M2.6 12h2"/><path d="M19.4 12h2"/><path d="M5.4 5.4l1.4 1.4"/><path d="M17.2 17.2l1.4 1.4"/><path d="M5.4 18.6l1.4-1.4"/><path d="M17.2 6.8l1.4-1.4"/>',
    hexagon: '<path d="M12 3.2 20 7.7v8.6L12 20.8 4 16.3V7.7L12 3.2z"/>',
    layout:  '<rect x="3" y="4.2" width="18" height="15.6" rx="2.3"/><path d="M3 15h18"/><path d="M7 17.5h.01"/><path d="M11 17.5h6"/>'
});
Object.assign(IconPacks.emoji.icons, { shield: '🛡️', sun: '☀️', hexagon: '⬢', layout: '📐' });
Object.assign(IconPacks.lucide.icons, { bellOff: '<path d="M8.7 3A6 6 0 0 1 18 8a21.3 21.3 0 0 0 .6 5"/><path d="M17 17H3s3-2 3-9a4.67 4.67 0 0 1 .3-1.7"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/><path d="m2 2 20 20"/>' });
Object.assign(IconPacks.tabler.icons, { bellOff: '<path d="M9.346 5.353A2 2 0 0 1 12 3.2a2 2 0 0 1 2 2 7 7 0 0 1 4 6.2v2.8"/><path d="M17.7 17.5H4c.5-.5 2-2 2-6a6.97 6.97 0 0 1 1.4-4.2"/><path d="M10 20.2a2 2 0 0 0 4 0"/><path d="M3 3.2l18 18"/>' });
Object.assign(IconPacks.emoji.icons, { bellOff: '🔕' });
Object.assign(IconPacks.emoji.icons, { alert: '⚠️', camera: '📷', save: '💾', link: '🔗', message: '💬', pin: '📌', bulb: '💡' });

Object.assign(IconPacks.lucide.icons, {
    wave:       '<path d="M2 8c2.5-3 4.5-3 7 0s4.5 3 7 0 4-3 6 0"/><path d="M2 15c2.5-3 4.5-3 7 0s4.5 3 7 0 4-3 6 0"/>',
    sparkles:   '<path d="M12 3l1.8 4.7 4.7 1.8-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
    snowflake:  '<path d="M12 2v20"/><path d="M4.9 7l14.2 10"/><path d="M19.1 7 4.9 17"/><path d="M9.5 3.5 12 6l2.5-2.5"/><path d="M9.5 20.5 12 18l2.5 2.5"/>',
    matrix:     '<path d="M5 4v5"/><path d="M5 13v2"/><path d="M12 4v2"/><path d="M12 10v10"/><path d="M19 4v10"/><path d="M19 18v2"/>',
    galaxy:     '<circle cx="12" cy="12" r="2"/><path d="M12 10c0-5 6-7 9-4"/><path d="M12 14c0 5-6 7-9 4"/><path d="M14 12c5 0 7 6 4 9"/><path d="M10 12c-5 0-7-6-4-9"/>',
    aurora:     '<path d="M3 20c3-8 5-12 9-16 0 6 3 8 9 16"/><path d="M8 20c1.5-4 3-6.5 4-8 .5 3 2 5 4 8"/>',
    stars:      '<path d="M20 14.5A8 8 0 1 1 9.5 4 6.5 6.5 0 0 0 20 14.5z"/><path d="M17 3v3"/><path d="M15.5 4.5h3"/>',
    rain:       '<path d="M7 15a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 18 7.5 3.8 3.8 0 0 1 17 15"/><path d="M8 18l-1 3"/><path d="M12 18l-1 3"/><path d="M16 18l-1 3"/>',
    coin:       '<circle cx="12" cy="12" r="9"/><path d="M9.5 7.5v9"/><path d="M9.5 7.5h3a2 2 0 0 1 0 4h-3"/><path d="M9.5 11.5h3.5a2.2 2.2 0 0 1 0 4.5H9.5"/>',
    firefly:    '<circle cx="12" cy="13" r="2.5"/><path d="M12 4v2"/><path d="M5.5 7l1.4 1.4"/><path d="M18.5 7l-1.4 1.4"/><path d="M3 13h2"/><path d="M19 13h2"/><path d="M7 19l1.5-1.5"/><path d="M17 19l-1.5-1.5"/>',
    bubbles:    '<circle cx="9" cy="14" r="5"/><circle cx="17" cy="7" r="3"/><path d="M7 12a2.5 2.5 0 0 1 2-1.5"/>',
    lava:       '<path d="M9 3h6l1 4-1 7H9L8 7z"/><path d="M7 21h10"/><path d="M9 14l-1 7"/><path d="M15 14l1 7"/>',
    synthwave:  '<circle cx="12" cy="9" r="4.5"/><path d="M2 14h20"/><path d="M5 21l3.5-7"/><path d="M12 21v-7"/><path d="M19 21l-3.5-7"/>',
    fireworks:  '<path d="M12 12V4"/><path d="M12 12 6.3 6.3"/><path d="M12 12l5.7-5.7"/><path d="M12 12H4"/><path d="M12 12h8"/><path d="M12 12l-4 8"/><path d="M12 12l4 8"/>',
    sakura:     '<circle cx="12" cy="12" r="2"/><path d="M12 10c-2-2-2-5 0-7 2 2 2 5 0 7z"/><path d="M14 12c2-2 5-2 7 0-2 2-5 2-7 0z"/><path d="M12 14c2 2 2 5 0 7-2-2-2-5 0-7z"/><path d="M10 12c-2 2-5 2-7 0 2-2 5-2 7 0z"/>',
    bat:        '<path d="M12 8c-1-2-3-3-6-3 1 2 1 3 0 5 1-.5 2-.3 3 .7 1-1 2-1 3 0 1-1 2-1 3 0 1-1 2-1.2 3-.7-1-2-1-3 0-5-3 0-5 1-6 3z"/>',
    ember:      '<path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-6 1-9z"/>',
    warp:       '<circle cx="12" cy="12" r="1.5"/><path d="M12 8V3"/><path d="M12 16v5"/><path d="M8 12H3"/><path d="M16 12h5"/><path d="M9.2 9.2 6 6"/><path d="M14.8 14.8 18 18"/><path d="M14.8 9.2 18 6"/><path d="M9.2 14.8 6 18"/>',
    network:    '<circle cx="5" cy="6" r="2"/><circle cx="19" cy="8" r="2"/><circle cx="12" cy="18" r="2"/><path d="M7 6.5l10 1"/><path d="M6 8l5 8.2"/><path d="M18 10l-5 6.5"/>',
    ripple:     '<circle cx="12" cy="12" r="2"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="10"/>',
    flow:       '<path d="M3 6c4-4 6 4 10 0s6 0 8-2"/><path d="M3 12c4-4 6 4 10 0s6 0 8-2"/><path d="M3 18c4-4 6 4 10 0s6 0 8-2"/>',
    plasma:     '<path d="M12 3c4 0 8 3 8 8 0 4.5-3.5 8-8 8-3 0-6-1-7-4-1.5-4 1-7 3-9 1-1 2.5-3 4-3z"/><circle cx="10" cy="11" r="1.2"/>',
    spiral:     '<path d="M12 12c0-1.5 2-1.5 2 0s-1 3-3 3-4-1.5-4-4 2-5 5-5 7 2.5 7 6-3 8-8 8"/>',
    pause:      '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>',
    play:       '<path d="M7 4.5v15l12-7.5z"/>',
    gauge:      '<path d="M3.5 17a9 9 0 1 1 17 0"/><path d="M12 17l4.5-5"/>',
    layers:     '<path d="M12 3 3 8l9 5 9-5z"/><path d="M3 13l9 5 9-5"/>',
    battery:    '<rect x="2.5" y="8" width="17" height="9" rx="2"/><path d="M22 11.5v2"/><path d="M6 12.5h6"/>',
    database:   '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    youtube:    '<rect x="2.5" y="5.5" width="19" height="13" rx="3.5"/><path d="M10 9.5v5l4.5-2.5z"/>'
});
Object.assign(IconPacks.tabler.icons, {
    wave:       '<path d="M3 8.5c2-2.5 4-2.5 6 0s4 2.5 6 0 4-2.5 6 0"/><path d="M3 15.5c2-2.5 4-2.5 6 0s4 2.5 6 0 4-2.5 6 0"/>',
    sparkles:   '<path d="M11 4l1.7 4.3L17 10l-4.3 1.7L11 16l-1.7-4.3L5 10l4.3-1.7z"/><path d="M18.5 14.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
    snowflake:  '<path d="M12 3v18"/><path d="M5.2 7.5l13.6 9"/><path d="M18.8 7.5l-13.6 9"/><path d="M9.5 4.5 12 7l2.5-2.5"/><path d="M9.5 19.5 12 17l2.5 2.5"/>',
    matrix:     '<path d="M5 4.5v4.5"/><path d="M5 13.5v2.5"/><path d="M12 4.5v2.5"/><path d="M12 10.5v9"/><path d="M19 4.5v9.5"/><path d="M19 17.5v2"/>',
    galaxy:     '<circle cx="12" cy="12" r="2.2"/><path d="M12 9.8c0-5 6-6.8 8.8-3.8"/><path d="M12 14.2c0 5-6 6.8-8.8 3.8"/><path d="M14.2 12c5 0 6.8 6 3.8 8.8"/><path d="M9.8 12c-5 0-6.8-6-3.8-8.8"/>',
    aurora:     '<path d="M3.5 20c2.8-7.5 5-11.5 8.5-15 0 5.5 3 7.5 8.5 15"/><path d="M8.5 20c1.3-3.5 2.8-6 3.8-7.5.4 2.8 1.8 4.8 3.7 7.5"/>',
    stars:      '<path d="M19.5 14.5A7.5 7.5 0 1 1 9.5 4.5a6 6 0 0 0 10 10z"/><path d="M17.5 3.5v2.5"/><path d="M16.2 4.7h2.6"/>',
    rain:       '<path d="M7.5 14.5a4.2 4.2 0 0 1-.4-8.4A5.7 5.7 0 0 1 17.8 7.3 3.6 3.6 0 0 1 17 14.5z"/><path d="M8.5 17.5l-.8 2.5"/><path d="M12.5 17.5l-.8 2.5"/><path d="M16.5 17.5l-.8 2.5"/>',
    coin:       '<circle cx="12" cy="12" r="8.5"/><path d="M10 8v8"/><path d="M10 8h2.6a2 2 0 0 1 0 4H10"/><path d="M10 12h3a2 2 0 0 1 0 4H10"/>',
    firefly:    '<circle cx="12" cy="13" r="2.8"/><path d="M12 3.5v2.2"/><path d="M5.8 6.8l1.5 1.5"/><path d="M18.2 6.8l-1.5 1.5"/><path d="M3 13h2.2"/><path d="M18.8 13H21"/><path d="M7 19.2l1.6-1.6"/><path d="M17 19.2l-1.6-1.6"/>',
    bubbles:    '<circle cx="9" cy="14.5" r="4.8"/><circle cx="17" cy="7.5" r="2.8"/><path d="M7.2 12.8a2.4 2.4 0 0 1 1.8-1.3"/>',
    lava:       '<path d="M9.2 3.5h5.6l1.2 3.8-1 7.2H9l-1-7.2z"/><path d="M6.5 20.5h11"/><path d="M9 14.5l-1 6"/><path d="M15 14.5l1 6"/>',
    synthwave:  '<circle cx="12" cy="9.2" r="4.2"/><path d="M2.5 14.5h19"/><path d="M5.5 20.5l3-6"/><path d="M12 20.5v-6"/><path d="M18.5 20.5l-3-6"/>',
    fireworks:  '<path d="M12 12V4.5"/><path d="M12 12 6.7 6.7"/><path d="M12 12l5.3-5.3"/><path d="M12 12H4.5"/><path d="M12 12h7.5"/><path d="M12 12l-3.8 7.5"/><path d="M12 12l3.8 7.5"/>',
    sakura:     '<circle cx="12" cy="12" r="1.8"/><path d="M12 10.2c-2-2-2.2-4.8 0-6.8 2.2 2 2 4.8 0 6.8z"/><path d="M13.8 12c2-2 4.8-2.2 6.8 0-2 2.2-4.8 2-6.8 0z"/><path d="M12 13.8c2 2 2.2 4.8 0 6.8-2.2-2-2-4.8 0-6.8z"/><path d="M10.2 12c-2 2-4.8 2.2-6.8 0 2-2.2 4.8-2 6.8 0z"/>',
    bat:        '<path d="M12 8c-1-2-3-3-6-3 1 2 1 3 0 5 1-.5 2-.3 3 .7 1-1 2-1 3 0 1-1 2-1 3 0 1-1 2-1.2 3-.7-1-2-1-3 0-5-3 0-5 1-6 3z"/>',
    ember:      '<path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-6 1-9z"/>',
    warp:       '<circle cx="12" cy="12" r="1.8"/><path d="M12 8.2V3.5"/><path d="M12 15.8v4.7"/><path d="M8.2 12H3.5"/><path d="M15.8 12h4.7"/><path d="M9.3 9.3 6.2 6.2"/><path d="M14.7 14.7l3.1 3.1"/><path d="M14.7 9.3l3.1-3.1"/><path d="M9.3 14.7l-3.1 3.1"/>',
    network:    '<circle cx="5.5" cy="6.5" r="2.2"/><circle cx="18.5" cy="8.5" r="2.2"/><circle cx="12" cy="18" r="2.2"/><path d="M7.7 6.8l8.6 1.4"/><path d="M6.6 8.6l4.3 7.3"/><path d="M17.6 10.6l-4.4 5.4"/>',
    ripple:     '<circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="9.2"/>',
    flow:       '<path d="M3 6.5c3.5-3.5 6 3.5 9.5 0s6 .5 8.5-1.5"/><path d="M3 12.5c3.5-3.5 6 3.5 9.5 0s6 .5 8.5-1.5"/><path d="M3 18.5c3.5-3.5 6 3.5 9.5 0s6 .5 8.5-1.5"/>',
    plasma:     '<path d="M12 3.5c3.8 0 7.5 2.8 7.5 7.5 0 4.3-3.3 7.5-7.5 7.5-2.8 0-5.6-.9-6.5-3.8-1.3-3.8.9-6.5 2.8-8.4.9-.9 2.3-2.8 3.7-2.8z"/><circle cx="10.2" cy="11" r="1.1"/>',
    spiral:     '<path d="M12 12.2c0-1.3 1.8-1.3 1.8 0s-1 2.7-2.8 2.7-3.7-1.4-3.7-3.7 1.9-4.6 4.7-4.6 6.5 2.3 6.5 5.6-2.8 7.4-7.5 7.4"/>',
    pause:      '<rect x="6.5" y="5" width="3.5" height="14" rx="1.2"/><rect x="14" y="5" width="3.5" height="14" rx="1.2"/>',
    play:       '<path d="M7.5 5v14l11-7z"/>',
    gauge:      '<path d="M4 17a8.2 8.2 0 1 1 16 0"/><path d="M12 17l4-4.5"/><path d="M12 6.5v1.5"/>',
    layers:     '<path d="M12 3.5 3.5 8 12 12.5 20.5 8z"/><path d="M3.5 12.5 12 17l8.5-4.5"/>',
    battery:    '<path d="M4.5 8h13a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2z"/><path d="M22 11v2"/><path d="M6 12h5"/>',
    database:   '<ellipse cx="12" cy="6" rx="7.5" ry="2.8"/><path d="M4.5 6v12c0 1.5 3.3 2.8 7.5 2.8s7.5-1.3 7.5-2.8V6"/><path d="M4.5 12c0 1.5 3.3 2.8 7.5 2.8s7.5-1.3 7.5-2.8"/>',
    youtube:    '<rect x="3" y="5.5" width="18" height="13" rx="3.2"/><path d="M10.2 9.5v5l4.2-2.5z"/>'
});
Object.assign(IconPacks.emoji.icons, {
    wave: '🌊', sparkles: '✨', snowflake: '❄️', matrix: '🟩', galaxy: '🌌', aurora: '🌈', stars: '🌙', rain: '🌧️',
    coin: '🪙', firefly: '🌟', bubbles: '🫧', lava: '🌋', synthwave: '🌆', fireworks: '🎆', sakura: '🌸', bat: '🦇', ember: '🔥', warp: '💫',
    network: '🕸️', ripple: '💧', flow: '🌬️', plasma: '🔮', spiral: '🌀', pause: '⏸️', play: '▶️', gauge: '⏱️',
    layers: '🧱', battery: '🔋', database: '🗄️', youtube: '📺'
});

Object.assign(IconPacks.lucide.icons, {
    mouse: '<rect x="6" y="3" width="12" height="18" rx="6"/><path d="M12 7v4"/>',
    eye:   '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'
});
Object.assign(IconPacks.tabler.icons, {
    mouse: '<rect x="6" y="3" width="12" height="18" rx="6"/><path d="M12 7v3"/>',
    eye:   '<circle cx="12" cy="12" r="2"/><path d="M22 12c-2.667 4.667-6 7-10 7s-7.333-2.333-10-7c2.667-4.667 6-7 10-7s7.333 2.333 10 7"/>'
});
Object.assign(IconPacks.emoji.icons, { mouse: '🖱️', eye: '👁️' });

const IconSettings = {
    KEY: 'berkeos_icon_settings',
    _defaults: { pack: 'lucide', color: '', strokeWidth: null },

    get() {
        try {
            return Object.assign({}, this._defaults, JSON.parse(localStorage.getItem(this.KEY) || '{}'));
        } catch (e) { return Object.assign({}, this._defaults); }
    },

    set(partial) {
        const next = Object.assign(this.get(), partial);
        localStorage.setItem(this.KEY, JSON.stringify(next));
        this._applyCssVars(next);
        this.applyAll();
        return next;
    },

    _applyCssVars(cfg) {
        const root = document.documentElement;
        root.style.setProperty('--app-icon-color', cfg.color || 'currentColor');
        const sw = cfg.strokeWidth || (IconPacks[cfg.pack] || IconPacks.lucide).strokeWidth;
        root.style.setProperty('--app-icon-stroke', sw);
    },

    render(name, opts = {}) {
        if (opts.photo && (name === 'folder' || name === 'folderOpen')) {
            const fs = opts.size || 16;
            return `<img src="assets/icons/folder.webp" alt="" draggable="false" style="width:${fs}px;height:${fs}px;object-fit:contain;vertical-align:middle;display:inline-block;">`;
        }
        const cfg = this.get();
        const packName = opts.pack || cfg.pack;
        const pack = IconPacks[packName] || IconPacks.lucide;
        const body = pack.icons[name] || IconPacks.lucide.icons[name];
        if (!body) return '';
        const size = opts.size || 16;

        if (packName === 'emoji') {
            return `<span style="font-size:${size}px;line-height:1;display:inline-block;">${body}</span>`;
        }

        const sw = opts.strokeWidth || cfg.strokeWidth || pack.strokeWidth;
        return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="var(--app-icon-color, currentColor)" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
    },

    EMOJI_MAP: {
        '🖱️':'mouse','🖱':'mouse','👁️':'eye','👁':'eye','➕':'plus',
        '☀️':'sun','☀':'sun','🎬':'video','⬢':'hexagon','📐':'layout','🔑':'key','🔐':'lock','🔒':'lock','🔓':'unlock','💾':'save',
        '🎤':'mic','🛡️':'shield','🛡':'shield','🌐':'globe','📁':'folder','📄':'file','🖼️':'image','🗑️':'trash','⚙️':'settings',
        '🎨':'palette','🔔':'bell','📅':'calendar','🔍':'search','⭐':'star','🏠':'home','🤖':'bot','🧩':'puzzle','⚡':'zap','🚀':'rocket',
        '🖥️':'monitor','💻':'terminal','☁️':'cloud','🧹':'broom','🔄':'refresh','🕓':'clock','📋':'clipboard','🎵':'music','🎮':'gamepad',
        '🌊':'wave','✨':'sparkles','❄️':'snowflake','🌌':'galaxy','🌧️':'rain','🪙':'coin','🔋':'battery','⏸️':'pause','▶️':'play','🗄️':'database','⏱️':'gauge','📦':'box','📥':'download','📤':'upload','✏️':'edit','🛠️':'wrench','🔧':'wrench','💬':'message','💡':'bulb','📌':'pin','🔗':'link','📷':'camera'
    },
    fromEmoji(text) {
        const m = /^\s*((?:\p{Extended_Pictographic}|⬢)\uFE0F?)/u.exec(String(text || ''));
        if (!m) return null;
        const name = this.EMOJI_MAP[m[1]] || this.EMOJI_MAP[m[1].replace(/\uFE0F/g, '')];
        return name ? { name, len: m[0].length } : null;
    },

    applyAll() {
        document.querySelectorAll('[data-icon]').forEach(el => {
            const name = el.getAttribute('data-icon');
            el.innerHTML = this.render(name);
        });
    },

    init() {
        this._applyCssVars(this.get());
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.applyAll());
        } else {
            this.applyAll();
        }
    }
};

IconSettings.init();

if (typeof window !== 'undefined') {
    window.IconPacks = IconPacks;
    window.IconSettings = IconSettings;
}

Object.assign(IconPacks.lucide.icons, {
    meteor:   '<path d="M20 3 8.5 14.5"/><circle cx="6.5" cy="17.5" r="3"/><path d="M14 4 5 13"/><path d="M20 10l-8 8"/>',
    city:     '<path d="M4 21V9l5-3v15"/><path d="M9 21V4l6 3v14"/><path d="M15 21V11l5 2.5V21"/><path d="M2 21h20"/><path d="M12 9.5h.01"/><path d="M12 13h.01"/><path d="M12 16.5h.01"/>',
    ocean:    '<path d="M2 8c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0"/><path d="M2 13c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0"/><path d="M2 18c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0"/>',
    bookmark: '<path d="M6.5 3.5h11a1 1 0 0 1 1 1V21l-6.5-4.2L5.5 21V4.5a1 1 0 0 1 1-1z"/>'
});
Object.assign(IconPacks.tabler.icons, {
    meteor:   '<path d="M20.2 3.2 8.7 14.7"/><circle cx="6.6" cy="17.4" r="3.1"/><path d="M14.3 4.2 5.3 13.2"/><path d="M19.8 10.2l-7.6 7.6"/>',
    city:     '<path d="M4 21V9.2l5-3V21"/><path d="M9 21V4.2l6 3V21"/><path d="M15 21V11.2l5 2.6V21"/><path d="M2.5 21h19"/><path d="M12 9.5h.01"/><path d="M12 13h.01"/><path d="M12 16.5h.01"/>',
    ocean:    '<path d="M2.5 8.2c2.3-1.9 4.3-1.9 6.5 0s4.4 1.9 6.7 0 4.2-1.8 5.8 0"/><path d="M2.5 13.2c2.3-1.9 4.3-1.9 6.5 0s4.4 1.9 6.7 0 4.2-1.8 5.8 0"/><path d="M2.5 18.2c2.3-1.9 4.3-1.9 6.5 0s4.4 1.9 6.7 0 4.2-1.8 5.8 0"/>',
    bookmark: '<path d="M7 3.8h10a1 1 0 0 1 1 1V20.6l-6-3.9-6 3.9V4.8a1 1 0 0 1 1-1z"/>'
});
Object.assign(IconPacks.emoji.icons, { meteor: '☄️', city: '🌃', ocean: '🌊', bookmark: '🔖' });
