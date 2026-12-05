const QRCode = (function() {
    const ECC_FORMAT = { L: 1, M: 0, Q: 3, H: 2 };
    const ECC_IDX = { L: 0, M: 1, Q: 2, H: 3 };
    const ECC_CODEWORDS_PER_BLOCK = [
        [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
        [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
        [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
        [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30]
    ];
    const NUM_ERROR_CORRECTION_BLOCKS = [
        [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
        [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
        [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
        [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81]
    ];

    function numRawDataModules(ver) {
        let r = (16 * ver + 128) * ver + 64;
        if (ver >= 2) {
            const na = Math.floor(ver / 7) + 2;
            r -= (25 * na - 10) * na - 55;
            if (ver >= 7) r -= 36;
        }
        return r;
    }
    function numDataCodewords(ver, ecc) {
        const i = ECC_IDX[ecc];
        return Math.floor(numRawDataModules(ver) / 8) - ECC_CODEWORDS_PER_BLOCK[i][ver] * NUM_ERROR_CORRECTION_BLOCKS[i][ver];
    }
    function rsMul(x, y) {
        let z = 0;
        for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; }
        return z & 0xFF;
    }
    function rsDivisor(degree) {
        const res = new Array(degree).fill(0);
        res[degree - 1] = 1;
        let root = 1;
        for (let i = 0; i < degree; i++) {
            for (let j = 0; j < res.length; j++) {
                res[j] = rsMul(res[j], root);
                if (j + 1 < res.length) res[j] ^= res[j + 1];
            }
            root = rsMul(root, 0x02);
        }
        return res;
    }
    function rsRemainder(data, divisor) {
        const res = divisor.map(() => 0);
        for (const b of data) {
            const factor = b ^ res.shift();
            res.push(0);
            divisor.forEach((coef, i) => { res[i] ^= rsMul(coef, factor); });
        }
        return res;
    }

    function encode(input, ecc, forceMask) {
        ecc = ecc || 'M';
        const bytes = (typeof input === 'string') ? Array.from(new TextEncoder().encode(input)) : Array.from(input);
        let ver = 0, useEcc = ecc;
        const order = ['H', 'Q', 'M', 'L'].slice(['H', 'Q', 'M', 'L'].indexOf(ecc));
        outer: for (const e of order) {
            for (let v = 1; v <= 40; v++) {
                const cap = numDataCodewords(v, e) * 8;
                const need = 4 + (v <= 9 ? 8 : 16) + bytes.length * 8;
                if (need <= cap) { ver = v; useEcc = e; break outer; }
            }
        }
        if (!ver) throw new Error('QR: veri çok büyük (' + bytes.length + ' bayt)');

        const bits = [];
        const put = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
        put(0x4, 4);
        put(bytes.length, ver <= 9 ? 8 : 16);
        bytes.forEach(b => put(b, 8));
        const capBits = numDataCodewords(ver, useEcc) * 8;
        put(0, Math.min(4, capBits - bits.length));
        put(0, (8 - bits.length % 8) % 8);
        for (let pad = 0xEC; bits.length < capBits; pad ^= 0xEC ^ 0x11) put(pad, 8);
        const data = [];
        for (let i = 0; i < bits.length; i += 8) { let b = 0; for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j]; data.push(b); }

        const ei = ECC_IDX[useEcc];
        const numBlocks = NUM_ERROR_CORRECTION_BLOCKS[ei][ver];
        const blockEccLen = ECC_CODEWORDS_PER_BLOCK[ei][ver];
        const rawCw = Math.floor(numRawDataModules(ver) / 8);
        const numShort = numBlocks - rawCw % numBlocks;
        const shortLen = Math.floor(rawCw / numBlocks);
        const blocks = [];
        const rsDiv = rsDivisor(blockEccLen);
        for (let i = 0, k = 0; i < numBlocks; i++) {
            const dat = data.slice(k, k + shortLen - blockEccLen + (i < numShort ? 0 : 1));
            k += dat.length;
            const e = rsRemainder(dat, rsDiv);
            if (i < numShort) dat.push(0);
            blocks.push(dat.concat(e));
        }
        const all = [];
        for (let i = 0; i < blocks[0].length; i++) {
            blocks.forEach((blk, j) => { if (i !== shortLen - blockEccLen || j >= numShort) all.push(blk[i]); });
        }

        const size = ver * 4 + 17;
        const mod = Array.from({ length: size }, () => new Array(size).fill(false));
        const fn = Array.from({ length: size }, () => new Array(size).fill(false));
        const setFn = (x, y, dark) => { mod[y][x] = dark; fn[y][x] = true; };
        for (let i = 0; i < size; i++) { setFn(6, i, i % 2 === 0); setFn(i, 6, i % 2 === 0); }
        const finder = (cx, cy) => {
            for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
                const d = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy;
                if (x >= 0 && x < size && y >= 0 && y < size) setFn(x, y, d !== 2 && d !== 4);
            }
        };
        finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
        const na = ver === 1 ? 0 : Math.floor(ver / 7) + 2;
        const pos = [];
        if (ver > 1) {
            const step = ver === 32 ? 26 : Math.ceil((ver * 4 + 4) / (na * 2 - 2)) * 2;
            pos.push(6);
            for (let p = size - 7; pos.length < na; p -= step) pos.splice(1, 0, p);
        }
        pos.forEach((cx, i) => pos.forEach((cy, j) => {
            if ((i === 0 && j === 0) || (i === 0 && j === pos.length - 1) || (i === pos.length - 1 && j === 0)) return;
            for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) setFn(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        }));
        const drawFormat = (mask) => {
            const d = (ECC_FORMAT[useEcc] << 3) | mask;
            let rem = d;
            for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
            const b = ((d << 10) | rem) ^ 0x5412;
            const bit = (i) => ((b >>> i) & 1) !== 0;
            for (let i = 0; i <= 5; i++) setFn(8, i, bit(i));
            setFn(8, 7, bit(6)); setFn(8, 8, bit(7)); setFn(7, 8, bit(8));
            for (let i = 9; i < 15; i++) setFn(14 - i, 8, bit(i));
            for (let i = 0; i < 8; i++) setFn(size - 1 - i, 8, bit(i));
            for (let i = 8; i < 15; i++) setFn(8, size - 15 + i, bit(i));
            setFn(8, size - 8, true);
        };
        drawFormat(0);
        if (ver >= 7) {
            let rem = ver;
            for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
            const b = (ver << 12) | rem;
            for (let i = 0; i < 18; i++) {
                const c = ((b >>> i) & 1) !== 0, a = size - 11 + i % 3, bb = Math.floor(i / 3);
                setFn(a, bb, c); setFn(bb, a, c);
            }
        }
        let bi = 0;
        for (let right = size - 1; right >= 1; right -= 2) {
            if (right === 6) right = 5;
            for (let vert = 0; vert < size; vert++) for (let j = 0; j < 2; j++) {
                const x = right - j, upward = ((right + 1) & 2) === 0, y = upward ? size - 1 - vert : vert;
                if (!fn[y][x] && bi < all.length * 8) { mod[y][x] = ((all[bi >>> 3] >>> (7 - (bi & 7))) & 1) !== 0; bi++; }
            }
        }
        const applyMask = (m) => {
            for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
                if (fn[y][x]) continue;
                let inv;
                switch (m) {
                    case 0: inv = (x + y) % 2 === 0; break;
                    case 1: inv = y % 2 === 0; break;
                    case 2: inv = x % 3 === 0; break;
                    case 3: inv = (x + y) % 3 === 0; break;
                    case 4: inv = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; break;
                    case 5: inv = x * y % 2 + x * y % 3 === 0; break;
                    case 6: inv = (x * y % 2 + x * y % 3) % 2 === 0; break;
                    default: inv = ((x + y) % 2 + x * y % 3) % 2 === 0;
                }
                if (inv) mod[y][x] = !mod[y][x];
            }
        };
        const penalty = () => {
            let p = 0;
            const line = (get) => {
                for (let a = 0; a < size; a++) {
                    let run = 1, prev = get(a, 0);
                    const hist = [prev ? 1 : 0];
                    for (let b = 1; b < size; b++) {
                        const c = get(a, b);
                        if (c === prev) { run++; if (run === 5) p += 3; else if (run > 5) p++; }
                        else { run = 1; prev = c; }
                        hist.push(c ? 1 : 0);
                    }
                    const s = hist.join('');
                    for (let k = 0; k + 11 <= s.length; k++) {
                        const w = s.substr(k, 11);
                        if (w === '10111010000' || w === '00001011101') p += 40;
                    }
                }
            };
            line((a, b) => mod[a][b]); line((a, b) => mod[b][a]);
            for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) {
                const c = mod[y][x];
                if (c === mod[y][x + 1] && c === mod[y + 1][x] && c === mod[y + 1][x + 1]) p += 3;
            }
            let dark = 0;
            mod.forEach(r => r.forEach(c => { if (c) dark++; }));
            p += Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size)) * 10;
            return p;
        };
        let best = 0, bestP = Infinity;
        for (let m = 0; m < 8; m++) {
            applyMask(m); drawFormat(m);
            const p = penalty();
            if (p < bestP) { bestP = p; best = m; }
            applyMask(m);
        }
        if (forceMask !== undefined && forceMask !== null) best = forceMask;
        applyMask(best); drawFormat(best);
        return { size, version: ver, ecc: useEcc, mask: best, modules: mod };
    }

    function draw(canvas, data, opts) {
        opts = opts || {};
        const qr = encode(data, opts.ecc || 'M');
        const scale = opts.scale || 4, margin = opts.margin === undefined ? 4 : opts.margin;
        const dim = (qr.size + margin * 2) * scale;
        canvas.width = dim; canvas.height = dim;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, dim, dim);
        ctx.fillStyle = '#000';
        for (let y = 0; y < qr.size; y++) for (let x = 0; x < qr.size; x++) {
            if (qr.modules[y][x]) ctx.fillRect((x + margin) * scale, (y + margin) * scale, scale, scale);
        }
        return qr;
    }
    return { encode, draw };
})();
if (typeof window !== 'undefined') window.QRCode = QRCode;
if (typeof module !== 'undefined') module.exports = QRCode;
