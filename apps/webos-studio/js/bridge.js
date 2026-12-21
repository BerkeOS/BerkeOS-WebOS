Aga.bridge = (() => {
  const fs = Aga.fs;
  const live = new Map();
  let mutedUntil = 0;

  const clientSource = token => `(function(){var T=${JSON.stringify(token)},n=0,w={};
function call(m,a){return new Promise(function(ok,no){var i=++n;w[i]=[ok,no];parent.postMessage({aga:T,id:i,m:m,a:a||{}},'*')})}
addEventListener('message',function(e){var d=e.data;if(!d||d.aga!==T||!w[d.id])return;var p=w[d.id];delete w[d.id];if(d.err)p[1](new Error(d.err));else p[0](d.res)});
window.aga={lang:${JSON.stringify(Aga.lang)},toast:function(t){return call('toast',{t:String(t)})},setAccent:function(c){return call('accent',{c:String(c)})},
fs:{read:function(p){return call('read',{p:String(p)})},write:function(p,c){return call('write',{p:String(p),c:String(c)})},list:function(p){return call('list',{p:String(p||'')})}}};
})();`;

  const inside = (dir, rel) => {
    const p = fs.resolve(dir, String(rel || ''));
    return p === dir || p.startsWith(dir + '/') ? p : null;
  };

  const handlers = {
    toast: (ctx, a) => { Aga.toast(String(a.t || '').slice(0, 200)); return true; },
    accent: (ctx, a) => {
      if (!/^#[0-9a-f]{6}$/i.test(a.c)) throw new Error('color');
      Aga.setAccent(a.c);
      return true;
    },
    read: (ctx, a) => {
      const p = inside(ctx.dir, a.p);
      if (!p || !fs.exists(p) || fs.isDir(p)) throw new Error('not found');
      return fs.readText(p);
    },
    write: (ctx, a) => {
      const p = inside(ctx.dir, a.p);
      if (!p || p === ctx.dir) throw new Error('denied');
      if (String(a.c).length > 2000000) throw new Error('too large');
      mutedUntil = Date.now() + 700;
      fs.write(p, String(a.c));
      return true;
    },
    list: (ctx, a) => {
      const p = inside(ctx.dir, a.p);
      if (!p || !fs.isDir(p)) throw new Error('not found');
      return fs.list(p).map(e => ({ name: e.name, dir: e.type === 'dir' }));
    }
  };

  const onMessage = e => {
    const d = e.data;
    if (!d || typeof d.aga !== 'string') return;
    const ctx = live.get(d.aga);
    if (!ctx || !ctx.frame.isConnected || e.source !== ctx.frame.contentWindow) return;
    const reply = o => { try { ctx.frame.contentWindow.postMessage(Object.assign({ aga: d.aga, id: d.id }, o), '*'); } catch (x) {} };
    const fn = Object.prototype.hasOwnProperty.call(handlers, d.m) ? handlers[d.m] : null;
    if (!fn) return reply({ err: 'unknown' });
    try { reply({ res: fn(ctx, d.a || {}) }); } catch (x) { reply({ err: String(x.message || x) }); }
  };
  window.addEventListener('message', onMessage);

  const token = () => 'agb_' + Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');

  const prepare = (frame, dir) => {
    [...live].forEach(([k, v]) => { if (!v.frame.isConnected) live.delete(k); });
    [...live].forEach(([k, v]) => { if (v.frame === frame) live.delete(k); });
    const tk = token();
    live.set(tk, { frame, dir: fs.normalize(dir) });
    return clientSource(tk);
  };

  return { prepare, muted: () => Date.now() < mutedUntil };
})();
