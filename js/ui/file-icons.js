(function () {
    'use strict';

    const PAGE = 'M6 2h8l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z';
    const FOLD = '<path d="M14 2v5h5z" fill="#fff" opacity=".4"/>';
    const wrap = (inner) => '<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" focusable="false" style="display:block">' + inner + '</svg>';

    function page(color, label, glyph) {
        const lb = label ? '<text x="11.5" y="19" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif" font-weight="700" font-size="' + (label.length > 3 ? 4.6 : 5.6) + '" fill="#fff">' + label + '</text>' : '';
        return wrap('<path d="' + PAGE + '" fill="' + color + '"/>' + FOLD + (glyph || '') + lb);
    }
    const lines = '<path d="M8 10.5h8M8 13h8M8 15.5h5" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity=".92"/>';

    function audio(c1, c2, label) {
        return wrap('<rect x="3" y="3" width="18" height="18" rx="5" fill="' + c1 + '"/><circle cx="12" cy="12" r="6.6" fill="' + c2 + '" opacity=".35"/>' +
            '<path d="M10.6 15.6V8.6l5-1.2v6.6" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>' +
            '<circle cx="9.2" cy="15.8" r="1.7" fill="#fff"/><circle cx="14.2" cy="14.2" r="1.7" fill="#fff"/>' +
            (label ? '<text x="12" y="20.2" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif" font-weight="700" font-size="3.4" fill="#fff" opacity=".9">' + label + '</text>' : ''));
    }
    const image = () => wrap('<rect x="3" y="4" width="18" height="16" rx="3" fill="#14b8a6"/><rect x="3" y="4" width="18" height="16" rx="3" fill="#38bdf8" opacity=".55"/><circle cx="16.5" cy="9" r="2" fill="#fde047"/><path d="M3 17l5-5.5 4 4 3-3 6 5.5v1a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z" fill="#0f766e"/>');
    const video = () => wrap('<rect x="3" y="4" width="18" height="16" rx="3.5" fill="#7c3aed"/><path d="M10 8.7v6.6l5.6-3.3z" fill="#fff"/>');
    const archive = () => wrap('<path d="' + PAGE + '" fill="#d99a2b"/>' + FOLD + '<path d="M11 2.5v1.5h1.6V5.5H11V7h1.6v1.5H11V10h1.6v1.5H11" stroke="#fff" stroke-width="1.1" fill="none" opacity=".9"/><rect x="9.2" y="13" width="4.6" height="5.4" rx="1.2" fill="#fff"/><rect x="10.7" y="14.4" width="1.6" height="1.8" rx=".6" fill="#d99a2b"/>');
    const sheet = (color, label) => page(color, label, '<path d="M7.5 9.5h9v6h-9zM7.5 12.5h9M11 9.5v6" stroke="#fff" stroke-width="1" fill="none" opacity=".9"/>').replace(/<text.*<\/text>/, '');
    const gear = (color, label) => page(color, label, '<circle cx="11.5" cy="12" r="2.6" fill="none" stroke="#fff" stroke-width="1.5"/>').replace(/<text.*<\/text>/, '');

    const MAP = {
        txt: () => page('#64748b', '', lines),
        log: () => page('#78716c', '', lines),
        rtf: () => page('#64748b', 'RTF'),
        md: () => page('#8b5cf6', 'MD', '<path d="M7 9.5v4M7 9.5l1.5 2 1.5-2v4M14.5 9.5v3M12.8 11.8l1.7 1.7 1.7-1.7" stroke="#fff" stroke-width="1.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
        doc: () => page('#2563eb', 'DOC'), docx: () => page('#2563eb', 'DOCX'), bdoc: () => page('#2563eb', 'BDOC'),
        odt: () => page('#2563eb', 'ODT'),
        pdf: () => page('#e5484d', 'PDF'),
        ppt: () => page('#ea580c', 'PPT'), pptx: () => page('#ea580c', 'PPTX'), bslide: () => page('#ea580c', 'SLD'),
        xls: () => sheet('#16a34a'), xlsx: () => sheet('#16a34a'), ods: () => sheet('#16a34a'),
        csv: () => sheet('#22c55e'), tsv: () => sheet('#22c55e'),
        js: () => page('#eab308', 'JS'), mjs: () => page('#eab308', 'JS'),
        ts: () => page('#3178c6', 'TS'), tsx: () => page('#3178c6', 'TSX'), jsx: () => page('#06b6d4', 'JSX'),
        py: () => page('#3b82f6', 'PY'),
        html: () => page('#f97316', 'HTML'), htm: () => page('#f97316', 'HTML'),
        css: () => page('#0ea5e9', 'CSS'), scss: () => page('#db2777', 'SCSS'),
        json: () => page('#f59e0b', '{ }'),
        xml: () => page('#0d9488', 'XML'), yml: () => page('#64748b', 'YML'), yaml: () => page('#64748b', 'YML'),
        c: () => page('#475569', 'C'), h: () => page('#475569', 'H'), cpp: () => page('#2563eb', 'C++'),
        java: () => page('#dc2626', 'JAVA'), cs: () => page('#7c3aed', 'C#'), go: () => page('#06b6d4', 'GO'),
        rs: () => page('#b45309', 'RS'), php: () => page('#6366f1', 'PHP'), rb: () => page('#e11d48', 'RB'),
        sql: () => page('#0891b2', 'SQL'), lua: () => page('#1d4ed8', 'LUA'), kt: () => page('#a855f7', 'KT'),
        sh: () => page('#1f2937', '', '<path d="M7.5 9.5l3 2.5-3 2.5M12 15h4.5" stroke="#4ade80" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
        bat: () => page('#1f2937', 'BAT'), ps1: () => page('#1e40af', 'PS1'),
        png: image, jpg: image, jpeg: image, gif: image, webp: image, bmp: image, svg: image, ico: image, avif: image,
        mp4: video, webm: video, mov: video, mkv: video, avi: video,
        mp3: () => audio('#ec4899', '#f472b6', 'MP3'),
        ogg: () => audio('#f97316', '#fb923c', 'OGG'),
        wav: () => audio('#0ea5e9', '#38bdf8', 'WAV'),
        flac: () => audio('#eab308', '#fde047', 'FLAC'),
        m4a: () => audio('#8b5cf6', '#a78bfa', 'M4A'),
        aac: () => audio('#8b5cf6', '#a78bfa', 'AAC'),
        opus: () => audio('#14b8a6', '#2dd4bf', 'OPUS'),
        zip: archive, rar: archive, '7z': archive, tar: archive, gz: archive, tgz: archive,
        exe: () => gear('#2563eb'), msi: () => gear('#2563eb'), app: () => gear('#2563eb'),
        iso: () => page('#64748b', 'ISO'), db: () => page('#0891b2', 'DB'), sqlite: () => page('#0891b2', 'DB'),
        ttf: () => page('#be185d', 'TTF'), otf: () => page('#be185d', 'OTF'), woff: () => page('#be185d', 'WOFF'), woff2: () => page('#be185d', 'WOFF'),
        ini: () => gear('#64748b'), cfg: () => gear('#64748b'), conf: () => gear('#64748b')
    };

    function extOf(name) {
        const s = String(name == null ? '' : name);
        return s.indexOf('.') > 0 ? s.split('.').pop().toLowerCase() : '';
    }

    const BerkeFileIcons = {
        ext: extOf,
        svg(name, isFolder) {
            if (isFolder) return null;
            const e = extOf(name);
            const f = MAP[e];
            if (f) return f();
            return page('#7b8aa0', e ? e.slice(0, 4).toUpperCase() : '');
        }
    };
    window.BerkeFileIcons = BerkeFileIcons;
})();
