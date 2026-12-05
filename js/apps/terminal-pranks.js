const JokePranks = (function () {
    'use strict';

    const L = (tr, en, de, fr) => ({ tr, en, de, fr });
    const lang = () => { try { return (typeof getCurrentLang === 'function' && getCurrentLang()) || 'tr'; } catch (e) { return 'tr'; } };
    const pick = (o) => o[lang()] || o.en || o.tr;

    let active = null;

    function layer(css) {
        const d = document.createElement('div');
        d.className = 'joke-prank-layer';
        d.style.cssText = 'position:fixed;inset:0;z-index:2147483000;' + css;
        document.body.appendChild(d);
        return d;
    }

    const PRANKS = {
        flip: {
            label: tl('l.terminal_pranks.upside_down'),
            ms: 6000,
            run() {
                const el = document.documentElement;
                const prev = { t: el.style.transform, tr: el.style.transition, o: el.style.transformOrigin };
                el.style.transition = 'transform 0.8s ease';
                el.style.transformOrigin = '50% 50%';
                el.style.transform = 'rotate(180deg)';
                return () => { el.style.transform = prev.t; el.style.transformOrigin = prev.o; setTimeout(() => { el.style.transition = prev.tr; }, 900); };
            }
        },
        mirror: {
            label: tl('l.terminal_pranks.mirror'),
            ms: 6000,
            run() {
                const el = document.documentElement;
                const prev = { t: el.style.transform, tr: el.style.transition };
                el.style.transition = 'transform 0.6s ease';
                el.style.transform = 'scaleX(-1)';
                return () => { el.style.transform = prev.t; setTimeout(() => { el.style.transition = prev.tr; }, 700); };
            }
        },
        shake: {
            label: tl('l.terminal_pranks.earthquake'),
            ms: 5000,
            run() {
                const st = document.createElement('style');
                st.textContent = '@keyframes jokeShake{0%,100%{transform:translate(0,0) rotate(0)}20%{transform:translate(-7px,4px) rotate(-.6deg)}40%{transform:translate(6px,-5px) rotate(.5deg)}60%{transform:translate(-5px,-4px) rotate(-.4deg)}80%{transform:translate(7px,5px) rotate(.6deg)}}'
                    + '#desktop,#window-container .window{animation:jokeShake .22s linear infinite !important}';
                document.head.appendChild(st);
                return () => st.remove();
            }
        },
        drunk: {
            label: tl('l.terminal_pranks.drunk_screen'),
            ms: 7000,
            run() {
                const st = document.createElement('style');
                st.textContent = '@keyframes jokeDrunk{0%,100%{transform:rotate(-1.2deg) scale(1.02);filter:blur(0)}50%{transform:rotate(1.2deg) scale(1.04);filter:blur(1.6px)}}'
                    + 'html{animation:jokeDrunk 2.4s ease-in-out infinite}';
                document.head.appendChild(st);
                return () => st.remove();
            }
        },
        bsod: {
            label: tl('l.terminal_pranks.fake_blue_screen'),
            ms: 7000,
            run() {
                const d = layer('background:#0078d7;color:#fff;font-family:Segoe UI,Arial,sans-serif;padding:8vh 8vw;cursor:none;');
                const msgs = {
                    head: tl('l.terminal_pranks.your_pc_ran_into_a_problem_and_needs_to'),
                    sub: tl('l.terminal_pranks.we_re_just_collecting_some_error_info'),
                    joke: tl('l.terminal_pranks.just_kidding_relax_it_will_go_away')
                };
                d.innerHTML = '<div style="font-size:min(14vw,120px);line-height:1">:(</div>'
                    + '<div style="font-size:min(3vw,28px);margin-top:3vh;max-width:70ch">' + pick(msgs.head) + '</div>'
                    + '<div style="font-size:min(2.2vw,20px);margin-top:3vh"><span id="joke-bsod-pct">0</span>% ' + pick(msgs.sub) + '</div>'
                    + '<div style="font-size:min(1.8vw,16px);margin-top:6vh;opacity:.8">' + pick(msgs.joke) + '<br>STOP CODE: BERKE_JOKE_NOT_A_REAL_ERROR</div>';
                let p = 0;
                const iv = setInterval(() => { p = Math.min(100, p + 3 + Math.random() * 6); const e = d.querySelector('#joke-bsod-pct'); if (e) e.textContent = Math.floor(p); }, 250);
                return () => { clearInterval(iv); d.remove(); };
            }
        },
        virus: {
            label: tl('l.terminal_pranks.fake_virus'),
            ms: 8000,
            run() {
                const d = layer('background:#000;color:#ff3b30;font-family:Consolas,monospace;padding:6vh 6vw;font-size:min(2.4vw,18px);overflow:hidden;');
                const lines = ['> scanning C:\\BerkeOS ...', '> found: Trojan.Berke.Banana (3)', '> found: Worm.Cookie.Monster (12)', '> uploading your wallpapers to the moon ...', '> deleting /dev/null ...', '> replacing all icons with cats ...', pick(tl('l.terminal_pranks.just_kidding_nothing_happened'))];
                let i = 0;
                const iv = setInterval(() => {
                    if (i >= lines.length) { clearInterval(iv); return; }
                    const row = document.createElement('div');
                    row.textContent = lines[i++];
                    if (i === lines.length) row.style.color = '#4cd964';
                    d.appendChild(row);
                }, 900);
                return () => { clearInterval(iv); d.remove(); };
            }
        },
        matrix: {
            label: tl('l.terminal_pranks.matrix_rain'),
            ms: 7000,
            run() {
                const d = layer('pointer-events:none;background:rgba(0,0,0,.55);');
                const c = document.createElement('canvas');
                c.width = innerWidth; c.height = innerHeight;
                c.style.cssText = 'width:100%;height:100%;display:block';
                d.appendChild(c);
                const x = c.getContext('2d');
                const fs = 16, cols = Math.ceil(c.width / fs);
                const drops = Array.from({ length: cols }, () => Math.random() * -40);
                const chars = 'アイウエオカキクケコ0123456789BERKEOS';
                const iv = setInterval(() => {
                    x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(0, 0, c.width, c.height);
                    x.fillStyle = '#35ff6a'; x.font = fs + 'px monospace';
                    drops.forEach((y, i) => {
                        x.fillText(chars[Math.floor(Math.random() * chars.length)], i * fs, y * fs);
                        drops[i] = (y * fs > c.height && Math.random() > .975) ? 0 : y + 1;
                    });
                }, 50);
                return () => { clearInterval(iv); d.remove(); };
            }
        },
        confetti: {
            label: tl('l.terminal_pranks.confetti'),
            ms: 6000,
            run() {
                const d = layer('pointer-events:none;overflow:hidden;');
                const st = document.createElement('style');
                st.textContent = '@keyframes jokeFall{to{transform:translate3d(var(--dx),110vh,0) rotate(var(--rot))}}';
                document.head.appendChild(st);
                const colors = ['#ff5c8a', '#ffd23f', '#3bceac', '#4ea1ff', '#b18cff', '#ff9f43'];
                for (let i = 0; i < 140; i++) {
                    const p = document.createElement('i');
                    const s = 6 + Math.random() * 8;
                    p.style.cssText = 'position:absolute;top:-20px;left:' + (Math.random() * 100) + 'vw;width:' + s + 'px;height:' + (s * 1.6) + 'px;background:' + colors[i % colors.length]
                        + ';border-radius:2px;--dx:' + ((Math.random() - .5) * 240) + 'px;--rot:' + (360 + Math.random() * 720) + 'deg;animation:jokeFall ' + (2.4 + Math.random() * 2.6) + 's linear ' + (Math.random() * 1.6) + 's forwards';
                    d.appendChild(p);
                }
                return () => { d.remove(); st.remove(); };
            }
        },
        trail: {
            label: tl('l.terminal_pranks.emoji_trail'),
            ms: 9000,
            run() {
                const emojis = ['🐟', '⭐', '🍕', '🦆', '🍌', '👻', '🪙'];
                const e = emojis[Math.floor(Math.random() * emojis.length)];
                let last = 0;
                const onMove = (ev) => {
                    const now = performance.now();
                    if (now - last < 45) return;
                    last = now;
                    const s = document.createElement('span');
                    s.className = 'joke-prank-layer';
                    s.textContent = e;
                    s.style.cssText = 'position:fixed;left:' + ev.clientX + 'px;top:' + ev.clientY + 'px;font-size:22px;pointer-events:none;z-index:2147483000;transition:transform .9s ease,opacity .9s ease;transform:translate(-50%,-50%)';
                    document.body.appendChild(s);
                    requestAnimationFrame(() => { s.style.transform = 'translate(-50%,40px) scale(.4)'; s.style.opacity = '0'; });
                    setTimeout(() => s.remove(), 950);
                };
                document.addEventListener('mousemove', onMove, true);
                return () => { document.removeEventListener('mousemove', onMove, true); document.querySelectorAll('span.joke-prank-layer').forEach(n => n.remove()); };
            }
        },
        runaway: {
            label: tl('l.terminal_pranks.runaway_icons'),
            ms: 10000,
            run() {
                const icons = Array.from(document.querySelectorAll('#desktop-icons .desktop-icon'));
                const prev = icons.map(i => i.style.transform);
                icons.forEach(i => { i.style.transition = 'transform .25s ease-out'; });
                const onMove = (ev) => {
                    icons.forEach(i => {
                        const r = i.getBoundingClientRect();
                        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
                        const dx = cx - ev.clientX, dy = cy - ev.clientY, dist = Math.hypot(dx, dy);
                        if (dist < 140) {
                            const k = (140 - dist) / dist;
                            const m = /translate\((-?[\d.]+)px,\s*(-?[\d.]+)px\)/.exec(i.style.transform) || [0, 0, 0];
                            const nx = Math.max(-r.left + 4, Math.min(innerWidth - r.right - 4, (+m[1] || 0) + dx * k * .6));
                            const ny = Math.max(-r.top + 4, Math.min(innerHeight - r.bottom - 60, (+m[2] || 0) + dy * k * .6));
                            i.style.transform = 'translate(' + nx + 'px,' + ny + 'px)';
                        }
                    });
                };
                document.addEventListener('mousemove', onMove, true);
                return () => {
                    document.removeEventListener('mousemove', onMove, true);
                    icons.forEach((i, n) => { i.style.transform = prev[n]; });
                    setTimeout(() => icons.forEach(i => { i.style.transition = ''; }), 400);
                };
            }
        },
        rainbow: {
            label: tl('l.terminal_pranks.rainbow'),
            ms: 7000,
            run() {
                const st = document.createElement('style');
                st.textContent = '@keyframes jokeHue{to{filter:hue-rotate(360deg)}}html{animation:jokeHue 2.5s linear infinite}';
                document.head.appendChild(st);
                return () => st.remove();
            }
        }
    };

    function stop() {
        if (!active) return false;
        clearTimeout(active.timer);
        document.removeEventListener('keydown', active.onKey, true);
        document.removeEventListener('mousedown', active.onClick, true);
        try { active.cleanup(); } catch (e) {}
        document.querySelectorAll('.joke-prank-layer').forEach(n => n.remove());
        active = null;
        return true;
    }

    function start(name) {
        const p = PRANKS[name];
        if (!p) return false;
        stop();
        const cleanup = p.run();
        const onKey = (e) => { if (e.key === 'Escape') stop(); };
        const onClick = () => stop();
        active = { name, cleanup, onKey, onClick, timer: setTimeout(stop, p.ms) };
        document.addEventListener('keydown', onKey, true);
        setTimeout(() => { if (active && active.onClick === onClick) document.addEventListener('mousedown', onClick, true); }, 600);
        return true;
    }

    return {
        names: () => Object.keys(PRANKS),
        label: (n) => PRANKS[n].label.en,
        has: (n) => !!PRANKS[n],
        random: () => { const k = Object.keys(PRANKS); return k[Math.floor(Math.random() * k.length)]; },
        start, stop
    };
})();
window.JokePranks = JokePranks;
