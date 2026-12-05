(function () {
    'use strict';
    if (typeof window === 'undefined' || window.ShareDesktop) return;

    const PREFIX = '#bdesk=';
    const MAX_LINK = 60000;
    const T = (typeof window !== 'undefined' && window.WowT) || ((tr, en) => tr);
    const notify = (msg, icon) => { if (typeof showNotification === 'function') showNotification('🔗 ' + T('Masaüstü Paylaşımı', 'Desktop Share'), msg, icon || '🔗', true); };

    const b64u = bytes => { let s = ''; bytes.forEach(b => s += String.fromCharCode(b)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
    const unb64u = str => { str = str.replace(/-/g, '+').replace(/_/g, '/'); while (str.length % 4) str += '='; const s = atob(str), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; };

    async function pipe(bytes, stream) {
        const w = stream.writable.getWriter(); w.write(bytes); w.close();
        return new Uint8Array(await new Response(stream.readable).arrayBuffer());
    }
    async function pack(text) {
        const raw = new TextEncoder().encode(text);
        if (typeof CompressionStream === 'function') return 'z' + b64u(await pipe(raw, new CompressionStream('gzip')));
        return 'r' + b64u(raw);
    }
    async function unpack(s) {
        const mode = s[0], bytes = unb64u(s.slice(1));
        if (mode === 'z') { if (typeof DecompressionStream !== 'function') throw new Error('gzip yok'); return new TextDecoder().decode(await pipe(bytes, new DecompressionStream('gzip'))); }
        if (mode === 'r') return new TextDecoder().decode(bytes);
        throw new Error('bad format');
    }

    async function makeLink() {
        if (typeof SettingsBackup === 'undefined') throw new Error('SettingsBackup yok');
        const b = SettingsBackup.build();
        const link = location.origin + location.pathname + PREFIX + await pack(JSON.stringify(b.data));
        return { link, count: b.count, big: link.length > MAX_LINK };
    }

    async function share() {
        try {
            const r = await makeLink();
            if (r.big) { notify(T('Ayarların bağlantıya sığmayacak kadar büyük; "Tüm ayarları dışa aktar" ile dosya paylaş.', 'Settings too large for a link; use file export instead.'), '⚠️'); return; }
            let copied = false; try { await navigator.clipboard.writeText(r.link); copied = true; } catch (e) { }
            if (typeof osDialog === 'function') {
                await osDialog({ icon: '🔗', title: T('Masaüstü bağlantısı hazır', 'Desktop link ready'),
                    message: (copied ? T('Panoya kopyalandı. ', 'Copied to clipboard. ') : '') + r.count + T(' ayar içerir. Şifre/API anahtarı/not/pano dahil değildir.\n\n', ' settings. Passwords, API keys, notes and clipboard are NOT included.\n\n') + r.link.slice(0, 140) + '…',
                    buttons: [{ label: 'OK', value: true, variant: 'primary' }], cancelValue: true });
            } else notify(copied ? T('Bağlantı panoya kopyalandı', 'Link copied') : r.link, '🔗');
        } catch (e) { notify(String(e.message || e), '⚠️'); }
    }

    async function importFromHash() {
        const h = location.hash; if (!h.startsWith(PREFIX)) return;
        const payload = h.slice(PREFIX.length);
        try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { }
        try {
            if (typeof SettingsBackup === 'undefined') throw new Error('SettingsBackup yok');
            const text = await unpack(payload);
            const v = SettingsBackup.validate(text);
            if (!v.ok) { notify(T('Geçersiz paylaşım bağlantısı', 'Invalid share link'), '⚠️'); return; }
            let go = true;
            if (typeof osDialog === 'function') {
                go = await osDialog({ icon: '🔗', title: T('Paylaşılan masaüstü uygulansın mı?', 'Apply shared desktop?'),
                    message: v.count + T(' ayar (tema, duvar kâğıdı, düzen…) uygulanacak. Mevcut ayarların geri alma kopyası saklanır. Yalnızca güvendiğin kişilerin bağlantılarını uygula.', ' settings will be applied. A rollback copy is kept. Only apply links from people you trust.'),
                    buttons: [{ label: T('İptal', 'Cancel'), value: false }, { label: T('Uygula', 'Apply'), value: true, variant: 'primary' }], cancelValue: false });
            }
            if (!go) return;
            const undo = SettingsBackup.apply(v);
            notify(T('Uygulandı, yenileniyor…', 'Applied, reloading…') + (undo ? '' : ' ' + T('(geri alma kopyası saklanamadı)', '(no rollback copy)')), '✅');
            setTimeout(() => { try { location.reload(); } catch (e) { } }, 1300);
        } catch (e) { notify(T('Bağlantı okunamadı: ', 'Could not read link: ') + (e.message || e), '⚠️'); }
    }

    window.ShareDesktop = { makeLink, share, importFromHash, _pack: pack, _unpack: unpack };

    if (location.hash.startsWith(PREFIX)) {
        const wait = (n) => { if (typeof SettingsBackup !== 'undefined' && typeof osDialog === 'function') setTimeout(importFromHash, 2500); else if (n < 40) setTimeout(() => wait(n + 1), 500); };
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => wait(0)); else wait(0);
    }

    let pt = 0;
    (function hook() {
        if (typeof CommandPalette === 'undefined') { if (pt++ < 40) setTimeout(hook, 500); return; }
        if (CommandPalette._sd) return; CommandPalette._sd = true;
        const oc = CommandPalette.commands.bind(CommandPalette);
        CommandPalette.commands = function () {
            const c = oc();
            c.push({ id: 'cmd:sharedesktop', group: 'commands', icon: '🔗', title: T('Masaüstümü linkle paylaş', 'Share my desktop as a link'), keys: 'paylaş share link bağlantı masaüstü tema ayar qr desktop', run: () => share(), sub: T('Tema + düzen tek bağlantıda', 'Theme + layout in one link') });
            return c;
        };
    })();
})();
