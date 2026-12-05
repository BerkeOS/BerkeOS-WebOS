
const Achievements = {
    KEY: 'lite2_achievements',
    DEFS: {
        konami:   { icon: '🏆', tr: 'Eski Kafa Oyuncu', en: 'Old School Gamer', desc_tr: 'Konami kodunu bul', desc_en: 'Find the Konami code' },
        g2048_win:{ icon: '🔢', tr: '2048 Ustası', en: '2048 Master', desc_tr: '2048 karosuna ulaş', desc_en: 'Reach the 2048 tile' },
        g2048_play:{ icon: '🎲', tr: 'İlk Hamle', en: 'First Move', desc_tr: '2048 oyununu oyna', desc_en: 'Play 2048' }
    },

    I18N: {
        konami: { de: ['Retro-Gamer', 'Finde den Konami-Code'], fr: ['Vieux de la vieille', 'Trouve le code Konami'] },
        g2048_win: { de: ['2048-Meister', 'Erreiche die 2048-Kachel'], fr: ['Maître du 2048', 'Atteins la tuile 2048'] },
        g2048_play: { de: ['Erster Zug', 'Spiele 2048'], fr: ['Premier coup', 'Joue à 2048'] },
        quests_day: { de: ['Tagesmeister', 'Schließe alle Aufgaben eines Tages ab'], fr: ['Champion du jour', 'Termine toutes les quêtes d\'une journée'] },
        quests_week: { de: ['Wochenmeister', 'Schließe eine Wochenherausforderung ab'], fr: ['Champion de la semaine', 'Termine un défi hebdomadaire'] },
        quests_streak3: { de: ['3-Tage-Serie', 'Hole 3 Tage in Folge Aufgabenbelohnungen ab'], fr: ['Série de 3 jours', 'Récupère les récompenses de quêtes 3 jours de suite'] },
        macro_maker: { de: ['Makro-Meister', 'Zeichne dein erstes Makro auf'], fr: ['Maître des macros', 'Enregistre ta première macro'] },
        privacy_guard: { de: ['Datenschutzwächter', 'Öffne das Datenschutzprotokoll'], fr: ['Gardien de la vie privée', 'Ouvre le journal de confidentialité'] },
        sound_designer: { de: ['Sounddesigner', 'Wähle ein Soundthema'], fr: ['Sound designer', 'Choisis un thème sonore'] },
        theme_sharer: { de: ['Theme-Teiler', 'Exportiere ein Themenpaket'], fr: ['Partageur de thèmes', 'Exporte un pack de thème'] },
        explorer10: { de: ['Entdecker', 'Öffne 10 verschiedene Apps'], fr: ['Explorateur', 'Ouvre 10 applications différentes'] },
        night_owl: { de: ['Nachteule', 'Öffne eine App zwischen 00:00 und 05:00'], fr: ['Oiseau de nuit', 'Ouvre une application entre 00:00 et 05:00'] },
        first_win: { de: ['Erster Sieg', 'Gewinne ein Spiel'], fr: ['Première victoire', 'Gagne une partie'] },
        app_sharer: { de: ['Community-Entwickler', 'Teile eine App in der Community'], fr: ['Créateur communautaire', 'Partage une application dans la Communauté'] },
        game_fan: { de: ['Spielefan', 'Spiele 3 verschiedene Spiele'], fr: ['Fan de jeux', 'Joue à 3 jeux différents'] },
        level5: { de: ['Level 5', 'Erreiche Level 5'], fr: ['Niveau 5', 'Atteins le niveau 5'] },
        pet_lv3: { de: ['Tierfreund', 'BerkeOS-Pet Level 3'], fr: ['Ami des animaux', 'BerkeOS Pet niveau 3'] },
        pet_lv6: { de: ['Tiermeister', 'BerkeOS-Pet Level 6'], fr: ['Maître des animaux', 'BerkeOS Pet niveau 6'] },
        pet_made: { de: ['Erstes Geschenk', 'Dein Pet hat sein erstes Werk geschaffen'], fr: ['Premier cadeau', 'Ton Pet a créé sa première œuvre'] }
    },

    _lang: function () {
        const l = (typeof getCurrentLang === 'function') ? getCurrentLang() : 'tr';
        return (l === 'en' || l === 'de' || l === 'fr') ? l : 'tr';
    },

    name: function (id) {
        const d = this.DEFS[id]; if (!d) return id;
        const l = this._lang(), o = this.I18N[id];
        if (l === 'tr') return d.tr;
        if (o && o[l]) return o[l][0];
        return d.en || d.tr;
    },

    desc: function (id) {
        const d = this.DEFS[id]; if (!d) return '';
        const l = this._lang(), o = this.I18N[id];
        if (l === 'tr') return d.desc_tr || '';
        if (o && o[l]) return o[l][1];
        return d.desc_en || d.desc_tr || '';
    },

    all: function () {
        return LiteStore.get(this.KEY, {}) || {};
    },

    has: function (id) {
        return !!this.all()[id];
    },

    unlock: function (id) {
        const def = this.DEFS[id];
        if (!def) return false;
        const data = this.all();
        if (data[id]) return false;
        data[id] = { at: new Date().toISOString() };
        LiteStore.set(this.KEY, data);
        const lang = this._lang();
        const title = tl('l.achievements.achievement_unlocked');
        const body = `${def.icon} ${this.name(id)}`;
        if (typeof showNotification === 'function') showNotification(title, body, def.icon, true);
        return true;
    },

    summary: function () {
        const data = this.all();
        const total = Object.keys(this.DEFS).length;
        const done = Object.keys(this.DEFS).filter(id => data[id]).length;
        return `${done}/${total}`;
    }
};

window.Achievements = Achievements;
