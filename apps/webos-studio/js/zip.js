Aga.zip = (() => {
  const T = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    T[n] = c >>> 0;
  }
  const crc = b => {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  };
  const pipe = async (bytes, stream) => {
    const s = new Blob([bytes]).stream().pipeThrough(stream);
    return new Uint8Array(await new Response(s).arrayBuffer());
  };
  const deflate = async b => {
    if (typeof CompressionStream === 'undefined') return null;
    try { return await pipe(b, new CompressionStream('deflate-raw')); } catch (e) { return null; }
  };
  const inflate = b => pipe(b, new DecompressionStream('deflate-raw'));
  const dos = d => {
    d = new Date(d || Date.now());
    const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    const date = ((Math.max(d.getFullYear(), 1980) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    return [time, date];
  };

  async function create(entries) {
    const enc = new TextEncoder();
    const parts = [];
    const central = [];
    let offset = 0;
    for (const e of entries) {
      const isDir = e.data == null;
      const name = enc.encode(isDir ? e.path.replace(/\/?$/, '/') : e.path);
      const data = isDir ? new Uint8Array(0) : e.data;
      let method = 0;
      let comp = data;
      if (!isDir && data.length > 64) {
        const d = await deflate(data);
        if (d && d.length < data.length) { comp = d; method = 8; }
      }
      const [t, dt] = dos(e.mtime);
      const c = isDir ? 0 : crc(data);
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true);
      lh.setUint16(4, 20, true);
      lh.setUint16(6, 0x0800, true);
      lh.setUint16(8, method, true);
      lh.setUint16(10, t, true);
      lh.setUint16(12, dt, true);
      lh.setUint32(14, c, true);
      lh.setUint32(18, comp.length, true);
      lh.setUint32(22, data.length, true);
      lh.setUint16(26, name.length, true);
      lh.setUint16(28, 0, true);
      parts.push(new Uint8Array(lh.buffer), name, comp);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true);
      ch.setUint16(4, 20, true);
      ch.setUint16(6, 20, true);
      ch.setUint16(8, 0x0800, true);
      ch.setUint16(10, method, true);
      ch.setUint16(12, t, true);
      ch.setUint16(14, dt, true);
      ch.setUint32(16, c, true);
      ch.setUint32(20, comp.length, true);
      ch.setUint32(24, data.length, true);
      ch.setUint16(28, name.length, true);
      ch.setUint32(38, isDir ? 0x10 : 0, true);
      ch.setUint32(42, offset, true);
      central.push(new Uint8Array(ch.buffer), name);
      offset += 30 + name.length + comp.length;
    }
    let csize = 0;
    central.forEach(p => { csize += p.length; });
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, entries.length, true);
    end.setUint16(10, entries.length, true);
    end.setUint32(12, csize, true);
    end.setUint32(16, offset, true);
    return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type: 'application/zip' });
  }

  async function read(buf) {
    const u = new Uint8Array(buf);
    const v = new DataView(buf);
    let e = u.length - 22;
    while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('zip');
    const count = v.getUint16(e + 10, true);
    let p = v.getUint32(e + 16, true);
    const dec = new TextDecoder('utf-8');
    const out = [];
    for (let i = 0; i < count && i < 20000; i++) {
      if (v.getUint32(p, true) !== 0x02014b50) break;
      const method = v.getUint16(p + 10, true);
      const csize = v.getUint32(p + 20, true);
      const nlen = v.getUint16(p + 28, true);
      const elen = v.getUint16(p + 30, true);
      const clen = v.getUint16(p + 32, true);
      const lho = v.getUint32(p + 42, true);
      const name = dec.decode(u.subarray(p + 46, p + 46 + nlen));
      p += 46 + nlen + elen + clen;
      if (name.endsWith('/')) { out.push({ path: name.slice(0, -1), dir: true }); continue; }
      const ln = v.getUint16(lho + 26, true);
      const le = v.getUint16(lho + 28, true);
      const start = lho + 30 + ln + le;
      const raw = u.subarray(start, start + csize);
      let data = null;
      if (method === 0) data = raw.slice();
      else if (method === 8) data = await inflate(raw);
      if (data) out.push({ path: name, dir: false, data });
    }
    return out;
  }

  return { create, read };
})();
