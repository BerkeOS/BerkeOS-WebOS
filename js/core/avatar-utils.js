const AvatarUtil = {
    MAX_B64: 60000,
    SIZE: 128,
    MAX_FILE: 10 * 1024 * 1024,

    isImage: function(a) { return typeof a === 'string' && a.indexOf('data:image/') === 0; },

    safeUrl: function(u) {
        if (typeof u !== 'string' || u.length > this.MAX_B64 + 40) return null;
        const m = /^data:image\/(png|jpeg|webp);base64,/.exec(u);
        if (!m) return null;
        const body = u.slice(m[0].length);
        if (!body.length || body.length > this.MAX_B64) return null;
        return /^[A-Za-z0-9+\/]+={0,2}$/.test(body) ? u : null;
    },
    isEmoji: function(a) { return typeof a === 'string' && a.length > 0 && a.length <= 16 && !/[<>"'&`\\]/.test(a); },
    clean: function(a, fallback) {
        return this.safeUrl(a) || (this.isEmoji(a) ? a : (fallback || '👤'));
    },

    apply: function(el, avatar) {
        if (!el) return;
        const url = this.safeUrl(avatar);
        if (url) { el.textContent = ''; el.style.backgroundImage = 'url("' + url + '")'; el.classList.add('av-img'); }
        else { el.style.backgroundImage = ''; el.classList.remove('av-img'); el.textContent = this.isEmoji(avatar) ? avatar : '👤'; }
    },
    html: function(avatar, cls) {
        const url = this.safeUrl(avatar);
        if (url) return '<span class="av-img ' + (cls || '') + '" style="background-image:url(\'' + url + '\')"></span>';
        const e = this.isEmoji(avatar) ? avatar : '👤';
        return '<span class="' + (cls || '') + '">' + e.replace(/[&<>"']/g, '') + '</span>';
    },

    fileToAvatar: function(file) {
        return new Promise((resolve, reject) => {
            if (!file || !/^image\/(png|jpeg|gif|webp)$/.test(file.type)) return reject(new Error('type'));
            if (file.size > this.MAX_FILE) return reject(new Error('size'));
            const reader = new FileReader(), img = new Image();
            const url = null;
            reader.onerror = () => reject(new Error('decode'));
            reader.onload = () => {
                img.onload = () => {
                    try {
                        const w = img.naturalWidth, h = img.naturalHeight;
                        if (!w || !h) throw new Error('decode');
                        const side = Math.min(w, h), sx = (w - side) / 2, sy = (h - side) / 2;
                        let size = this.SIZE, out = null;
                        for (const q of [0.88, 0.75, 0.6, 0.45]) {
                            const c = document.createElement('canvas'); c.width = c.height = size;
                            const g = c.getContext('2d');
                            g.fillStyle = '#1b1f27'; g.fillRect(0, 0, size, size);
                            g.drawImage(img, sx, sy, side, side, 0, 0, size, size);
                            const d = c.toDataURL('image/jpeg', q);
                            if (this.safeUrl(d)) { out = d; break; }
                            size = Math.max(64, Math.round(size * 0.8));
                        }
                        out ? resolve(out) : reject(new Error('big'));
                    } catch (e) { reject(new Error('decode')); }
                };
                img.onerror = () => reject(new Error('decode'));
                img.src = reader.result;
            };
            reader.readAsDataURL(file);
        });
    },
    pick: function(onError) {
        return new Promise(resolve => {
            const inp = document.createElement('input');
            inp.type = 'file'; inp.accept = 'image/png,image/jpeg,image/gif,image/webp'; inp.style.display = 'none';
            document.body.appendChild(inp);
            let done = false;
            const fin = (v) => { if (done) return; done = true; inp.remove(); resolve(v); };
            inp.addEventListener('change', () => {
                const f = inp.files && inp.files[0];
                if (!f) return fin(null);
                this.fileToAvatar(f).then(fin).catch(e => { if (onError) onError(e && e.message); fin(null); });
            });
            inp.addEventListener('cancel', () => fin(null));
            inp.click();
        });
    },
    errorText: function(code) {
        const m = {
            type: 'Sadece PNG, JPEG, GIF veya WebP resim seçebilirsin',
            size: 'Resim en çok 10 MB olabilir',
            decode: 'Resim okunamadı',
            big: 'Resim küçültülemedi, başka bir resim dene'
        };
        return m[code] || m.decode;
    }
};
if (typeof window !== 'undefined') window.AvatarUtil = AvatarUtil;
if (typeof module !== 'undefined' && module.exports) module.exports = AvatarUtil;
