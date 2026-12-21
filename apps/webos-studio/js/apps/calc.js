(() => {
  const h = Aga.h;
  const t = (k, v) => Aga.t(k, v);

  const openCalc = () => {
    const win = Aga.wm.open({ appId: 'calc', titleKey: 'app.calc', tile: 'calc', w: 340, h: 520, minW: 300, minH: 440 });
    let cur = '0';
    let acc = null;
    let op = null;
    let fresh = true;
    let expr = '';
    const exprEl = h('div', { class: 'ca-expr' });
    const out = h('div', { class: 'ca-out' });
    const show = () => {
      out.textContent = cur.length > 14 ? Number(cur).toExponential(6) : cur;
      exprEl.textContent = expr;
    };
    const calc = (a, b, o) => {
      if (o === '+') return a + b;
      if (o === '-') return a - b;
      if (o === '*') return a * b;
      if (o === '/') return b === 0 ? NaN : a / b;
      return b;
    };
    const fmtNum = n => (Number.isFinite(n) ? String(parseFloat(n.toPrecision(12))) : t('calc.error'));
    const digit = d => {
      if (fresh) { cur = d === '.' ? '0.' : d; fresh = false; }
      else if (d === '.') { if (!cur.includes('.')) cur += '.'; }
      else cur = cur === '0' ? d : cur + d;
      show();
    };
    const operate = o => {
      const v = parseFloat(cur);
      if (acc != null && op && !fresh) { acc = calc(acc, v, op); cur = fmtNum(acc); }
      else acc = v;
      op = o;
      fresh = true;
      expr = fmtNum(acc) + ' ' + { '+': '+', '-': '−', '*': '×', '/': '÷' }[o];
      show();
    };
    const equals = () => {
      if (op == null) return;
      const v = parseFloat(cur);
      const r = calc(acc, v, op);
      expr = fmtNum(acc) + ' ' + { '+': '+', '-': '−', '*': '×', '/': '÷' }[op] + ' ' + fmtNum(v) + ' =';
      cur = fmtNum(r);
      acc = null;
      op = null;
      fresh = true;
      show();
    };
    const clear = () => { cur = '0'; acc = null; op = null; fresh = true; expr = ''; show(); };
    const back = () => { if (!fresh) { cur = cur.length > 1 ? cur.slice(0, -1) : '0'; if (cur === '-') cur = '0'; show(); } };
    const sign = () => { if (cur !== '0') { cur = cur.startsWith('-') ? cur.slice(1) : '-' + cur; show(); } };
    const percent = () => { cur = fmtNum(parseFloat(cur) / 100); fresh = true; show(); };

    const keys = [
      ['C', clear, 'fn'], ['⌫', back, 'fn'], ['%', percent, 'fn'], ['÷', () => operate('/'), 'op'],
      ['7', () => digit('7')], ['8', () => digit('8')], ['9', () => digit('9')], ['×', () => operate('*'), 'op'],
      ['4', () => digit('4')], ['5', () => digit('5')], ['6', () => digit('6')], ['−', () => operate('-'), 'op'],
      ['1', () => digit('1')], ['2', () => digit('2')], ['3', () => digit('3')], ['+', () => operate('+'), 'op'],
      ['±', sign, 'fn'], ['0', () => digit('0')], ['.', () => digit('.')], ['=', equals, 'eq']
    ];
    win.body.append(h('div', { class: 'ca' }, h('div', { class: 'ca-screen' }, exprEl, out),
      h('div', { class: 'ca-keys' }, keys.map(k => h('button', { class: 'ca-k ' + (k[2] || ''), text: k[0], onclick: k[1] })))));
    win.el.addEventListener('keydown', e => {
      if (/^[0-9.]$/.test(e.key)) digit(e.key);
      else if ('+-*/'.includes(e.key) && e.key.length === 1) operate(e.key);
      else if (e.key === 'Enter' || e.key === '=') { e.preventDefault(); equals(); }
      else if (e.key === 'Backspace') back();
      else if (e.key === 'Escape') clear();
      else if (e.key === '%') percent();
    });
    win.el.tabIndex = 0;
    show();
    setTimeout(() => win.el.focus(), 60);
    return win;
  };

  Aga.registerApp({ id: 'calc', nameKey: 'app.calc', tile: 'calc', open: () => openCalc() });
})();
