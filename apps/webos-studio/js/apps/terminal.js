(() => {
  const h = Aga.h;
  const t = (k, v) => Aga.t(k, v);
  const fs = Aga.fs;
  const bootTime = Date.now();

  const tokenize = s => {
    const out = [];
    const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
    let m;
    while ((m = re.exec(s))) out.push(m[1] != null ? m[1] : m[2] != null ? m[2] : m[3]);
    return out;
  };

  const openTerminal = args => {
    const win = Aga.wm.open({ appId: 'terminal', titleKey: 'app.terminal', tile: 'terminal', w: 780, h: 470, minW: 420, minH: 260 });
    let cwd = args.cwd && fs.isDir(args.cwd) ? args.cwd : '/';
    const hist = [];
    let hi = 0;
    const out = h('div', { class: 'term-out' });
    const prompt = h('span', { class: 'term-prompt' });
    const input = h('input', { class: 'term-in', spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off' });
    const box = h('div', { class: 'term', onpointerdown: () => { if (!String(getSelection())) setTimeout(() => input.focus(), 0); } }, out, h('div', { class: 'term-line' }, prompt, input));
    win.body.append(box);

    const P = a => fs.resolve(cwd, a);
    const print = (text, cls) => { out.append(h('div', { class: 'term-l' + (cls ? ' ' + cls : ''), text })); };
    const printHtml = html => { out.append(h('div', { class: 'term-l', html })); };
    const err = k => print(k, 't-err');
    const scroll = () => { box.scrollTop = box.scrollHeight; };

    const drawPrompt = () => {
      prompt.innerHTML = '<span class="t-user">' + Aga.esc(Aga.settings.get('userName')) + '@AgaOS</span> <span class="t-path">' + Aga.esc(cwd === '/' ? '~' : cwd) + '</span><span class="t-gt">&gt;</span>';
    };

    const need = (a, n) => {
      if (a.length < n) { err(t('term.missing')); return false; }
      return true;
    };

    const exists = (p, raw) => {
      if (!fs.exists(p)) { err(t('term.nf', { p: raw })); return false; }
      return true;
    };

    const treeLines = (p, prefix, lines) => {
      const items = fs.list(p);
      items.forEach((e, i) => {
        const last = i === items.length - 1;
        lines.push(prefix + (last ? '└── ' : '├── ') + e.name + (e.type === 'dir' ? '/' : ''));
        if (e.type === 'dir') treeLines(e.path, prefix + (last ? '    ' : '│   '), lines);
      });
    };

    const neofetch = () => {
      const art = ['       /\\       ', '      /  \\      ', '     /    \\     ', '    /  /\\  \\    ', '   /  /  \\  \\   ', '  /__/    \\__\\  '];
      const up = Math.max(1, Math.round((Date.now() - bootTime) / 60000));
      const info = [
        ['OS', 'AgaOS v' + Aga.version], ['Kernel', '6.8.12-aga'], ['Uptime', up + ' min'], ['Shell', 'agash 1.0'],
        ['Resolution', innerWidth + 'x' + innerHeight], ['DE', 'AquaShell'], ['Theme', 'NeoAqua'], ['Lang', Aga.lang.toUpperCase()],
        ['Storage', Aga.fmtSize(fs.usage())]
      ];
      const el = h('div', { class: 'term-l nf' },
        h('pre', { class: 't-art', text: art.join('\n') }),
        h('div', { class: 'nf-info' }, info.map(i => h('div', {}, h('b', { class: 't-key', text: i[0] + ': ' }), h('span', { text: i[1] })))));
      out.append(el);
    };

    const C = {
      help: () => {
        const names = Object.keys(C).filter(k => k !== 'exit' || true);
        names.forEach(n => printHtml('<span class="t-key">' + Aga.esc(n.padEnd(11)) + '</span>' + Aga.esc(t('term.d.' + n))));
      },
      clear: () => { out.innerHTML = ''; },
      ls: a => {
        const flags = a.filter(x => x.startsWith('-'));
        const p = P(a.find(x => !x.startsWith('-')) || '.');
        if (!exists(p, a.find(x => !x.startsWith('-')) || '.')) return;
        if (!fs.isDir(p)) { print(fs.basename(p)); return; }
        const items = fs.list(p);
        if (flags.includes('-l')) {
          items.forEach(e => printHtml('<span class="t-dim">' + (e.type === 'dir' ? 'd' : '-') + ' ' + Aga.esc(Aga.fmtSize(fs.size(e.path)).padStart(9)) + '  ' + Aga.esc(new Date(e.node.mtime).toLocaleDateString(Aga.locale())) + '</span>  ' + (e.type === 'dir' ? '<span class="t-dir">' + Aga.esc(e.name) + '/</span>' : Aga.esc(e.name))));
        } else {
          printHtml(items.map(e => (e.type === 'dir' ? '<span class="t-dir">' + Aga.esc(e.name) + '/</span>' : Aga.esc(e.name))).join('&nbsp;&nbsp;') || '<span class="t-dim">' + Aga.esc(t('files.emptyFolder')) + '</span>');
        }
      },
      cd: a => {
        const p = P(a[0] || '/');
        if (!exists(p, a[0] || '/')) return;
        if (!fs.isDir(p)) { err(t('term.notDir', { p: a[0] })); return; }
        cwd = p;
        drawPrompt();
      },
      pwd: () => print(cwd),
      cat: a => {
        if (!need(a, 1)) return;
        a.forEach(x => {
          const p = P(x);
          if (!exists(p, x)) return;
          if (fs.isDir(p)) { err(t('term.isDir', { p: x })); return; }
          const s = fs.readText(p);
          if (s == null) err(t('term.binary', { p: x }));
          else s.split('\n').forEach(l => print(l));
        });
      },
      echo: a => print(a.join(' ')),
      mkdir: a => { if (need(a, 1)) a.forEach(x => fs.mkdir(P(x))); },
      touch: a => {
        if (!need(a, 1)) return;
        a.forEach(x => { const p = P(x); if (!fs.exists(p)) fs.write(p, ''); });
      },
      rm: a => {
        const r = a.includes('-r') || a.includes('-rf');
        const names = a.filter(x => !x.startsWith('-'));
        if (!need(names, 1)) return;
        names.forEach(x => {
          const p = P(x);
          if (!exists(p, x)) return;
          if (fs.isDir(p) && !r) { err(t('term.isDir', { p: x })); return; }
          if (!fs.remove(p)) err(t('files.systemFolder'));
        });
      },
      mv: a => {
        if (!need(a, 2)) return;
        const src = P(a[0]);
        if (!exists(src, a[0])) return;
        const dst = P(a[1]);
        if (fs.isDir(dst)) fs.move(src, dst);
        else if (!fs.move(src, fs.dirname(dst), fs.basename(dst))) err(t('files.badName'));
      },
      cp: a => {
        if (!need(a, 2)) return;
        const src = P(a[0]);
        if (!exists(src, a[0])) return;
        const dst = P(a[1]);
        fs.copy(src, fs.isDir(dst) ? dst : fs.dirname(dst));
      },
      tree: a => {
        const p = P(a[0] || '.');
        if (!exists(p, a[0] || '.')) return;
        const lines = [p === '/' ? '~' : p];
        treeLines(p, '', lines);
        lines.forEach(l => print(l));
      },
      open: a => {
        const p = P(a[0] || '.');
        if (!exists(p, a[0] || '.')) return;
        Aga.openPath(p);
      },
      edit: a => {
        const p = P(a[0] || '.');
        if (!exists(p, a[0] || '.')) return;
        Aga.launch('editor', fs.isDir(p) ? { dir: p } : { path: p });
      },
      run: a => {
        if (!need(a, 1)) return;
        const p = P(a[0]);
        if (!exists(p, a[0])) return;
        Aga.launch('browser', { path: p });
      },
      zip: async a => {
        if (!need(a, 1)) return;
        const p = P(a[0]);
        if (!exists(p, a[0])) return;
        Aga.download(await fs.exportZip([p]), (a[1] || fs.basename(p) || 'AgaOS-files').replace(/\.zip$/i, '') + '.zip');
        print(t('files.exported'), 't-ok');
      },
      unzip: async a => {
        if (!need(a, 1)) return;
        const p = P(a[0]);
        if (!exists(p, a[0])) return;
        try {
          const n = await fs.importZip(fs.bytes(p).buffer.slice(0), a[1] ? P(a[1]) : cwd);
          print(t('files.extracted', { n }), 't-ok');
        } catch (e) {
          err(t('files.zipError'));
        }
      },
      neofetch,
      date: () => print(new Date().toLocaleString(Aga.locale(), { dateStyle: 'full', timeStyle: 'medium' })),
      whoami: () => print(Aga.settings.get('userName')),
      hostname: () => print('AgaOS'),
      uname: () => print('AgaOS 6.8.12-aga web'),
      uptime: () => print(t('term.uptime', { n: Math.max(1, Math.round((Date.now() - bootTime) / 60000)) })),
      df: () => print(t('term.df', { used: Aga.fmtSize(fs.usage()) })),
      lang: a => {
        const l = (a[0] || '').toLowerCase();
        if (!Aga.langs.some(x => x.id === l)) { print(t('term.langUsage') + ' tr | en | de | fr'); return; }
        Aga.setLang(l);
      },
      wallpaper: a => {
        if (!need(a, 1)) return;
        const v = a[0];
        if (Aga.wallpaper.names.includes(v)) Aga.settings.patch('wallpaper', { mode: 'generated', value: v });
        else if (/^https?:\/\//i.test(v)) Aga.settings.patch('wallpaper', { mode: 'url', value: v });
        else if (fs.exists(P(v))) Aga.settings.patch('wallpaper', { mode: 'vfs', value: P(v) });
        else err(t('term.nf', { p: v }));
      },
      apps: () => Aga.visibleApps().forEach(x => printHtml('<span class="t-key">' + Aga.esc(x.id.padEnd(11)) + '</span>' + Aga.esc(Aga.appName(x.id)))),
      launch: a => {
        if (!need(a, 1)) return;
        if (!Aga.apps[a[0]]) { err(t('term.noApp', { p: a[0] })); return; }
        Aga.launch(a[0]);
      },
      history: () => hist.forEach((x, i) => print(String(i + 1).padStart(3) + '  ' + x)),
      exit: () => win.close()
    };

    const run = async line => {
      printHtml('<span class="t-user">' + Aga.esc(Aga.settings.get('userName')) + '@AgaOS</span> <span class="t-path">' + Aga.esc(cwd === '/' ? '~' : cwd) + '</span><span class="t-gt">&gt;</span> ' + Aga.esc(line));
      const parts = tokenize(line);
      if (!parts.length) return;
      const cmd = parts[0].toLowerCase();
      if (!C[cmd]) { err(t('term.unknown', { c: parts[0] })); return; }
      try { await C[cmd](parts.slice(1)); } catch (e) { err(String(e && e.message || e)); }
    };

    const complete = () => {
      const v = input.value;
      const sp = v.lastIndexOf(' ');
      const head = v.slice(0, sp + 1);
      const word = v.slice(sp + 1);
      let cands;
      if (sp < 0) cands = Object.keys(C).filter(k => k.startsWith(word.toLowerCase()));
      else {
        const slash = word.lastIndexOf('/');
        const dirPart = slash >= 0 ? word.slice(0, slash + 1) : '';
        const base = word.slice(slash + 1);
        const d = P(dirPart || '.');
        cands = fs.isDir(d) ? fs.list(d).filter(e => e.name.startsWith(base)).map(e => dirPart + e.name + (e.type === 'dir' ? '/' : '')) : [];
      }
      if (cands.length === 1) input.value = head + cands[0] + (sp < 0 ? ' ' : '');
      else if (cands.length > 1) {
        printHtml(cands.map(x => Aga.esc(x)).join('&nbsp;&nbsp;'));
        let pre = cands[0];
        cands.forEach(x => { while (!x.startsWith(pre)) pre = pre.slice(0, -1); });
        input.value = head + pre;
      }
    };

    input.addEventListener('keydown', async e => {
      if (e.key === 'Enter') {
        const v = input.value;
        input.value = '';
        if (v.trim()) { hist.push(v); }
        hi = hist.length;
        await run(v);
        scroll();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (hi > 0) { hi--; input.value = hist[hi]; }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (hi < hist.length - 1) { hi++; input.value = hist[hi]; } else { hi = hist.length; input.value = ''; }
      } else if (e.key === 'Tab') {
        e.preventDefault();
        complete();
        scroll();
      } else if (e.key.toLowerCase() === 'l' && e.ctrlKey) {
        e.preventDefault();
        out.innerHTML = '';
      } else if (e.key.toLowerCase() === 'c' && e.ctrlKey && !String(getSelection())) {
        e.preventDefault();
        print(input.value + '^C');
        input.value = '';
      }
    });

    win.listen('lang', drawPrompt);
    win.listen('settings', drawPrompt);
    drawPrompt();
    print(t('term.welcome'), 't-dim');
    setTimeout(() => input.focus(), 60);
    return win;
  };

  Aga.registerApp({ id: 'terminal', nameKey: 'app.terminal', tile: 'terminal', open: a => openTerminal(a) });
})();
