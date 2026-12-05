

        const I18N = {};
        const SUPPORTED_LANGS = ['tr', 'en', 'de', 'fr'];

        let currentLang = localStorage.getItem('berkeos_lang') || 'tr';
        if (!SUPPORTED_LANGS.includes(currentLang)) currentLang = 'tr';

        function _syncHtmlLang(l) { try { document.documentElement.lang = l; } catch (e) {  } }
        _syncHtmlLang(currentLang);

        const I18N_PATH = 'js/i18n/';

        const _i18nLoading = {};
        function loadI18nLang(lang) {
            if (I18N[lang]) return Promise.resolve();
            if (_i18nLoading[lang]) return _i18nLoading[lang];
            _i18nLoading[lang] = new Promise((resolve) => {
                const s = document.createElement('script');
                s.src = I18N_PATH + lang + '.js';
                s.onload = () => resolve();
                s.onerror = () => { delete _i18nLoading[lang]; s.remove(); resolve(); };
                document.head.appendChild(s);
            });
            return _i18nLoading[lang];
        }

        if (document.readyState === 'loading') {
            document.write('<script src="' + I18N_PATH + currentLang + '.js"><\/script>');
        } else {
            loadI18nLang(currentLang);
        }

        if (currentLang !== 'tr') {
            window.addEventListener('load', () => setTimeout(() => loadI18nLang('tr'), 3000), { once: true });
        }

        function t(key, fallback, vars) {
            let str = (I18N[currentLang] && I18N[currentLang][key])
                || (I18N.tr && I18N.tr[key])
                || fallback
                || key;
            if (vars) {
                Object.keys(vars).forEach(k => {
                    str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), () => String(vars[k]));
                });
            }
            return str;
        }

        function getCurrentLang() {
            return currentLang;
        }

        function setLanguage(lang) {
            if (!SUPPORTED_LANGS.includes(lang)) return;
            localStorage.setItem('berkeos_lang', lang);
            location.reload();
        }

        function setLanguagePreview(lang) {
            if (!SUPPORTED_LANGS.includes(lang)) return;
            const apply = () => { currentLang = lang; _syncHtmlLang(lang); applyI18nToDOM(); };
            if (I18N[lang]) apply();
            else loadI18nLang(lang).then(apply);
        }
        window.setLanguagePreview = setLanguagePreview;

        function applyI18nToDOM() {
            document.querySelectorAll('[data-i18n]').forEach(el => {
                el.textContent = t(el.dataset.i18n);
            });
            document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
                el.placeholder = t(el.dataset.i18nPlaceholder);
            });
            document.querySelectorAll('[data-i18n-title]').forEach(el => {
                el.title = t(el.dataset.i18nTitle);
            });
        }

        window.t = t;
        function tl(key, vars) { return t(key, null, vars); }
        window.tl = tl;
        window.appLocale = function () { return ({ tr: 'tr-TR', en: 'en-US', de: 'de-DE', fr: 'fr-FR' })[currentLang] || 'tr-TR'; };
        window.getCurrentLang = getCurrentLang;
        window.setLanguage = setLanguage;
        window.applyI18nToDOM = applyI18nToDOM;
        window.SUPPORTED_LANGS = SUPPORTED_LANGS;

        function getCurrentLocale() {
            const map = { tr: 'tr-TR', en: 'en-US', de: 'de-DE', fr: 'fr-FR' };
            return map[currentLang] || 'tr-TR';
        }
        window.getCurrentLocale = getCurrentLocale;
