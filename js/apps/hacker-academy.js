(function () {
    'use strict';
    if (typeof window === 'undefined' || window.HackerAcademy) return;

    const KEY = 'berkeos_hacker_progress';
    const T = (typeof window !== 'undefined' && window.WowT) || ((tr, en) => tr);
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const b64 = s => btoa(s);
    const rot13 = s => s.replace(/[a-z]/gi, c => String.fromCharCode((c <= 'Z' ? 90 : 122) >= (c = c.charCodeAt(0) + 13) ? c : c - 26));

    const MISSIONS = [
        { title: T('İlk Adım', 'First Steps'), brief: T('Ana dizindeki dosyaları listele ve okuma dosyasını oku. Bayrak "BERKE{...}" biçimindedir.', 'List the files in the home directory and read the readme. Flags look like "BERKE{...}".'), flag: 'BERKE{ilk_adim_tamam}', hint: T('ls, sonra cat readme.txt', 'ls, then cat readme.txt'), start: '10.0.0.2',
          net: { '10.0.0.2': { name: 'workstation', ports: [22], fs: { '/home/user/readme.txt': 'Welcome, rookie.\nFirst flag: BERKE{ilk_adim_tamam}\n', '/home/user/todo.txt': 'milk, bread, save the world' } } } },
        { title: T('Gizli Dosya', 'Hidden File'), brief: T('Bazı dosyalar noktayla başlar ve normal listede görünmez. Gizli dosyayı bul.', 'Some files start with a dot and are hidden from the normal listing. Find the hidden file.'), flag: 'BERKE{noktalar_gizler}', hint: 'ls -a', start: '10.0.0.2',
          net: { '10.0.0.2': { name: 'workstation', ports: [22], fs: { '/home/user/notes.txt': 'Nothing here.', '/home/user/.hidden': 'Found it! BERKE{noktalar_gizler}' } } } },
        { title: T('Kodlanmış Mesaj', 'Encoded Message'), brief: T('Dosyadaki metin Base64 ile kodlanmış. Çöz ve bayrağı al.', 'The text in the file is Base64-encoded. Decode it and get the flag.'), flag: 'BERKE{base64_cozuldu}', hint: 'base64 -d message.b64', start: '10.0.0.2',
          net: { '10.0.0.2': { name: 'workstation', ports: [22], fs: { '/home/user/message.b64': b64('Flag: BERKE{base64_cozuldu}') } } } },
        { title: T('Log Avı', 'Log Hunt'), brief: T('Sistem günlüğü binlerce satır. Yalnızca "FLAG" içeren satır işine yarar.', 'The system log has thousands of lines. Only the line containing "FLAG" matters.'), flag: 'BERKE{grep_efendisi}', hint: T('grep FLAG /var/log/sys.log','grep FLAG /var/log/sys.log'), start: '10.0.0.2',
          net: { '10.0.0.2': { name: 'workstation', ports: [22], fs: { '/var/log/sys.log': Array.from({ length: 60 }, (_, i) => `[${String(i).padStart(2, '0')}:00] service ${i % 7} running normally`).concat(['[ALERT] FLAG=BERKE{grep_efendisi}']).concat(Array.from({ length: 20 }, (_, i) => `[23:${String(i).padStart(2, '0')}] connection closed`)).join('\n') } } } },
        { title: T('Sezar\'ın İzi', 'Caesar\'s Trail'), brief: T('Not ROT13 ile şifrelenmiş. rot13 komutu çözer.', 'The note is ROT13-encrypted. The rot13 command decodes it.'), flag: 'BERKE{sezar_yenildi}', hint: 'rot13 secret.txt', start: '10.0.0.2',
          net: { '10.0.0.2': { name: 'workstation', ports: [22], fs: { '/home/user/secret.txt': rot13('Answer: BERKE{sezar_yenildi}') } } } },
        { title: T('Ağda Gezinti', 'Network Walk'), brief: T('Çalışma istasyonunda sunucunun adresi ve parolası ipucu olarak bırakılmış. Ağı tara, sunucuya bağlan, bayrağı oradan al.', 'A hint with the server name and password was left on the workstation. Scan the network, connect to the server and take the flag from there.'), flag: 'BERKE{agdaki_hayalet}', hint: 'nmap 10.0.0.0/24 → ssh admin@<ip> → cat /root/flag.txt', start: '10.0.0.2',
          net: { '10.0.0.2': { name: 'workstation', ports: [22], fs: { '/home/user/mynote.txt': 'Backup server: archive (port 22 open)\nadmin password: kedi123', } },
                 '10.0.0.7': { name: 'arsiv', ports: [22, 80], user: 'admin', pass: 'kedi123', fs: { '/root/flag.txt': 'BERKE{agdaki_hayalet}' } },
                 '10.0.0.9': { name: 'yazici', ports: [9100], user: 'lp', pass: 'x', fs: { '/etc/info': 'Printer. Nothing interesting.' } } } }
    ];

    function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
    function save(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { } }

    function norm(path, cwd) {
        const parts = (path.startsWith('/') ? path : cwd + '/' + path).split('/'), out = [];
        parts.forEach(p => { if (!p || p === '.') return; if (p === '..') out.pop(); else out.push(p); });
        return '/' + out.join('/');
    }
    function lsDir(fs, dir, all) {
        const pre = dir === '/' ? '/' : dir + '/', seen = new Set();
        Object.keys(fs).forEach(p => { if (p.startsWith(pre)) { const n = p.slice(pre.length).split('/')[0]; if (n && (all || !n.startsWith('.'))) seen.add(p.slice(pre.length).includes('/') ? n + '/' : n); } });
        return [...seen].sort();
    }
    const isDir = (fs, p) => p === '/' || Object.keys(fs).some(k => k.startsWith(p + '/'));

    function newSession(mi) {
        const m = MISSIONS[mi], home = m.net[m.start];
        return { mi, host: m.start, cwd: Object.keys(home.fs)[0].replace(/\/[^/]*$/, ''), stack: [] };
    }

    function execute(S, line) {
        const m = MISSIONS[S.mi], host = m.net[S.host], fs = host.fs;
        const a = line.trim().split(/\s+/), c = a[0];
        const R = o => ({ out: o });
        if (!c) return R('');
        switch (c) {
            case 'help': return R('help missions mission <n> brief hint ls [-a] cd pwd cat grep head base64 -d rot13 nmap ssh <user>@<ip> exit whoami submit <bayrak> clear');
            case 'clear': return { out: '', clear: true };
            case 'whoami': return R(host.user || 'user');
            case 'pwd': return R(S.cwd);
            case 'brief': return R(m.brief);
            case 'hint': return R('💡 ' + m.hint);
            case 'ls': { const all = a.includes('-a'), p = a.find((x, i) => i > 0 && !x.startsWith('-')); const d = p ? norm(p, S.cwd) : S.cwd; if (fs[d] != null) return R(p); if (!isDir(fs, d)) return R('ls: ' + (p || d) + ': No such file or directory'); return R(lsDir(fs, d, all).join('  ') || '(empty)'); }
            case 'cd': { const d = norm(a[1] || '/', S.cwd); if (!isDir(fs, d)) return R('cd: ' + a[1] + ': Not a directory'); S.cwd = d; return R(''); }
            case 'cat': case 'head': { if (!a[1]) return R(c + ': file name required'); const p = norm(a[1], S.cwd); if (fs[p] == null) return R(c + ': ' + a[1] + ': No such file'); return R(c === 'head' ? fs[p].split('\n').slice(0, 10).join('\n') : fs[p]); }
            case 'grep': { if (a.length < 3) return R('usage: grep <desen> <dosya>'); const p = norm(a[2], S.cwd); if (fs[p] == null) return R('grep: ' + a[2] + ': No such file'); const q = a[1].toLowerCase(); return R(fs[p].split('\n').filter(l => l.toLowerCase().includes(q)).join('\n') || '(no match)'); }
            case 'base64': { if (a[1] !== '-d' || !a[2]) return R('usage: base64 -d <dosya>'); const p = norm(a[2], S.cwd); if (fs[p] == null) return R('No such file'); try { return R(atob(fs[p].trim())); } catch (e) { return R('base64: invalid input'); } }
            case 'rot13': { if (!a[1]) return R('usage: rot13 <dosya>'); const p = norm(a[1], S.cwd); if (fs[p] == null) return R('No such file'); return R(rot13(fs[p])); }
            case 'nmap': {
                const t = a[1]; if (!t) return R('usage: nmap <ip|10.0.0.0/24>');
                const ips = Object.keys(m.net); if (t.endsWith('/24')) return R('Scan results:\n' + ips.map(ip => `${ip}  ${m.net[ip].name}  open ports: ${m.net[ip].ports.join(',')}`).join('\n'));
                return m.net[t] ? R(`${t}  ${m.net[t].name}  open ports: ${m.net[t].ports.join(',')}`) : R('Host unreachable');
            }
            case 'ssh': {
                const mm = /^(\w+)@([\d.]+)$/.exec(a[1] || ''); if (!mm) return R('usage: ssh user@ip');
                const tgt = m.net[mm[2]]; if (!tgt || !tgt.ports.includes(22)) return R('connection refused');
                if (mm[1] !== tgt.user) return R('Permission denied (user)');
                return { out: '', needPass: { ip: mm[2], pass: tgt.pass } };
            }
            case 'exit': { if (S.stack.length) { const p = S.stack.pop(); S.host = p.host; S.cwd = p.cwd; return R('connection closed → ' + S.host); } return R('already on the local machine'); }
            case 'submit': { if (a[1] === m.flag) return { out: '✅ ' + T('DOĞRU! Görev tamamlandı.', 'CORRECT! Mission complete.'), solved: true }; return R('❌ ' + T('Yanlış bayrak.', 'Wrong flag.')); }
            case 'missions': return R(MISSIONS.map((x, i) => (load()[i] ? '✔ ' : '○ ') + (i + 1) + '. ' + x.title).join('\n'));
            default: return R(c + ': command not found (help)');
        }
    }

    function connect(S, ip) { const t = MISSIONS[S.mi].net[ip]; S.stack.push({ host: S.host, cwd: S.cwd }); S.host = ip; S.cwd = Object.keys(t.fs)[0].replace(/\/[^/]*$/, ''); }

    if (typeof module !== 'undefined' && module.exports) { module.exports = { MISSIONS, newSession, execute, connect, rot13, norm }; }
    if (typeof document === 'undefined') return;

    function render(body) {
        let prog = load(), S = newSession(Math.max(0, MISSIONS.findIndex((_, i) => !prog[i])) || 0), pendingPass = null, hist = [], hi = 0;
        body.innerHTML = `<style>
.ha{display:flex;flex-direction:column;height:100%;background:#05080a;color:#7dff9b;font:13px/1.55 ui-monospace,Consolas,monospace}
.ha-top{padding:8px 12px;background:#0b1114;border-bottom:1px solid #123;color:#9fe;display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.ha-top b{color:#fff}.ha-top button{background:#10241a;color:#7dff9b;border:1px solid #1d5;border-radius:6px;padding:2px 9px;cursor:pointer;font:inherit}
.ha-out{flex:1;overflow:auto;padding:10px 12px;white-space:pre-wrap;word-break:break-word}
.ha-out .u{color:#fff}.ha-out .e{color:#ff8a8a}.ha-out .ok{color:#ffe66d}
.ha-in{display:flex;gap:8px;padding:8px 12px;border-top:1px solid #123;background:#0b1114}.ha-in span{color:#7dff9b;white-space:nowrap}
.ha-in input{flex:1;background:transparent;border:0;outline:0;color:#fff;font:inherit}
</style><div class="ha"><div class="ha-top"><span>🕶️ ${esc(T('Hacker Akademisi', 'Hacker Academy'))} — <b id="ha-t"></b></span><span id="ha-p"></span><span style="opacity:.6">${esc(T('(hayali ağ — gerçek hiçbir şeye dokunmaz)', '(fictional network — touches nothing real)'))}</span></div>
<div class="ha-out" id="ha-o"></div><div class="ha-in"><span id="ha-ps"></span><input id="ha-i" autocomplete="off" spellcheck="false"></div></div>`;
        const o = body.querySelector('#ha-o'), inp = body.querySelector('#ha-i'), ps = body.querySelector('#ha-ps');
        const print = (t, cls) => { if (t === '' && cls !== 'u') return; const d = document.createElement('div'); if (cls) d.className = cls; d.textContent = t; o.appendChild(d); o.scrollTop = o.scrollHeight; };
        const status = () => {
            body.querySelector('#ha-t').textContent = (S.mi + 1) + '. ' + MISSIONS[S.mi].title;
            body.querySelector('#ha-p').textContent = '✔ ' + Object.keys(prog).length + '/' + MISSIONS.length;
            ps.textContent = (MISSIONS[S.mi].net[S.host].user || 'user') + '@' + MISSIONS[S.mi].net[S.host].name + ':' + S.cwd + '$';
        };
        const startMission = i => { S = newSession(i); pendingPass = null; print('— ' + T('Görev ', 'Mission ') + (i + 1) + ': ' + MISSIONS[i].title + ' —', 'ok'); print(MISSIONS[i].brief); status(); };
        print(T('Hoş geldin. "help" yaz. Görevi bitirince: submit BERKE{...}', 'Welcome. Type "help". When done: submit BERKE{...}'), 'ok'); startMission(S.mi);
        inp.addEventListener('keydown', e => {
            if (e.key === 'ArrowUp') { if (hi > 0) inp.value = hist[--hi] || ''; e.preventDefault(); return; }
            if (e.key === 'ArrowDown') { inp.value = hist[++hi] || ''; return; }
            if (e.key !== 'Enter') return;
            const line = inp.value; inp.value = '';
            if (pendingPass) { const pp = pendingPass; pendingPass = null; ps.style.opacity = 1; if (line === pp.pass) { connect(S, pp.ip); print(T('Bağlandı: ', 'Connected: ') + pp.ip, 'ok'); } else print('Permission denied (parola)', 'e'); status(); return; }
            print(ps.textContent + ' ' + line, 'u'); if (line.trim()) { hist.push(line); hi = hist.length; }
            const mm = /^mission\s+(\d+)$/.exec(line.trim());
            if (mm) { const n = +mm[1] - 1; if (MISSIONS[n]) startMission(n); else print(T('Böyle görev yok', 'No such mission'), 'e'); return; }
            const r = execute(S, line);
            if (r.clear) o.innerHTML = '';
            if (r.out) print(r.out, /^(❌|.*: (command|No such|Not a|file name))/.test(r.out) ? 'e' : '');
            if (r.needPass) { pendingPass = r.needPass; print('password:'); ps.textContent = 'password:'; return; }
            if (r.solved) { prog[S.mi] = 1; save(prog); const nx = MISSIONS.findIndex((_, i) => !prog[i]); if (nx >= 0) { print(T('Sıradaki görev için: mission ', 'Next: mission ') + (nx + 1), 'ok'); } else print('🏆 ' + T('Tüm görevler bitti! Gerçek bir hacker oldun (sahte ağda).', 'All missions complete!'), 'ok'); }
            status();
        });
        body.addEventListener('mousedown', () => setTimeout(() => inp.focus(), 0)); inp.focus();
    }

    window.HackerAcademy = { render, MISSIONS };

    let tries = 0;
    (function reg() {
        if (typeof BerkeDW === 'undefined' || typeof LiteApps === 'undefined') { if (tries++ < 60) setTimeout(reg, 400); return; }
        if (BerkeDW.apps.some(a => a.id === 'hackeracademy')) return;
        BerkeDW.apps.push({ id: 'hackeracademy', name: T('Hacker Akademisi', 'Hacker Academy'), icon: '🕶️', category: 'Eğitim', installed: true });
        LiteApps.register('hackeracademy', { setup: (win, body) => render(body), teardown: () => { } });
    })();
    let pt = 0;
    (function hook() {
        if (typeof CommandPalette === 'undefined') { if (pt++ < 40) setTimeout(hook, 500); return; }
        if (CommandPalette._ha) return; CommandPalette._ha = true;
        const oc = CommandPalette.commands.bind(CommandPalette);
        CommandPalette.commands = function () { const c = oc(); c.push({ id: 'cmd:hackeracademy', group: 'commands', icon: '🕶️', title: T('Hacker Akademisi', 'Hacker Academy'), keys: 'hacker akademi ctf terminal görev bayrak pentest eğitim', run: () => openApp('hackeracademy'), sub: T('Sahte ağda terminal görevleri', 'Terminal missions on a fake network') }); return c; };
    })();
})();
