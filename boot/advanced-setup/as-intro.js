
(function () {
    'use strict';
    var root = document.getElementById('as-root');
    var intro = document.getElementById('as-intro');
    if (!intro || !root) return;

    var LANG = 'tr';
    try { var s = localStorage.getItem('berkeos_lang'); if (['tr', 'en', 'de', 'fr'].indexOf(s) >= 0) LANG = s; } catch (e) {  }
    var TXT = {
        tr: { lines: ['Çekirdek modülleri yükleniyor', 'Ayar kayıt defteri okunuyor', 'Güvenli taban doğrulanıyor', 'Donanım profili hazırlanıyor', 'Arayüz başlatılıyor'], skip: 'ATLAMAK İÇİN BİR TUŞA BAS', ready: 'HAZIR' },
        en: { lines: ['Loading core modules', 'Reading settings registry', 'Verifying safe baseline', 'Preparing hardware profile', 'Starting interface'], skip: 'PRESS ANY KEY TO SKIP', ready: 'READY' },
        de: { lines: ['Kernmodule werden geladen', 'Einstellungsregister wird gelesen', 'Sichere Basis wird geprüft', 'Hardwareprofil wird vorbereitet', 'Oberfläche wird gestartet'], skip: 'TASTE ZUM ÜBERSPRINGEN', ready: 'BEREIT' },
        fr: { lines: ['Chargement des modules noyau', 'Lecture du registre des paramètres', 'Vérification de la base sûre', 'Préparation du profil matériel', 'Démarrage de l’interface'], skip: 'APPUYEZ SUR UNE TOUCHE POUR PASSER', ready: 'PRÊT' }
    }[LANG];

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var DURATION = reduce ? 500 : 3400;

    root.classList.add('as-pre');
    intro.querySelector('.as-intro-skip').textContent = TXT.skip;
    var log = intro.querySelector('.as-intro-log');
    var fill = intro.querySelector('.as-intro-fill');
    var pct = intro.querySelector('.as-intro-pct');

    var done = false, timers = [], raf = 0;

    TXT.lines.forEach(function (text, i) {
        timers.push(setTimeout(function () {
            if (done) return;
            var prev = log.querySelector('.cur'); if (prev) prev.classList.remove('cur');
            var d = document.createElement('div'); d.className = 'cur';
            var b = document.createElement('b'); b.textContent = '✓';
            d.appendChild(b); d.appendChild(document.createTextNode(text + ' …'));
            log.appendChild(d);
        }, 250 + i * ((DURATION - 900) / TXT.lines.length)));
    });

    var t0 = performance.now();
    function tick(now) {
        if (done) return;
        var p = Math.min(1, (now - t0) / (DURATION - 450));
        var e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        fill.style.width = (e * 100).toFixed(1) + '%';
        pct.textContent = Math.round(e * 100) + '%';
        if (p < 1) raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);

    function finish() {
        if (done) return;
        done = true;
        timers.forEach(clearTimeout); cancelAnimationFrame(raf);
        document.removeEventListener('keydown', onKey, true);
        intro.removeEventListener('pointerdown', finish);
        fill.style.width = '100%'; pct.textContent = TXT.ready;
        intro.classList.add('out');
        root.classList.remove('as-pre'); root.classList.add('as-enter');
        setTimeout(function () {
            if (intro.parentNode) intro.parentNode.removeChild(intro);
            root.classList.remove('as-enter');
            var f = document.querySelector('.as-cat[aria-selected="true"]') || document.querySelector('.as-cat');
            if (f && f.focus) f.focus();
        }, 1100);
    }

    function onKey(e) {
        e.stopImmediatePropagation(); e.preventDefault();
        finish();
    }
    document.addEventListener('keydown', onKey, true);
    intro.addEventListener('pointerdown', finish);
    timers.push(setTimeout(finish, DURATION));
})();
