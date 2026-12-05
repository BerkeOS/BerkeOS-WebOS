
(function (root) {
    'use strict';

    var SRC = '';
    try { SRC = (document.currentScript && document.currentScript.src) || ''; } catch (e) {  }
    function logoUrl() {
        try { return new URL('../../assets/icons/logo-blue.webp', SRC).href; } catch (e) { return 'assets/icons/logo-blue.webp'; }
    }

    var STYLES = ['classic', 'neon'];
    var NEON_MS = 4200;

    var STEPS = [
        [0,  'boot.neon.1', 'Çekirdek başlatılıyor'],
        [22, 'boot.neon.2', 'Sürücüler yükleniyor'],
        [48, 'boot.neon.3', 'Dosya sistemi bağlanıyor'],
        [72, 'boot.neon.4', 'Arayüz hazırlanıyor'],
        [93, 'boot.neon.5', 'Hazır']
    ];

    function tr(key, fb) {
        try {
            var v = root.ASI18n && root.ASI18n.t ? root.ASI18n.t(key) : null;
            return (v && v !== key) ? v : fb;
        } catch (e) { return fb; }
    }

    function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

    function build(host) {
        var el = document.createElement('div');
        el.className = 'bn-root';
        var letters = 'BERKEOS'.split('').map(function (ch, i) {
            return '<span style="--i:' + i + '">' + ch + '</span>';
        }).join('');
        el.innerHTML =
            '<div class="bn-bg"></div>' +
            '<div class="bn-grid"></div>' +
            '<div class="bn-particles"></div>' +
            '<div class="bn-center">' +
                '<span class="bn-orbit o1"><i></i></span>' +
                '<span class="bn-orbit o2"><i></i></span>' +
                '<span class="bn-orbit o3"><i></i></span>' +
                '<span class="bn-flash"></span><span class="bn-flash f2"></span>' +
                '<img class="bn-logo" alt="BerkeOS" src="' + esc(logoUrl()) + '">' +
            '</div>' +
            '<div class="bn-title" aria-label="BerkeOS">' + letters + '</div>' +
            '<div class="bn-sub">v7 ULTIMATE</div>' +
            '<div class="bn-meta"><span class="bn-msg"></span><span class="bn-pct">0%</span></div>' +
            '<div class="bn-bar"><div class="bn-fill"></div></div>' +
            '<div class="bn-scan"></div>';

        var pc = el.querySelector('.bn-particles');
        for (var i = 0; i < 26; i++) {
            var p = document.createElement('i');
            var size = 2 + Math.random() * 3;
            p.style.cssText = 'left:' + (Math.random() * 100).toFixed(1) + '%;width:' + size.toFixed(1) + 'px;height:' + size.toFixed(1) +
                'px;animation-duration:' + (3 + Math.random() * 4).toFixed(2) + 's;animation-delay:-' + (Math.random() * 6).toFixed(2) + 's;opacity:' + (0.35 + Math.random() * 0.5).toFixed(2);
            if (i % 3 === 0) p.className = 'v';
            pc.appendChild(p);
        }
        host.appendChild(el);
        return el;
    }

    var BootAnim = {
        STYLES: STYLES,
        NEON_MS: NEON_MS,
        isValid: function (s) { return STYLES.indexOf(s) >= 0; },

        mount: function (stage, style, opts) {
            if (style !== 'neon' || !stage) return null;
            var dur = (opts && opts.duration) || NEON_MS;
            stage.classList.add('bf-neon');
            var el = build(stage);
            var fill = el.querySelector('.bn-fill'), pct = el.querySelector('.bn-pct'), msg = el.querySelector('.bn-msg');
            var t0 = (root.performance && performance.now) ? performance.now() : Date.now();
            var raf = 0, step = -1, dead = false, outTimer = 0;

            function now() { return (root.performance && performance.now) ? performance.now() : Date.now(); }
            function tick() {
                if (dead) return;
                var p = Math.min(1, (now() - t0) / dur);
                var eased = Math.pow(p, 0.82);
                var v = Math.round(eased * 100);
                fill.style.transform = 'scaleX(' + eased.toFixed(4) + ')';
                pct.textContent = v + '%';
                var s = 0;
                for (var i = 0; i < STEPS.length; i++) if (v >= STEPS[i][0]) s = i;
                if (s !== step) { step = s; msg.textContent = tr(STEPS[s][1], STEPS[s][2]); }
                if (p >= 1) return;
                raf = root.requestAnimationFrame(tick);
            }
            tick();
            outTimer = setTimeout(function () { if (!dead) el.classList.add('bn-out'); }, Math.max(0, dur - 350));

            return {
                duration: dur,
                destroy: function () {
                    dead = true;
                    if (raf) root.cancelAnimationFrame(raf);
                    clearTimeout(outTimer);
                    if (el.parentNode) el.parentNode.removeChild(el);
                    stage.classList.remove('bf-neon');
                }
            };
        },

        preview: function () {
            if (document.getElementById('bn-preview')) return;
            var ov = document.createElement('div');
            ov.id = 'bn-preview'; ov.className = 'bn-preview';
            var hint = document.createElement('div');
            hint.className = 'bn-preview-hint';
            hint.textContent = tr('boot.neon.hint', 'Kapatmak için tıkla veya Esc');
            document.body.appendChild(ov);
            var h = BootAnim.mount(ov, 'neon');
            ov.appendChild(hint);
            var closed = false;
            function close() {
                if (closed) return; closed = true;
                document.removeEventListener('keydown', onKey, true);
                clearTimeout(timer);
                if (h) h.destroy();
                if (ov.parentNode) ov.parentNode.removeChild(ov);
            }
            function onKey(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } }
            ov.addEventListener('click', close);
            document.addEventListener('keydown', onKey, true);
            var timer = setTimeout(close, NEON_MS + 600);
        }
    };

    root.BootAnim = BootAnim;
    if (typeof module !== 'undefined' && module.exports) module.exports = BootAnim;
})(typeof window !== 'undefined' ? window : globalThis);
