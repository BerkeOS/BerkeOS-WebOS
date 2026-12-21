
const LockCover = {
    KEY_ON: 'berkeos_lockcover',
    KEY_SRC: 'berkeos_lockcover_src',
    CACHE: 'berkeos_lockcover_cache',
    TIMEOUT_MS: 8000,
    HIST_KEY: 'berkeos_lockcover_hist',
    HIST_CACHE: 'berkeos-lockcover-photos-v1',
    HIST_MAX: 10,
    CAT_KEY: 'berkeos_wiki_cat',
    CATS: {
        nature: [2, 3, 10, 14, 15, 18, 22, 23, 26, 27, 28, 30, 31, 35, 36, 37, 38, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 71, 80, 81, 87, 88, 89, 97, 99, 100, 101, 102, 105, 111, 112, 113, 117, 118, 119, 120, 121, 122, 123, 124, 125, 126, 127, 128, 129, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140, 141, 142, 143, 144, 145, 146],
        historic: [1, 4, 5, 6, 7, 8, 9, 11, 12, 13, 16, 17, 24, 25, 33, 34, 62, 63, 64, 65, 69, 70, 73, 74, 76, 77, 78, 79, 82, 83, 84, 86, 90, 91, 96, 98, 103, 104, 107, 116, 147, 148, 149, 150, 151, 152, 153, 154, 155, 156, 157, 158, 159, 160, 161, 162, 163, 164, 165, 166, 167, 168, 169, 170, 171, 172, 173, 174, 175, 176, 177, 178, 179, 180, 181, 182, 183, 184, 185, 186, 187, 188, 189, 190, 191, 192, 193, 194, 195, 196, 197, 198, 199, 200, 201, 202],
        city: [0, 19, 20, 21, 29, 32, 39, 61, 66, 67, 68, 72, 75, 85, 92, 93, 94, 95, 106, 108, 109, 110, 114, 115, 203, 204, 205, 206, 207, 208, 209, 210, 211, 212, 213, 214, 215, 216],
        turkey: [1, 2, 3, 4, 5, 6, 7, 8, 39, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 197, 198, 199, 200, 201, 202]
    },
    getCat: function () { try { const c = localStorage.getItem(this.CAT_KEY) || 'all'; return (c === 'all' || this.CATS[c]) ? c : 'all'; } catch (e) { return 'all'; } },
    setCat: function (c) {
        try { if (c && c !== 'all' && this.CATS[c]) localStorage.setItem(this.CAT_KEY, c); else localStorage.removeItem(this.CAT_KEY); } catch (e) {}
        try { localStorage.removeItem(this.CACHE); } catch (e) {}
        this._pre = null;
    },
    _pool: function () {
        const c = this.getCat();
        if (c === 'all') return this.PLACES.map((_, i) => i);
        const p = this.CATS[c].filter(i => i < this.PLACES.length);
        return p.length ? p : this.PLACES.map((_, i) => i);
    },
    pendingPage: null,

    PLACES: [
        ['Eiffel_Tower', 'Eyfel_Kulesi'], ['Hagia_Sophia', 'Ayasofya'], ['Cappadocia', 'Kapadokya'],
        ['Pamukkale', 'Pamukkale'], ['Mount_Nemrut', 'Nemrut_Dağı'], ['Sümela_Monastery', 'Sümela_Manastırı'],
        ['Ephesus', 'Efes'], ['Sultan_Ahmed_Mosque', 'Sultanahmet_Camii'], ['Galata_Tower', 'Galata_Kulesi'],
        ['Machu_Picchu', 'Machu_Picchu'], ['Grand_Canyon', 'Büyük_Kanyon'], ['Taj_Mahal', 'Tac_Mahal'],
        ['Great_Wall_of_China', 'Çin_Seddi'], ['Colosseum', 'Kolezyum'], ['Gullfoss', 'Gullfoss'],
        ['Mount_Fuji', 'Fuji_Dağı'], ['Petra', 'Petra'], ['Giza_pyramid_complex', 'Giza_Piramitleri'],
        ['Niagara_Falls', 'Niagara_Şelalesi'], ['Sydney_Opera_House', 'Sidney_Opera_Binası'],
        ['Golden_Gate_Bridge', 'Golden_Gate_Köprüsü'], ['Venice', 'Venedik'], ['Matterhorn', 'Matterhorn'],
        ['Yosemite_National_Park', 'Yosemite_Millî_Parkı'], ['Angkor_Wat', 'Angkor_Wat'],
        ['Neuschwanstein_Castle', 'Neuschwanstein_Şatosu'], ['Plitvice_Lakes_National_Park', 'Plitvice_Gölleri_Millî_Parkı'],
        ['Iguazu_Falls', 'Iguazu_Şelaleleri'], ['Uluru', 'Uluru'], ['Cinque_Terre', 'Cinque_Terre'],
        ['Dolomites', 'Dolomitler'], ['Ha_Long_Bay', 'Ha_Long_Körfezi'], ['Burj_Khalifa', 'Burj_Halife'],
        ['Mont-Saint-Michel', 'Mont-Saint-Michel'], ['Acropolis_of_Athens', 'Atina_Akropolü'],
        ['Lake_Bled', 'Bled_Gölü'], ['Zhangjiajie_National_Forest_Park', 'Zhangjiajie_Millî_Ormanı'],
        ['Table_Mountain', 'Masa_Dağı'], ['Banff_National_Park', 'Banff_Millî_Parkı'],
        ['Bosphorus', 'İstanbul_Boğazı'],
        ['Mount_Everest', 'Everest_Dağı'],
        ['Victoria_Falls', 'Victoria_Şelalesi'],
        ['Serengeti_National_Park', 'Serengeti_Millî_Parkı'],
        ['Great_Barrier_Reef', 'Büyük_Set_Resifi'],
        ['Maldives', 'Maldivler'],
        ['Bora_Bora', 'Bora_Bora'],
        ['Torres_del_Paine_National_Park', 'Torres_del_Paine_Millî_Parkı'],
        ['Patagonia', 'Patagonya'],
        ['Salar_de_Uyuni', 'Uyuni_Tuz_Gölü'],
        ['Lake_Tahoe', 'Tahoe_Gölü'],
        ['Zion_National_Park', 'Zion_Millî_Parkı'],
        ['Antelope_Canyon', 'Antelope_Kanyonu'],
        ['Monument_Valley', 'Monument_Valley'],
        ['Yellowstone_National_Park', 'Yellowstone_Millî_Parkı'],
        ['Arches_National_Park', 'Arches_Millî_Parkı'],
        ['Bryce_Canyon_National_Park', 'Bryce_Canyon_Millî_Parkı'],
        ['Lake_Geneva', 'Cenevre_Gölü'],
        ['Jungfrau', 'Jungfrau'],
        ['Lake_Garda', 'Garda_Gölü'],
        ['Lake_Como', 'Como_Gölü'],
        ['Amalfi_Coast', 'Amalfi_Kıyısı'],
        ['Florence', 'Floransa'],
        ['Leaning_Tower_of_Pisa', 'Pisa_Kulesi'],
        ['Trevi_Fountain', 'Trevi_Çeşmesi'],
        ['Sagrada_Família', 'Sagrada_Família'],
        ['Alhambra', 'Elhamra'],
        ['Park_Güell', 'Park_Güell'],
        ['Big_Ben', 'Big_Ben'],
        ['Tower_Bridge', 'Tower_Bridge'],
        ['Stonehenge', 'Stonehenge'],
        ['Edinburgh_Castle', 'Edinburgh_Kalesi'],
        ['Cliffs_of_Moher', 'Moher_Kayalıkları'],
        ['Brandenburg_Gate', 'Brandenburg_Kapısı'],
        ['Prague_Castle', 'Prag_Kalesi'],
        ['Charles_Bridge', 'Karl_Köprüsü'],
        ['Hallstatt', 'Hallstatt'],
        ['Schönbrunn_Palace', 'Schönbrunn_Sarayı'],
        ['Palace_of_Versailles', 'Versay_Sarayı'],
        ['Louvre', 'Louvre_Müzesi'],
        ['Moscow_Kremlin', 'Moskova_Kremlini'],
        ['Lofoten', 'Lofoten'],
        ['Geirangerfjord', 'Geirangerfjord'],
        ['Topkapı_Palace', 'Topkapı_Sarayı'],
        ['Süleymaniye_Mosque', 'Süleymaniye_Camii'],
        ["Maiden's_Tower", 'Kız_Kulesi'],
        ['Antalya', 'Antalya'],
        ['Bodrum_Castle', 'Bodrum_Kalesi'],
        ['Mount_Ararat', 'Ağrı_Dağı'],
        ['Lake_Van', 'Van_Gölü'],
        ['Ölüdeniz', 'Ölüdeniz'],
        ['Troy', 'Truva'],
        ['Pergamon', 'Bergama'],
        ['Mardin', 'Mardin'],
        ['Safranbolu', 'Safranbolu'],
        ['Burj_Al_Arab', 'Burj_Al_Arab'],
        ['Sheikh_Zayed_Mosque', 'Şeyh_Zayed_Camii'],
        ['Forbidden_City', 'Yasak_Şehir'],
        ['Mount_Kilimanjaro', 'Kilimanjaro'],
        ['Christ_the_Redeemer_(statue)', 'Kurtarıcı_İsa_Heykeli'],
        ['Lake_Titicaca', 'Titicaca_Gölü'],
        ['Easter_Island', 'Paskalya_Adası'],
        ['Galápagos_Islands', 'Galápagos_Adaları'],
        ['Milford_Sound', 'Milford_Sound'],
        ['Bagan', 'Bagan'],
        ['Borobudur', 'Borobudur'],
        ['Bali', 'Bali'],
        ['Kyoto', 'Kyoto'],
        ['Fushimi_Inari-taisha', 'Fushimi_Inari_Tapınağı'],
        ['Gardens_by_the_Bay', 'Gardens_by_the_Bay'],
        ['Marina_Bay_Sands', 'Marina_Bay_Sands'],
        ['Petronas_Towers', 'Petronas_Kuleleri'],
        ['Lake_Baikal', 'Baykal_Gölü'],
        ['Dead_Sea', 'Lût_Gölü'],
        ['Wadi_Rum', 'Wadi_Rum'],
        ['Marrakesh', 'Marakeş'],
        ['Chefchaouen', 'Chefchaouen'],
        ['Abu_Simbel_temples', 'Ebu_Simbel'],
        ['Moraine_Lake', 'Moraine_Gölü'],
        ['Preikestolen', 'Preikestolen'],
        ['Trolltunga', 'Trolltunga'],
        ['Skógafoss', 'Skógafoss'],
        ['Jökulsárlón', 'Jökulsárlón'],
        ['Aoraki_/_Mount_Cook', 'Aoraki_Dağı'],
        ['Angel_Falls', 'Angel_Şelalesi'],
        ['Lençóis_Maranhenses_National_Park', 'Lençóis_Maranhenses_Millî_Parkı'],
        ['Perito_Moreno_Glacier', 'Perito_Moreno_Buzulu'],
        ['Denali', 'Denali'],
        ['Mount_Rainier', 'Rainier_Dağı'],
        ['Crater_Lake', 'Crater_Gölü'],
        ['Horseshoe_Bend', 'Horseshoe_Bend'],
        ['Nā_Pali_Coast_State_Wilderness_Park', 'Nā_Pali_Kıyısı'],
        ['Jiuzhaigou_Valley', 'Jiuzhaigou_Vadisi'],
        ['Mount_Bromo', 'Bromo_Dağı'],
        ['Phong_Nha-Kẻ_Bàng_National_Park', 'Phong_Nha-Kẻ_Bàng_Millî_Parkı'],
        ['Lake_Tekapo', 'Tekapo_Gölü'],
        ['Twelve_Apostles_(Victoria)', 'On_İki_Havari_(Victoria)'],
        ['Mount_Etna', 'Etna_Yanardağı'],
        ['Mount_Vesuvius', 'Vezüv'],
        ['Krka_National_Park', 'Krka_Millî_Parkı'],
        ["Giant's_Causeway", "Giant's_Causeway"],
        ['Ben_Nevis', 'Ben_Nevis'],
        ['White_Cliffs_of_Dover', 'Dover_Beyaz_Kayalıkları'],
        ['Étretat', 'Étretat'],
        ['Verdon_Gorge', 'Verdon_Kanyonu'],
        ['Mont_Blanc', 'Mont_Blanc'],
        ['Aletsch_Glacier', 'Aletsch_Buzulu'],
        ['Königssee', 'Königssee'],
        ['Chichen_Itza', 'Chichén_Itzá'],
        ['Teotihuacan', 'Teotihuacan'],
        ['Tikal', 'Tikal'],
        ['Palenque', 'Palenque'],
        ['Ollantaytambo', 'Ollantaytambo'],
        ['Persepolis', 'Persepolis'],
        ['Naqsh-e_Jahan_Square', 'Nakş-ı_Cihan_Meydanı'],
        ['Baalbek', 'Baalbek'],
        ['Jerash', 'Jerash'],
        ['Karnak', 'Karnak_Tapınağı'],
        ['Valley_of_the_Kings', 'Krallar_Vadisi'],
        ['Great_Sphinx_of_Giza', 'Giza_Büyük_Sfenksi'],
        ['Hassan_II_Mosque', 'II._Hasan_Camii'],
        ['Aït_Benhaddou', 'Ait_Ben_Haddou'],
        ['Lalibela', 'Lalibela'],
        ['Ayutthaya_Historical_Park', 'Ayutthaya_Tarihî_Parkı'],
        ['Shwedagon_Pagoda', 'Shwedagon_Pagodası'],
        ['Khajuraho_Group_of_Monuments', 'Khajuraho_Tapınakları'],
        ['Red_Fort', 'Kızıl_Kale'],
        ['Amer_Fort', 'Amber_Kalesi'],
        ['Golden_Temple', 'Altın_Tapınak'],
        ['Sigiriya', 'Sigiriya'],
        ['Terracotta_Army', 'Terrakota_Ordusu'],
        ['Temple_of_Heaven', 'Cennet_Tapınağı'],
        ['Summer_Palace', 'Yaz_Sarayı'],
        ['Mogao_Caves', 'Mogao_Mağaraları'],
        ['Himeji_Castle', 'Himeji_Kalesi'],
        ['Itsukushima_Shrine', 'Itsukushima_Tapınağı'],
        ['Pantheon,_Rome', 'Pantheon'],
        ['Roman_Forum', 'Roma_Forumu'],
        ['Pompeii', 'Pompeii'],
        ['Pont_du_Gard', 'Pont_du_Gard'],
        ['Arc_de_Triomphe', 'Zafer_Takı_(Paris)'],
        ['Notre-Dame_de_Paris', 'Notre-Dame_Katedrali'],
        ['Cologne_Cathedral', 'Köln_Katedrali'],
        ['Alcázar_of_Seville', 'Sevilla_Alkazarı'],
        ['Mosque–Cathedral_of_Córdoba', 'Kurtuba_Camii'],
        ['Aqueduct_of_Segovia', 'Segovia_Su_Kemeri'],
        ['Belém_Tower', 'Belém_Kulesi'],
        ['Jerónimos_Monastery', 'Jerónimos_Manastırı'],
        ['Pena_Palace', 'Pena_Ulusal_Sarayı'],
        ['Bran_Castle', 'Bran_Şatosu'],
        ['Peleș_Castle', 'Peleș_Şatosu'],
        ["Saint_Basil's_Cathedral", 'Aziz_Vasil_Katedrali'],
        ['Buda_Castle', 'Buda_Kalesi'],
        ['Hungarian_Parliament_Building', 'Macaristan_Parlamento_Binası'],
        ['Stari_Most', 'Mostar_Köprüsü'],
        ['Delphi', 'Delfi'],
        ['Knossos', 'Knossos'],
        ['Mycenae', 'Miken'],
        ['Aspendos', 'Aspendos'],
        ['Göbekli_Tepe', 'Göbekli_Tepe'],
        ['Selimiye_Mosque,_Edirne', 'Selimiye_Camii'],
        ['Dolmabahçe_Palace', 'Dolmabahçe_Sarayı'],
        ['Basilica_Cistern', 'Yerebatan_Sarnıcı'],
        ['İshak_Pasha_Palace', 'İshak_Paşa_Sarayı'],
        ['Mount_Rushmore', 'Rushmore_Dağı'],
        ['Statue_of_Liberty', 'Özgürlük_Heykeli'],
        ['Empire_State_Building', 'Empire_State_Binası'],
        ['Brooklyn_Bridge', 'Brooklyn_Köprüsü'],
        ['Taipei_101', 'Taipei_101'],
        ['Tokyo_Skytree', 'Tokyo_Skytree'],
        ['Space_Needle', 'Space_Needle'],
        ['CN_Tower', 'CN_Kulesi'],
        ['Cloud_Gate', 'Cloud_Gate'],
        ['Guggenheim_Museum_Bilbao', 'Guggenheim_Müzesi_Bilbao'],
        ['Atomium', 'Atomium'],
        ['Hallgrímskirkja', 'Hallgrímskirkja'],
        ['Casa_Batlló', 'Casa_Batlló'],
        ['Dom_Luís_I_Bridge', 'Dom_Luís_I_Köprüsü']
    ],

    isOn: function () { try { return localStorage.getItem(this.KEY_ON) !== 'off'; } catch (e) { return true; } },
    setOn: function (on) { try { if (on) localStorage.removeItem(this.KEY_ON); else localStorage.setItem(this.KEY_ON, 'off'); } catch (e) {} },
    getSrc: function () { try { return localStorage.getItem(this.KEY_SRC) === 'wallpaper' ? 'wallpaper' : 'landmarks'; } catch (e) { return 'landmarks'; } },
    setSrc: function (v) { try { localStorage.setItem(this.KEY_SRC, v === 'wallpaper' ? 'wallpaper' : 'landmarks'); } catch (e) {} },

    _lang: function () {
        let l = 'tr';
        try { l = (typeof getCurrentLang === 'function' ? getCurrentLang() : localStorage.getItem('berkeos_lang')) || 'tr'; } catch (e) {}
        return /^(tr|en|de|fr)$/.test(l) ? l : 'en';
    },
    _locale: function () { try { return (typeof getCurrentLocale === 'function') ? getCurrentLocale() : undefined; } catch (e) { return undefined; } },
    _blocked: function (id) { try { return typeof Firewall !== 'undefined' && Firewall.isBlocked && Firewall.isBlocked(id); } catch (e) { return false; } },
    _today: function () { return new Date().toISOString().slice(0, 10); },
    _esc: function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); },

    _json: async function (url) {
        const ctl = new AbortController();
        const to = setTimeout(() => ctl.abort(), this.TIMEOUT_MS);
        try {
            const r = await fetch(url, { signal: ctl.signal, headers: { 'Accept': 'application/json' } });
            if (!r.ok) throw new Error('http ' + r.status);
            return await r.json();
        } finally { clearTimeout(to); }
    },

    _pickImage: function (sum) {
        const o = sum && (sum.originalimage || sum.thumbnail);
        if (!o || !o.source) return null;
        let u; try { u = new URL(o.source); } catch (e) { return null; }
        if (!/^(upload|thumb)\.wikimedia\.org$/i.test(u.hostname)) return null;
        const m = u.pathname.match(/^\/wikipedia\/([a-z]+)\/(?:thumb\/)?([0-9a-f]\/[0-9a-f]{2}\/([^\/]+))/i);
        if (!m || !/\.(jpe?g|png|webp)$/i.test(m[3])) return null;
        if (/(^|[_\W])(map|maps|locator|location|flag|coat[_ ]of[_ ]arms|diagram|logo|icon|blank|topographic|satellite)([_\W]|$)/i.test(decodeURIComponent(m[3]))) return null;
        return [1920, 1280, 960].map(w => `https://upload.wikimedia.org/wikipedia/${m[1]}/thumb/${m[2]}/${w}px-${m[3]}`);
    },

    _probe: function (url) {
        return new Promise(res => {
            const im = new Image(), t = setTimeout(() => res({ ok: false }), this.TIMEOUT_MS);
            im.referrerPolicy = 'no-referrer';
            im.onload = () => { clearTimeout(t); res({ ok: true, w: im.naturalWidth, h: im.naturalHeight }); };
            im.onerror = () => { clearTimeout(t); res({ ok: false }); };
            im.src = url;
        });
    },

    _firstGood: async function (cands) {
        for (const url of cands) {
            const r = await this._probe(url);
            if (!r.ok) { console.warn('[LockCover] yüklenemedi:', url); continue; }
            if (r.w >= 900 && r.w / r.h >= 1.3) return url;
            return null;
        }
        return null;
    },

    _firstSentence: function (txt) {
        if (!txt) return '';
        let s = String(txt).replace(/\s*\([^)]*\)/g, '').trim();
        const m = s.match(/^.{20,220}?[.!?](\s|$)/);
        s = m ? m[0].trim() : s.slice(0, 160);
        return s.length > 220 ? s.slice(0, 217) + '…' : s;
    },

    _loadLandmark: async function () {
        const lang = this._lang();
        if (this._blocked('lockcover')) return null;
        if (navigator.onLine === false) return null;

        let last = -1; try { last = parseInt(localStorage.getItem('berkeos_lockcover_last') || '-1', 10); } catch (e) {}
        const SEEN_KEY = 'berkeos_lockcover_seen';
        let seen = []; try { const a = JSON.parse(localStorage.getItem(SEEN_KEY) || '[]'); if (Array.isArray(a)) seen = a; } catch (e) {}
        const pool = this._pool();
        let fresh = pool.filter(i => seen.indexOf(i) < 0);
        if (!fresh.length) {
            seen = seen.filter(i => pool.indexOf(i) < 0);
            fresh = pool.slice();
        }
        for (let k = fresh.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); const t = fresh[k]; fresh[k] = fresh[j]; fresh[j] = t; }
        const order = fresh;
        if (order.length > 1 && order[0] === last) order.push(order.shift());
        const markSeen = (i) => { if (seen.indexOf(i) < 0) seen.push(i); try { localStorage.setItem(SEEN_KEY, JSON.stringify(seen)); } catch (e) {} };
        for (let i = 0; i < Math.min(8, order.length); i++) {
            const idx = order[i];
            try { localStorage.setItem('berkeos_lockcover_last', String(idx)); } catch (e) {}
            markSeen(idx);
            const [en, tr] = this.PLACES[idx];
            try {
                const base = await this._json('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(en));
                const cands = this._pickImage(base);
                if (!cands) continue;
                const url = await this._firstGood(cands);
                if (!url) continue;
                let txt = base;
                if (lang === 'tr') {
                    try { txt = await this._json('https://tr.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(tr)); }
                    catch (e) {
                        txt = base;
                        try {
                            const ll = await this._json('https://en.wikipedia.org/w/api.php?action=query&prop=langlinks&lllang=tr&redirects=1&format=json&origin=*&titles=' + encodeURIComponent(en));
                            const pg = ll && ll.query && ll.query.pages && Object.values(ll.query.pages)[0];
                            const trT = pg && pg.langlinks && pg.langlinks[0] && (pg.langlinks[0]['*'] || pg.langlinks[0].title);
                            if (trT) txt = await this._json('https://tr.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(trT.replace(/ /g, '_')));
                        } catch (e2) { txt = base; }
                    }
                }
                const data = {
                    date: this._today(), lang, url,
                    title: (txt && txt.title) || base.title || '',
                    desc: (txt && txt.description) || base.description || '',
                    fact: this._firstSentence((txt && txt.extract) || base.extract || ''),
                    page: this._pageUrl(txt, base, lang, en, tr)
                };
                try { localStorage.setItem(this.CACHE, JSON.stringify(data)); } catch (e) {}
                this._remember(data);
                return data;
            } catch (e) {  }
        }
        return null;
    },

    _pageUrl: function (txt, base, lang, en, tr) {
        const pick = o => o && o.content_urls && o.content_urls.desktop && o.content_urls.desktop.page;
        const u = pick(txt) || pick(base);
        if (u && /^https:\/\/[a-z-]+\.wikipedia\.org\//i.test(u)) return u;
        return 'https://' + (lang === 'tr' ? 'tr' : 'en') + '.wikipedia.org/wiki/' + encodeURIComponent(lang === 'tr' ? tr : en);
    },

    _hist: function () {
        try { const a = JSON.parse(localStorage.getItem(this.HIST_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
    },

    _remember: async function (d) {
        try {
            if (!d || !d.url || typeof caches === 'undefined') return;
            const r = await fetch(d.url, { referrerPolicy: 'no-referrer' });
            if (!r.ok) return;
            const cache = await caches.open(this.HIST_CACHE);
            await cache.put(d.url, r);
            let list = this._hist().filter(x => x && x.url !== d.url);
            list.unshift({ url: d.url, lang: d.lang, title: d.title, desc: d.desc, fact: d.fact, page: d.page, ts: Date.now() });
            const drop = list.slice(this.HIST_MAX);
            list = list.slice(0, this.HIST_MAX);
            for (const x of drop) { try { await cache.delete(x.url); } catch (e) {} }
            try { localStorage.setItem(this.HIST_KEY, JSON.stringify(list)); } catch (e) {}
        } catch (e) {  }
    },

    _loadOffline: async function () {
        try {
            if (typeof caches === 'undefined') return null;
            const cache = await caches.open(this.HIST_CACHE);
            let list = this._hist();
            let last = ''; try { last = localStorage.getItem('berkeos_lockcover_last_hist') || ''; } catch (e) {}
            if (list.length > 1) list = list.filter(x => x.url !== last);
            for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
            for (const x of list) {
                const r = await cache.match(x.url);
                if (!r) continue;
                const blob = await r.blob();
                if (this._blobUrl) { try { URL.revokeObjectURL(this._blobUrl); } catch (e) {} }
                this._blobUrl = URL.createObjectURL(blob);
                try { localStorage.setItem('berkeos_lockcover_last_hist', x.url); } catch (e) {}
                return Object.assign({}, x, { blobUrl: this._blobUrl });
            }
        } catch (e) {}
        return null;
    },
    _blobUrl: null,

    _thumbs: [],
    getHistory: async function () {
        const out = [];
        try {
            this._thumbs.forEach(u => { try { URL.revokeObjectURL(u); } catch (e) {} });
            this._thumbs = [];
            if (typeof caches === 'undefined') return out;
            const cache = await caches.open(this.HIST_CACHE);
            for (const x of this._hist()) {
                const r = await cache.match(x.url);
                if (!r) continue;
                const u = URL.createObjectURL(await r.blob());
                this._thumbs.push(u);
                out.push(Object.assign({}, x, { thumb: u }));
            }
        } catch (e) {}
        return out;
    },

    runPending: function () {
        const u = this.pendingPage; this.pendingPage = null;
        if (u) setTimeout(() => this.openPage(u), 1800);
    },
    openPage: function (url) {
        if (!/^https:\/\/[a-z-]+\.wikipedia\.org\//i.test(String(url || ''))) return;
        try { if (typeof openApp === 'function') openApp('browser'); } catch (e) {}
        let n = 0;
        const iv = setInterval(() => {
            n++;
            if (document.querySelector('.window[data-app="browser"]') && typeof goToSite === 'function') {
                clearInterval(iv);
                setTimeout(() => { try { goToSite(url); } catch (e) { try { window.open(url, '_blank', 'noopener'); } catch (e2) {} } }, 300);
            } else if (n > 30) { clearInterval(iv); try { window.open(url, '_blank', 'noopener'); } catch (e) {} }
        }, 200);
    },

    _wallpaperUrl: function () {
        try {
            const prefix = (typeof SystemUsers !== 'undefined') ? SystemUsers.prefix() : '';
            return localStorage.getItem(prefix + 'berkeos_wallpaper_url') || '';
        } catch (e) { return ''; }
    },

    _wxIcon: function (code, isDay) {
        const a = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
        const cloud = '<path d="M7 18a4 4 0 0 1-.6-7.95A5.5 5.5 0 0 1 17 9a4.5 4.5 0 0 1 .5 9z"/>';
        if (code === 0 || code === 1) return isDay
            ? `<svg ${a}><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>`
            : `<svg ${a}><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>`;
        if (code === 2 || code === 3) return `<svg ${a}>${cloud}</svg>`;
        if (code === 45 || code === 48) return `<svg ${a}><path d="M4 8h16M3 12h18M5 16h14M8 20h8"/></svg>`;
        if (code >= 71 && code <= 77 || code === 85 || code === 86) return `<svg ${a}>${cloud}<path d="M9 21h.01M13 21h.01M17 21h.01"/></svg>`;
        if (code >= 95) return `<svg ${a}>${cloud}<path d="m12 14-2 4h4l-2 4"/></svg>`;
        return `<svg ${a}>${cloud}<path d="M8 21l1-2M12 21l1-2M16 21l1-2"/></svg>`;
    },
    _wxText: function (code) {
        if (code === 0) return tl('l.lock_cover.clear');
        if (code === 1) return tl('l.lock_cover.mostly_clear');
        if (code === 2) return tl('l.lock_cover.partly_cloudy');
        if (code === 3) return tl('l.lock_cover.cloudy');
        if (code === 45 || code === 48) return tl('l.lock_cover.foggy');
        if (code >= 51 && code <= 67 || code >= 80 && code <= 82) return tl('l.lock_cover.rainy');
        if (code >= 71 && code <= 77 || code === 85 || code === 86) return tl('l.lock_cover.snowy');
        if (code >= 95) return tl('l.lock_cover.thunderstorm');
        return tl('l.lock_cover.weather');
    },
    _loadWeather: async function () {
        if (this._blocked('weather')) return null;
        let place = null;
        try {
            const st = (typeof LiteStore !== 'undefined') ? LiteStore.get('lite3_weather', null) : JSON.parse(localStorage.getItem('lite3_weather') || 'null');
            if (st && st.places && st.places.length) place = st.places[Math.min(st.sel || 0, st.places.length - 1)];
        } catch (e) {}
        if (!place) {
            try {
                const ip = await this._json('https://ipwho.is/');
                if (ip && ip.success !== false && ip.latitude != null) place = { name: ip.city || ip.region || '', lat: ip.latitude, lon: ip.longitude };
            } catch (e) {}
        }
        if (!place) return null;
        const j = await this._json(`https://api.open-meteo.com/v1/forecast?latitude=${place.lat}&longitude=${place.lon}&current=temperature_2m,weather_code,is_day&timezone=auto`);
        const c = j && j.current;
        if (!c) return null;
        return { name: place.name, temp: Math.round(c.temperature_2m), code: c.weather_code, isDay: c.is_day !== 0 };
    },

    _paintClock: function () {
        const t = document.getElementById('lc-time'), d = document.getElementById('lc-date');
        if (!t || !d) return;
        const now = (typeof NTPClock !== 'undefined' && NTPClock.now) ? NTPClock.now() : new Date();
        const loc = this._locale();
        if (window.LockClock && typeof LockClock.timeHtml === 'function') {
            t.innerHTML = LockClock.timeHtml(now);
            t.classList.add('lc-time-custom');
        } else {
            t.classList.remove('lc-time-custom');
            t.textContent = now.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit', hour12: false });
        }
        d.textContent = now.toLocaleDateString(loc, { day: 'numeric', month: 'long', weekday: 'long' });
    },

    _setBg: function (url, onFail) {
        const bg = document.getElementById('lc-bg');
        if (!bg) return;
        const img = new Image();
        img.onload = () => { bg.style.backgroundImage = `url("${url}")`; bg.classList.add('lc-bg-on'); this.lastBg = url; };
        img.onerror = () => { if (onFail) onFail(); };
        img.referrerPolicy = 'no-referrer';
        img.src = url;
    },

    _pre: null, _preWx: null,
    prefetch: function () {
        try {
            if (!this.isOn()) return;
            if (this.getSrc() !== 'wallpaper' && !this._pre) this._pre = this._loadLandmark().catch(() => null);
            if (!this._preWx) this._preWx = this._loadWeather().catch(() => null);
        } catch (e) {}
    },
    _takeLandmark: function () { const p = this._pre || this._loadLandmark(); this._pre = null; return p; },
    _takeWeather: function () { const p = this._preWx || this._loadWeather(); this._preWx = null; return p; },

    el: null,
    lastBg: null,
    _timers: [],

    show: function (host, onDismiss) {
        const bs = document.getElementById('boot-screen');
        if (bs && getComputedStyle(bs).display === 'none') return;
        this.hide(true);
        this.pendingPage = null;
        const cover = document.createElement('div');
        cover.className = 'lc';
        cover.id = 'lc-cover';
        cover.setAttribute('role', 'button');
        cover.setAttribute('aria-label', tl('l.lock_cover.lock_screen_click_or_press_a_key_to_cont'));
        cover.innerHTML = `
            <div class="lc-bg" id="lc-bg"></div>
            <div class="lc-shade"></div>
            <div class="lc-clock"><div class="lc-time" id="lc-time"></div><div class="lc-date" id="lc-date"></div></div>
            <div class="lc-cap" id="lc-cap" hidden></div>
            <div class="lc-fact" id="lc-fact" hidden></div>
            <div class="lc-wx" id="lc-wx" hidden></div>
            <div class="lc-sys" id="lc-sys"></div>
            <div class="lc-hint" id="lc-hint">${this._esc(tl('l.lock_cover.click_or_press_any_key_to_continue'))}</div>`;
        host.appendChild(cover);
        this.el = cover;
        this.editing = false;
        try { if (window.LockCoverEdit) LockCoverEdit.attach(cover); } catch (e) { console.warn('[LockCover] özelleştirme yüklenemedi', e); }

        this._paintClock();
        this._timers.push(setInterval(() => this._paintClock(), 10000));
        this._renderSys();

        const useWall = () => {
            const w = this._wallpaperUrl();
            if (w) this._setBg(w);
            else cover.classList.add('lc-nobg');
        };
        if (this.getSrc() === 'wallpaper') useWall();
        else {
            this._takeLandmark().then(async d => {
                if (!d && this.el) d = await this._loadOffline();
                if (!d || !this.el) { if (this.el) useWall(); return; }
                this._setBg(d.blobUrl || d.url, () => { try { localStorage.removeItem(this.CACHE); } catch (e) {} console.warn('[LockCover] görsel yüklenemedi:', d.url); if (this.el) { useWall(); const c = document.getElementById('lc-cap'), f = document.getElementById('lc-fact'); if (c) c.hidden = true; if (f) f.hidden = true; } });
                const cap = document.getElementById('lc-cap'), fact = document.getElementById('lc-fact');
                if (cap && d.title) {
                    cap.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.1-7-11a7 7 0 0 1 14 0c0 4.9-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>
                        <b>${this._esc(d.title)}</b>${d.desc ? `<span>${this._esc(d.desc)}</span>` : ''}<small>${this._esc(tl('l.lock_cover.photo_wikipedia_wikimedia_commons'))}</small>`;
                    cap.hidden = false;
                }
                if (fact && d.fact) {
                    fact.innerHTML = `<span class="lc-fact-ic"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg></span><span>${this._esc(d.fact)}</span>`;
                    fact.hidden = false;
                    const ic = fact.querySelector('.lc-fact-ic');
                    if (ic && d.page) {
                        ic.classList.add('lc-fact-link');
                        ic.setAttribute('role', 'button');
                        ic.setAttribute('aria-label', tl('l.lock_cover.open_on_wikipedia_after_sign_in'));
                        ic.title = ic.getAttribute('aria-label');
                        ic.addEventListener('click', ev => { ev.stopPropagation(); if (this.editing) return; this.pendingPage = d.page; dismiss(ev); });
                    }
                }
            }).catch(() => { if (this.el) useWall(); });
        }

        this._takeWeather().then(w => {
            const box = document.getElementById('lc-wx');
            if (!w || !box || !this.el) return;
            box.innerHTML = `<div class="lc-wx-top"><b>${this._esc(w.name || tl('l.lock_cover.weather'))}</b></div>
                <div class="lc-wx-main"><span class="lc-wx-ic">${this._wxIcon(w.code, w.isDay)}</span><span class="lc-wx-t">${w.temp}<sup>°C</sup></span><span class="lc-wx-d">${this._esc(this._wxText(w.code))}</span></div>`;
            box.hidden = false;
        }).catch(() => {});

        let done = false;
        const dismiss = (e) => {
            if (done) return;
            if (this.editing) {
                try { if (window.LockCoverEdit) LockCoverEdit.onCoverClick(e); } catch (err) {}
                return;
            }
            done = true;
            if (e && e.stopPropagation) e.stopPropagation();
            cleanup();
            cover.classList.add('lc-out');
            try { if (typeof onDismiss === 'function') onDismiss(); } catch (err) { console.warn(err); }
            setTimeout(() => this.hide(), 650);
        };
        const onKey = (e) => {
            if (this.editing) return;
            if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'NumLock', 'ScrollLock', 'Tab', 'F2', 'F8', 'F12', 'Delete'].includes(e.key)) return;
            e.preventDefault();
            dismiss(e);
        };
        let ty = null;
        const onTS = (e) => { ty = e.touches && e.touches[0] ? e.touches[0].clientY : null; };
        const onTE = (e) => {
            const y = e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientY : null;
            if (ty != null && y != null && ty - y > 40) dismiss(e);
        };
        const onWheel = (e) => { if (e.deltaY > 20) dismiss(e); };
        const cleanup = () => {
            document.removeEventListener('keydown', onKey, true);
            cover.removeEventListener('click', dismiss);
            cover.removeEventListener('touchstart', onTS);
            cover.removeEventListener('touchend', onTE);
            cover.removeEventListener('wheel', onWheel);
        };
        this._cleanup = cleanup;
        cover.addEventListener('click', dismiss);
        cover.addEventListener('touchstart', onTS, { passive: true });
        cover.addEventListener('touchend', onTE, { passive: true });
        cover.addEventListener('wheel', onWheel, { passive: true });
        document.addEventListener('keydown', onKey, true);
        setTimeout(() => cover.classList.add('lc-hint-on'), 1800);
    },

    _renderSys: function () {
        const box = document.getElementById('lc-sys');
        if (!box) return;
        const wifi = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0"/><circle cx="12" cy="19.5" r="1" fill="currentColor"/></svg>';
        const off = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0"/><path d="M3 3l18 18"/></svg>';
        const draw = (batt) => {
            const online = navigator.onLine !== false;
            let b = '';
            if (batt) {
                const p = Math.round(batt.level * 100);
                b = `<span class="lc-batt"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="17" height="10" rx="2"/><path d="M22 10v4"/><rect x="4" y="9" width="${Math.max(1, 13 * batt.level).toFixed(1)}" height="6" rx="1" fill="currentColor" stroke="none"/></svg>${p}%</span>`;
            }
            box.innerHTML = (online ? wifi : off) + b;
        };
        draw(null);
        const upd = (bt) => { if (this.el) draw(bt); };
        window.addEventListener('online', () => upd(this._bt || null));
        window.addEventListener('offline', () => upd(this._bt || null));
        try {
            if (navigator.getBattery) navigator.getBattery().then(bt => {
                this._bt = bt; upd(bt);
                bt.addEventListener('levelchange', () => upd(bt));
                bt.addEventListener('chargingchange', () => upd(bt));
            }).catch(() => {});
        } catch (e) {}
    },

    hide: function (immediate) {
        this._timers.forEach(t => clearInterval(t));
        this._timers = [];
        if (this._cleanup) { this._cleanup(); this._cleanup = null; }
        if (this.el) { this.el.remove(); this.el = null; }
    }
};

window.LockCover = LockCover;

(function () {
    const go = () => setTimeout(() => LockCover.prefetch(), 0);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
