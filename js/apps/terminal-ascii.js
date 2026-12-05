
const AsciiPlayer = {
    charsets: [
        { name: '.:-=+*#%@', chars: ' .:-=+*#%@' },
        { name: '░▒▓█',      chars: ' ░▒▓█' },
        { name: '@%#*+=-:.', chars: '@%#*+=-:. ' },
        { name: '.oO0@',     chars: ' .oO0@' }
    ],
    video: null, canvas: null, ctx: null, pre: null, box: null,
    raf: 0, running: false, url: null, ownsUrl: false, lastT: 0,

    findVideo: function(query) {
        const q = String(query || '').trim().toLowerCase();
        if (!q) return null;
        const exts = ['mp4', 'webm', 'ogg', 'mov'];
        let exact = null, partial = null;
        const walk = (node) => {
            for (const [name, n] of Object.entries(node.children || {})) {
                if (n.type === 'folder') { walk(n); continue; }
                const low = name.toLowerCase();
                if (!exts.includes(low.split('.').pop())) continue;
                if (low === q || low === q + '.mp4') exact = exact || { name, content: n.content };
                else if (low.includes(q)) partial = partial || { name, content: n.content };
            }
        };
        walk(VirtualFS.root);
        return exact || partial;
    },

    pick: function(outputEl) {
        const inp = document.createElement('input');
        inp.type = 'file';
        inp.accept = 'video/*';
        inp.onchange = () => {
            const f = inp.files && inp.files[0];
            if (!f) return;
            this.play(URL.createObjectURL(f), f.name, outputEl, true);
        };
        inp.click();
    },

    play: function(src, name, outputEl, ownsUrl) {
        this.stop();
        if (!outputEl) return false;

        this.video = document.createElement('video');
        this.video.playsInline = true;
        this.video.loop = true;
        this.video.src = src;
        this.url = src;
        this.ownsUrl = !!ownsUrl;
        this.canvas = document.createElement('canvas');
        this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });

        const box = document.createElement('div');
        box.className = 'ascii-box';
        box.style.cssText = 'border:1px solid #00ff41;background:#000;margin:6px 0;max-width:100%;';
        box.innerHTML =
            '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:6px;border-bottom:1px solid #075d20;font:12px monospace;color:#00ff41;">' +
            '<span class="ascii-status">● RGB PLAYING</span>' +
            '<select class="ascii-chars" style="background:#020802;color:#00ff41;border:1px solid #00ff41;">' +
            this.charsets.map((c, i) => '<option value="' + i + '">' + c.name + '</option>').join('') +
            '</select>' +
            '<label>W <input class="ascii-w" type="range" min="40" max="180" value="100"></label>' +
            '<button class="ascii-pause" style="background:#020802;color:#00ff41;border:1px solid #00ff41;cursor:pointer;">PAUSE</button>' +
            '<button class="ascii-stop" style="background:#020802;color:#00ff41;border:1px solid #00ff41;cursor:pointer;">STOP</button>' +
            '</div>' +
            '<div style="overflow:auto;max-height:60vh;padding:6px;"><pre class="ascii-pre" style="margin:0;white-space:pre;line-height:0.65;font-size:8px;font-weight:bold;font-family:\'Courier New\',monospace;user-select:none;"></pre></div>';
        outputEl.appendChild(box);
        this.box = box;
        this.pre = box.querySelector('.ascii-pre');
        const status = box.querySelector('.ascii-status');
        const stopEvt = (e) => e.stopPropagation();
        box.addEventListener('keydown', stopEvt);

        box.querySelector('.ascii-stop').onclick = () => this.stop();
        box.querySelector('.ascii-pause').onclick = (e) => {
            if (this.video.paused) { this.video.play(); this.running = true; status.textContent = '● RGB PLAYING'; e.target.textContent = 'PAUSE'; this.loop(); }
            else { this.video.pause(); this.running = false; status.textContent = '● PAUSED'; e.target.textContent = 'PLAY'; }
        };

        this.video.onerror = () => { status.textContent = '● ERROR'; this.running = false; };
        this.video.play().catch(() => {
            this.video.muted = true;
            return this.video.play();
        }).then(() => {
            this.running = true;
            this.loop();
        }).catch(() => { status.textContent = '● ERROR'; });
        return true;
    },

    loop: function() {
        if (!this.running || !this.box) return;
        const v = this.video;
        const now = performance.now();
        if (now - this.lastT >= 50 && v.videoWidth) {
            this.lastT = now;
            const w = Number(this.box.querySelector('.ascii-w').value);
            const h = Math.max(1, Math.floor(w * (v.videoHeight / v.videoWidth) * 0.5));
            const chars = this.charsets[Number(this.box.querySelector('.ascii-chars').value)].chars;
            this.canvas.width = w; this.canvas.height = h;
            this.ctx.drawImage(v, 0, 0, w, h);
            const px = this.ctx.getImageData(0, 0, w, h).data;
            const last = chars.length - 1;
            let out = '';
            for (let y = 0; y < h; y++) {
                for (let x = 0; x < w; x++) {
                    const i = (y * w + x) * 4;
                    const r = px[i], g = px[i + 1], b = px[i + 2];
                    const br = 0.2126 * r + 0.7152 * g + 0.0722 * b;
                    const ch = chars[Math.floor(br / 255 * last)];
                    out += '<span style="color:rgb(' + r + ',' + g + ',' + b + ')">' + ch + '</span>';
                }
                out += '\n';
            }
            this.pre.innerHTML = out;
        }
        this.raf = requestAnimationFrame(() => this.loop());
    },

    stop: function() {
        this.running = false;
        if (this.raf) cancelAnimationFrame(this.raf);
        this.raf = 0;
        if (this.video) { this.video.pause(); this.video.removeAttribute('src'); this.video.load(); }
        if (this.ownsUrl && this.url) URL.revokeObjectURL(this.url);
        if (this.box) { const s = this.box.querySelector('.ascii-status'); if (s) s.textContent = '● STOPPED'; }
        this.video = null; this.url = null; this.ownsUrl = false; this.box = null;
    }
};
