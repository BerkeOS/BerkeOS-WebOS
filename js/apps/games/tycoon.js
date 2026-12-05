(function () {
    'use strict';
    const AK = window.AK;
    const TX = {
        de: {
        "Old Computer": "Alter Computer",
        "Software Studio": "Software-Studio",
        "Server Rack": "Server-Rack",
        "Data Center": "Rechenzentrum",
        "AI Cluster": "KI-Cluster",
        "Quantum Computer": "Quantencomputer",
        "Orbital Data Center": "Orbitales Rechenzentrum",
        "Universe Simulation": "Universumssimulation",
        "Mechanical Keyboard": "Mechanische Tastatur",
        "Gaming Mouse": "Gaming-Maus",
        "Fiber Neural Tip": "Faser-Nervenspitze",
        "Quantum Finger": "Quantenfinger",
        "Smart Click": "Smarter Klick",
        "Macro Master": "Makro-Meister",
        "Cooling System": "Kühlsystem",
        "Fiber Internet": "Glasfaser-Internet",
        "Backup Power Unit": "Notstromaggregat",
        "AI Optimization": "KI-Optimierung",
        "Seed Capital": "Startkapital",
        "Start every run with 500×10^(level-1) bytes": "Starte jede Runde mit 500×10^(Stufe-1) Bytes",
        "Strong Fingers": "Starke Finger",
        "Click power +50% per level": "Klickkraft +50 % pro Stufe",
        "Cheap Hardware": "Günstige Hardware",
        "Generator cost -3% per level": "Generatorkosten -3 % pro Stufe",
        "Auto Clicker": "Auto-Klicker",
        "1 auto-click per second (50% power)": "1 Auto-Klick pro Sekunde (50 % Kraft)",
        "Golden Nose": "Goldene Nase",
        "Data Packets appear 15% faster and last 2s longer": "Datenpakete erscheinen 15 % häufiger und bleiben 2 s länger",
        "Lucky Factor": "Glücksfaktor",
        "Packet rewards +50%, frenzies +10s": "Paketbelohnungen +50 %, Rausch +10 s",
        "Overclock Master": "Overclock-Meister",
        "Overclock +3s and cooldown -15%": "Overclock +3 s und Abklingzeit -15 %",
        "Deep Sleep": "Tiefschlaf",
        "Offline earnings +10%, cap +6 hours": "Offline-Gewinn +10 %, Limit +6 Stunden",
        "Conversion Ratio": "Umwandlungsrate",
        "Bonus per license +2%": "Bonus pro Lizenz +2 %",
        "A new startup is born in a garage: BerkeOS.": "In einer Garage wird ein neues Startup geboren: BerkeOS.",
        "Experts say clicking is the career of the future.": "Experten sagen, Klicken sei der Beruf der Zukunft.",
        "Investors are impressed by the first pile of bytes.": "Investoren sind vom ersten Berg an Bytes beeindruckt.",
        "Server room overheats; the AC bill goes through the roof.": "Der Serverraum überhitzt; die Klimaanlagen-Rechnung explodiert.",
        "Rival companies have started watching you.": "Konkurrierende Firmen beobachten dich jetzt.",
        "Welcome to the megabyte club!": "Willkommen im Megabyte-Club!",
        "Coffee machine seized in the data center.": "Die Kaffeemaschine im Rechenzentrum ist ausgefallen.",
        "The AI told its first joke. Nobody laughed.": "Die KI hat ihren ersten Witz erzählt. Niemand hat gelacht.",
        "Gigabyte barrier broken; stocks jump.": "Gigabyte-Grenze durchbrochen; die Aktien springen.",
        "Quantum cats reported both online and offline.": "Quantenkatzen gleichzeitig online und offline gemeldet.",
        "Wi-Fi password forgotten on the space station.": "WLAN-Passwort auf der Raumstation vergessen.",
        "A simulation was found inside the universe simulation.": "In der Universumssimulation wurde eine Simulation entdeckt.",
        "Tip: don't miss the golden packets, the bonuses are big!": "Tipp: Verpasse die goldenen Pakete nicht, die Boni sind groß!",
        "Tip: Overclock boosts production ×5 when ready.": "Tipp: Overclock steigert die Produktion ×5, sobald er bereit ist.",
        "Full House": "Volles Haus",
        "Own at least one of every generator": "Besitze von jedem Generator mindestens einen",
        "Fresh Start": "Neuanfang",
        "Format for the first time": "Zum ersten Mal formatieren",
        "Format Master": "Formatierungs-Meister",
        "Format 5 times": "5-mal formatieren",
        "Taskmaster": "Aufgabenmeister",
        "Complete 10 quests": "10 Aufgaben abschließen",
        "Overheated": "Überhitzt",
        "Use Overclock 5 times": "Overclock 5-mal einsetzen",
        "Sound": "Ton",
        "Bytes": "Bytes",
        "bytes/s": "Bytes/s",
        "Click!": "Klick!",
        "Per click": "Pro Klick",
        "Total": "Gesamt",
        "Bonus": "Bonus",
        "Catch 1 Data Packet": "1 Datenpaket fangen",
        "Quest complete! +": "Aufgabe abgeschlossen! +",
        "milestone": "Meilenstein",
        "Data Packet!": "Datenpaket!",
        "Data Packet: +": "Datenpaket: +",
        "bytes": "Bytes",
        "Click Frenzy! Clicks ×50": "Klick-Rausch! Klicks ×50",
        "System formatted! +": "System formatiert! +",
        "licenses": "Lizenzen",
        "level ": "Stufe ",
        "Build": "Bauen",
        "Upgrades": "Upgrades",
        "Quests": "Aufgaben",
        "Awards": "Erfolge",
        "System": "System",
        "Hotkeys: 1-8 buy · O overclock · U buy all upgrades · Space click": "Tastenkürzel: 1-8 kaufen · O Overclock · U alle Upgrades kaufen · Leertaste klicken",
        "Format the System": "System formatieren",
        "Licenses": "Lizenzen",
        "This run": "Diese Runde",
        "Licenses to gain": "Zu erhaltende Lizenzen",
        "For the next one": "Für die nächste",
        "Format": "Formatieren",
        "Tech Tree": "Technologiebaum",
        "Points": "Punkte",
        "Every License you earn gives 1 tech point. Perks stay after formatting.": "Jede verdiente Lizenz gibt 1 Technologiepunkt. Vorteile bleiben nach dem Formatieren erhalten.",
        "Statistics": "Statistiken",
        "Save data": "Speicherdaten",
        "Progress saves automatically. You keep earning while away.": "Der Fortschritt wird automatisch gespeichert. Du verdienst auch weiter, wenn du weg bist.",
        "Delete all progress": "Gesamten Fortschritt löschen",
        "Sure? Press again": "Sicher? Erneut drücken",
        "Really delete? Press again": "Wirklich löschen? Erneut drücken",
        "Click power ×2": "Klickkraft ×2",
        " production ×2": " Produktion ×2",
        "No upgrades yet. Build more and earn more bytes!": "Noch keine Upgrades. Baue mehr und verdiene mehr Bytes!",
        "Buy all affordable (U)": "Alle bezahlbaren kaufen (U)",
        "Complete quests for instant bytes. Rewards scale with your production.": "Schließe Aufgaben für sofortige Bytes ab. Die Belohnungen wachsen mit deiner Produktion.",
        "Achievements": "Erfolge",
        "production": "Produktion",
        "pts": "Pkt.",
        "Locked": "Gesperrt",
        " bytes/s each": " Bytes/s je",
        "Total ": "Gesamt ",
        "Frenzy ×7": "Rausch ×7",
        "Click ×50": "Klick ×50",
        "Sale -25%": "Sale -25 %",
        "Play time": "Spielzeit",
        "Total clicks": "Klicks gesamt",
        "Total bytes": "Bytes gesamt",
        "Best bytes/s": "Beste Bytes/s",
        "Packets caught": "Gefangene Pakete",
        "Quests done": "Erledigte Aufgaben",
        "Overclocks": "Overclocks",
        "Formats": "Formatierungen",
        "Welcome back!": "Willkommen zurück!",
        "Your system kept running while you were away.": "Dein System lief weiter, während du weg warst.",
        "Away": "Abwesend",
        "Earned": "Verdient",
        "Collect": "Einsammeln"
},
        fr: {
        "Old Computer": "Vieil ordinateur",
        "Software Studio": "Studio logiciel",
        "Server Rack": "Baie de serveurs",
        "Data Center": "Centre de données",
        "AI Cluster": "Cluster d'IA",
        "Quantum Computer": "Ordinateur quantique",
        "Orbital Data Center": "Centre de données orbital",
        "Universe Simulation": "Simulation de l'univers",
        "Mechanical Keyboard": "Clavier mécanique",
        "Gaming Mouse": "Souris gaming",
        "Fiber Neural Tip": "Pointe neuronale en fibre",
        "Quantum Finger": "Doigt quantique",
        "Smart Click": "Clic intelligent",
        "Macro Master": "Maître des macros",
        "Cooling System": "Système de refroidissement",
        "Fiber Internet": "Internet fibre",
        "Backup Power Unit": "Alimentation de secours",
        "AI Optimization": "Optimisation par IA",
        "Seed Capital": "Capital de départ",
        "Start every run with 500×10^(level-1) bytes": "Commencez chaque partie avec 500×10^(niveau-1) octets",
        "Strong Fingers": "Doigts puissants",
        "Click power +50% per level": "Puissance de clic +50 % par niveau",
        "Cheap Hardware": "Matériel bon marché",
        "Generator cost -3% per level": "Coût des générateurs -3 % par niveau",
        "Auto Clicker": "Clic automatique",
        "1 auto-click per second (50% power)": "1 clic automatique par seconde (50 % de puissance)",
        "Golden Nose": "Nez d'or",
        "Data Packets appear 15% faster and last 2s longer": "Les paquets de données apparaissent 15 % plus vite et durent 2 s de plus",
        "Lucky Factor": "Facteur chance",
        "Packet rewards +50%, frenzies +10s": "Récompenses des paquets +50 %, frénésies +10 s",
        "Overclock Master": "Maître de l'overclock",
        "Overclock +3s and cooldown -15%": "Overclock +3 s et recharge -15 %",
        "Deep Sleep": "Sommeil profond",
        "Offline earnings +10%, cap +6 hours": "Gains hors ligne +10 %, plafond +6 heures",
        "Conversion Ratio": "Taux de conversion",
        "Bonus per license +2%": "Bonus par licence +2 %",
        "A new startup is born in a garage: BerkeOS.": "Une nouvelle startup naît dans un garage : BerkeOS.",
        "Experts say clicking is the career of the future.": "Les experts disent que cliquer est le métier de l'avenir.",
        "Investors are impressed by the first pile of bytes.": "Les investisseurs sont impressionnés par le premier tas d'octets.",
        "Server room overheats; the AC bill goes through the roof.": "La salle des serveurs surchauffe ; la facture de climatisation explose.",
        "Rival companies have started watching you.": "Des entreprises rivales ont commencé à vous surveiller.",
        "Welcome to the megabyte club!": "Bienvenue au club des mégaoctets !",
        "Coffee machine seized in the data center.": "La machine à café est tombée en panne dans le centre de données.",
        "The AI told its first joke. Nobody laughed.": "L'IA a raconté sa première blague. Personne n'a ri.",
        "Gigabyte barrier broken; stocks jump.": "Le mur du gigaoctet est franchi ; les actions bondissent.",
        "Quantum cats reported both online and offline.": "Des chats quantiques signalés à la fois en ligne et hors ligne.",
        "Wi-Fi password forgotten on the space station.": "Mot de passe Wi-Fi oublié sur la station spatiale.",
        "A simulation was found inside the universe simulation.": "Une simulation a été découverte dans la simulation de l'univers.",
        "Tip: don't miss the golden packets, the bonuses are big!": "Astuce : ne manquez pas les paquets dorés, les bonus sont énormes !",
        "Tip: Overclock boosts production ×5 when ready.": "Astuce : l'overclock multiplie la production par 5 dès qu'il est prêt.",
        "Full House": "Quinte complète",
        "Own at least one of every generator": "Possédez au moins un exemplaire de chaque générateur",
        "Fresh Start": "Nouveau départ",
        "Format for the first time": "Formater pour la première fois",
        "Format Master": "Maître du formatage",
        "Format 5 times": "Formater 5 fois",
        "Taskmaster": "Maître des tâches",
        "Complete 10 quests": "Terminer 10 quêtes",
        "Overheated": "Surchauffe",
        "Use Overclock 5 times": "Utiliser l'overclock 5 fois",
        "Sound": "Son",
        "Bytes": "Octets",
        "bytes/s": "octets/s",
        "Click!": "Clic !",
        "Per click": "Par clic",
        "Total": "Total",
        "Bonus": "Bonus",
        "Catch 1 Data Packet": "Attraper 1 paquet de données",
        "Quest complete! +": "Quête terminée ! +",
        "milestone": "palier",
        "Data Packet!": "Paquet de données !",
        "Data Packet: +": "Paquet de données : +",
        "bytes": "octets",
        "Click Frenzy! Clicks ×50": "Frénésie de clics ! Clics ×50",
        "System formatted! +": "Système formaté ! +",
        "licenses": "licences",
        "level ": "niveau ",
        "Build": "Produire",
        "Upgrades": "Améliorations",
        "Quests": "Quêtes",
        "Awards": "Succès",
        "System": "Système",
        "Hotkeys: 1-8 buy · O overclock · U buy all upgrades · Space click": "Raccourcis : 1-8 acheter · O overclock · U acheter toutes les améliorations · Espace cliquer",
        "Format the System": "Formater le système",
        "Licenses": "Licences",
        "This run": "Cette partie",
        "Licenses to gain": "Licences à gagner",
        "For the next one": "Pour la suivante",
        "Format": "Formater",
        "Tech Tree": "Arbre technologique",
        "Points": "Points",
        "Every License you earn gives 1 tech point. Perks stay after formatting.": "Chaque licence gagnée donne 1 point technologique. Les bonus restent après le formatage.",
        "Statistics": "Statistiques",
        "Save data": "Données de sauvegarde",
        "Progress saves automatically. You keep earning while away.": "La progression est enregistrée automatiquement. Vous continuez à gagner pendant votre absence.",
        "Delete all progress": "Supprimer toute la progression",
        "Sure? Press again": "Sûr ? Appuyez à nouveau",
        "Really delete? Press again": "Vraiment supprimer ? Appuyez à nouveau",
        "Click power ×2": "Puissance de clic ×2",
        " production ×2": " production ×2",
        "No upgrades yet. Build more and earn more bytes!": "Pas encore d'améliorations. Produisez plus et gagnez plus d'octets !",
        "Buy all affordable (U)": "Tout acheter (U)",
        "Complete quests for instant bytes. Rewards scale with your production.": "Terminez des quêtes pour des octets instantanés. Les récompenses évoluent avec votre production.",
        "Achievements": "Succès",
        "production": "production",
        "pts": "pts",
        "Locked": "Verrouillé",
        " bytes/s each": " octets/s chacun",
        "Total ": "Total ",
        "Frenzy ×7": "Frénésie ×7",
        "Click ×50": "Clic ×50",
        "Sale -25%": "Soldes -25 %",
        "Play time": "Temps de jeu",
        "Total clicks": "Clics au total",
        "Total bytes": "Octets au total",
        "Best bytes/s": "Meilleur octets/s",
        "Packets caught": "Paquets attrapés",
        "Quests done": "Quêtes terminées",
        "Overclocks": "Overclocks",
        "Formats": "Formatages",
        "Welcome back!": "Bon retour !",
        "Your system kept running while you were away.": "Votre système a continué à tourner pendant votre absence.",
        "Away": "Absence",
        "Earned": "Gagné",
        "Collect": "Récupérer"
}
    };
    const TXRX = [["^(.+) Upgrade$", "$1-Upgrade", "Amélioration $1"], ["^(.+) Turbo$", "$1 Turbo", "$1 Turbo"], ["^(.+) Master$", "$1-Meister", "Maître $1"], ["^Own 10 (.+)$", "Besitze 10 × $1", "Possédez 10 × $1"], ["^Earn (.+) bytes$", "Verdiene $1 Bytes", "Gagnez $1 octets"], ["^Click (.+) times$", "Klicke $1-mal", "Cliquez $1 fois"], ["^Catch (\\d+) Data Packets$", "Fange $1 Datenpakete", "Attrapez $1 paquets de données"], ["^Buy (\\d+) upgrades$", "Kaufe $1 Upgrades", "Achetez $1 améliorations"], ["^Buy (\\d+) generators$", "Kaufe $1 Generatoren", "Achetez $1 générateurs"], ["^Produce (.+) bytes/s$", "Erzeuge $1 Bytes/s", "Produisez $1 octets/s"], ["^(\\d+) upgrades bought$", "$1 Upgrades gekauft", "$1 améliorations achetées"], ["^(\\d+) achievements unlocked: $", "$1 Erfolge freigeschaltet: ", "$1 succès débloqués : "], ["^OVERCLOCK! Production ×5 \\((\\d+)s\\)$", "OVERCLOCK! Produktion ×5 ($1 s)", "OVERCLOCK ! Production ×5 ($1 s)"], ["^Frenzy! Production ×7 \\((\\d+)s\\)$", "Rausch! Produktion ×7 ($1 s)", "Frénésie ! Production ×7 ($1 s)"], ["^Sale! Generators 25% off \\((\\d+)s\\)$", "Sale! Generatoren 25 % günstiger ($1 s)", "Soldes ! Générateurs -25 % ($1 s)"], ["^Each click adds (\\d+)% of your production$", "Jeder Klick fügt $1 % deiner Produktion hinzu", "Chaque clic ajoute $1 % de votre production"], ["^All production \\+(\\d+)%$", "Gesamte Produktion +$1 %", "Production totale +$1 %"]];
    const trEn = (l, en) => {
        const d = TX[l]; if (!d) return en;
        if (Object.prototype.hasOwnProperty.call(d, en)) return d[en];
        for (let i = 0; i < TXRX.length; i++) {
            const m = new RegExp(TXRX[i][0]).exec(en);
            if (m) return TXRX[i][l === 'de' ? 1 : 2].replace(/\$(\d)/g, (_, n) => (m[n] != null && Object.prototype.hasOwnProperty.call(d, m[n])) ? d[m[n]] : m[n]);
        }
        return en;
    };
    const L = (tr, en, de, fr) => { const l = AK.lang(); return (l === 'de' && !de) ? trEn('de', en) : (l === 'fr' && !fr) ? trEn('fr', en) : AK.L(tr, en, de, fr); };
    const SAVE_KEY = 'berkeos_tycoon_save', R = 1.15, MS = [10, 25, 50, 100, 150, 200], LIC_DIV = 1e8;
    const OC_MULT = 5, OC_DUR = 15, OC_CD = 120;
    const IC = {
        monitor: '<rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/>',
        code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
        server: '<rect width="20" height="8" x="2" y="2" rx="2" ry="2"/><rect width="20" height="8" x="2" y="14" rx="2" ry="2"/><line x1="6" x2="6.01" y1="6" y2="6"/><line x1="6" x2="6.01" y1="18" y2="18"/>',
        database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5V19A9 3 0 0 0 21 19V5"/><path d="M3 12A9 3 0 0 0 21 12"/>',
        bot: '<path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/>',
        atom: '<circle cx="12" cy="12" r="1"/><path d="M20.2 20.2c2.04-2.03.02-7.36-4.5-11.9-4.54-4.52-9.87-6.54-11.9-4.5-2.04 2.03-.02 7.36 4.5 11.9 4.54 4.52 9.87 6.54 11.9 4.5Z"/><path d="M15.7 15.7c4.52-4.54 6.54-9.87 4.5-11.9-2.03-2.04-7.36-.02-11.9 4.5-4.52 4.54-6.54 9.87-4.5 11.9 2.03 2.04 7.36.02 11.9-4.5Z"/>',
        rocket: '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>',
        globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
        cpu: '<rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9" rx="1"/><path d="M15 2v2"/><path d="M15 20v2"/><path d="M2 15h2"/><path d="M2 9h2"/><path d="M20 15h2"/><path d="M20 9h2"/><path d="M9 2v2"/><path d="M9 20v2"/>',
        award: '<path d="m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526"/><circle cx="12" cy="8" r="6"/>',
        lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
        hardDrive: '<line x1="22" x2="2" y1="12" y2="12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/><line x1="6" x2="6.01" y1="16" y2="16"/><line x1="10" x2="10.01" y1="16" y2="16"/>',
        trendingUp: '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
        arrowUp: '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
        target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
        gauge: '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
        tag: '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>',
        chart: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>'
    };
    const ic = (n, s) => `<svg viewBox="0 0 24 24" width="${s || 18}" height="${s || 18}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:none">${IC[n] || AK.P[n] || ''}</svg>`;
    const N = (tr, en) => ({ tr, en });
    const nm = (o) => L(o.tr, o.en);

    const GEN = [
        { n: N('Eski Bilgisayar', 'Old Computer'), cost: 15, cps: 0.5, ic: 'monitor' },
        { n: N('Yazılım Stüdyosu', 'Software Studio'), cost: 100, cps: 4, ic: 'code' },
        { n: N('Sunucu Rafı', 'Server Rack'), cost: 1100, cps: 26, ic: 'server' },
        { n: N('Veri Merkezi', 'Data Center'), cost: 12000, cps: 150, ic: 'database' },
        { n: N('Yapay Zekâ Kümesi', 'AI Cluster'), cost: 130000, cps: 820, ic: 'bot' },
        { n: N('Kuantum Bilgisayar', 'Quantum Computer'), cost: 1.4e6, cps: 4500, ic: 'atom' },
        { n: N('Uzay Veri Merkezi', 'Orbital Data Center'), cost: 2e7, cps: 25000, ic: 'rocket' },
        { n: N('Evren Simülasyonu', 'Universe Simulation'), cost: 3.3e8, cps: 140000, ic: 'globe' }
    ];
    const UP = [
        { id: 'k1', n: N('Mekanik Klavye', 'Mechanical Keyboard'), cost: 100, type: 'click' },
        { id: 'k2', n: N('Oyuncu Faresi', 'Gaming Mouse'), cost: 2500, type: 'click' },
        { id: 'k3', n: N('Fiber Sinir Ucu', 'Fiber Neural Tip'), cost: 1e5, type: 'click' },
        { id: 'k4', n: N('Kuantum Parmak', 'Quantum Finger'), cost: 1e7, type: 'click' },
        { id: 'p1', n: N('Akıllı Tıklama', 'Smart Click'), cost: 25000, type: 'clickpct', val: 0.02 },
        { id: 'p2', n: N('Makro Ustası', 'Macro Master'), cost: 5e6, type: 'clickpct', val: 0.03 },
        { id: 'g1', n: N('Soğutma Sistemi', 'Cooling System'), cost: 5000, type: 'global', val: 0.1 },
        { id: 'g2', n: N('Fiber İnternet', 'Fiber Internet'), cost: 5e5, type: 'global', val: 0.2 },
        { id: 'g3', n: N('Yedek Güç Ünitesi', 'Backup Power Unit'), cost: 5e7, type: 'global', val: 0.3 },
        { id: 'g4', n: N('Yapay Zekâ Optimizasyonu', 'AI Optimization'), cost: 5e9, type: 'global', val: 0.5 }
    ];
    GEN.forEach((g, i) => {
        UP.push({ id: 'm' + i + 'a', n: N(g.n.tr + ' Yükseltmesi', g.n.en + ' Upgrade'), cost: g.cost * 50, type: 'gen', tgt: i, need: 5 });
        UP.push({ id: 'm' + i + 'b', n: N(g.n.tr + ' Turbo', g.n.en + ' Turbo'), cost: g.cost * 1500, type: 'gen', tgt: i, need: 25 });
    });
    const PERK = [
        { id: 'cap', n: N('Başlangıç Sermayesi', 'Seed Capital'), d: N('Her tura 500×10^(seviye-1) bayt ile başla', 'Start every run with 500×10^(level-1) bytes'), ic: 'database', cost: [1, 2, 4, 8, 16] },
        { id: 'fing', n: N('Güçlü Parmaklar', 'Strong Fingers'), d: N('Tıklama gücü +%50 (her seviye)', 'Click power +50% per level'), ic: 'cpu', cost: [2, 4, 8, 16, 32] },
        { id: 'cheap', n: N('Ucuz Donanım', 'Cheap Hardware'), d: N('Üretici maliyeti -%3 (her seviye)', 'Generator cost -3% per level'), ic: 'tag', cost: [3, 6, 12, 24, 48] },
        { id: 'auto', n: N('Otomatik Tık', 'Auto Clicker'), d: N('Saniyede 1 otomatik tık (%50 güç)', '1 auto-click per second (50% power)'), ic: 'target', cost: [3, 6, 12, 24, 48] },
        { id: 'gold', n: N('Altın Burun', 'Golden Nose'), d: N('Veri Paketi %15 daha sık ve 2 sn daha uzun', 'Data Packets appear 15% faster and last 2s longer'), ic: 'sparkles', cost: [2, 4, 8, 16] },
        { id: 'luck', n: N('Şans Faktörü', 'Lucky Factor'), d: N('Paket ödülleri +%50, çılgınlık +10 sn', 'Packet rewards +50%, frenzies +10s'), ic: 'zap', cost: [2, 5, 10] },
        { id: 'oc', n: N('Overclock Ustası', 'Overclock Master'), d: N('Overclock +3 sn ve bekleme -%15', 'Overclock +3s and cooldown -15%'), ic: 'gauge', cost: [2, 5, 10, 20] },
        { id: 'sleep', n: N('Uzun Uyku', 'Deep Sleep'), d: N('Çevrimdışı kazanç +%10, sınır +6 saat', 'Offline earnings +10%, cap +6 hours'), ic: 'hardDrive', cost: [1, 3, 6, 12] },
        { id: 'lic', n: N('Dönüşüm Katsayısı', 'Conversion Ratio'), d: N('Lisans başına bonus +%2', 'Bonus per license +2%'), ic: 'award', cost: [5, 10, 20, 40, 80] }
    ];
    const SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
    function fmt(n) {
        if (!isFinite(n)) return '∞'; if (n < 0) n = 0;
        if (n < 1000) return n < 10 && n !== Math.floor(n) ? n.toFixed(1) : String(Math.floor(n));
        const e = Math.floor(Math.log10(n) / 3); if (e >= SUF.length) return n.toExponential(2).replace('e+', 'e');
        const v = n / Math.pow(10, e * 3); return (v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : v.toFixed(0)) + SUF[e];
    }
    const fmtDur = (s) => { s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? h + L(' sa ', 'h ') + m + L(' dk', 'm') : m ? m + L(' dk', 'm') : s + L(' sn', 's'); };
    const NEWS = [
        [0, N('Bir garajda yeni bir girişim doğdu: BerkeOS.', 'A new startup is born in a garage: BerkeOS.')],
        [0, N('Uzmanlar tıklamanın geleceğin mesleği olduğunu söylüyor.', 'Experts say clicking is the career of the future.')],
        [1e3, N('Yatırımcılar ilk bayt yığınından etkilendi.', 'Investors are impressed by the first pile of bytes.')],
        [1e4, N('Sunucu odası fazla ısındı; klima faturası şaha kalktı.', 'Server room overheats; the AC bill goes through the roof.')],
        [1e5, N('Rakip şirketler seni izlemeye başladı.', 'Rival companies have started watching you.')],
        [1e6, N('Megabayt kulübüne hoş geldin!', 'Welcome to the megabyte club!')],
        [1e7, N('Veri merkezinde kahve makinesi ele geçirildi.', 'Coffee machine seized in the data center.')],
        [1e8, N('Yapay zekâ ilk şakasını yaptı. Kimse gülmedi.', 'The AI told its first joke. Nobody laughed.')],
        [1e9, N('Gigabayt barajı aşıldı; borsa zıpladı.', 'Gigabyte barrier broken; stocks jump.')],
        [1e10, N('Kuantum kediler hem açık hem kapalı raporlandı.', 'Quantum cats reported both online and offline.')],
        [1e12, N('Uzay istasyonunda wifi şifresi unutuldu.', 'Wi-Fi password forgotten on the space station.')],
        [1e14, N('Evren simülasyonunun içinde başka bir simülasyon bulundu.', 'A simulation was found inside the universe simulation.')],
        [0, N('İpucu: Altın paketleri kaçırma, bonusları büyük!', 'Tip: don\'t miss the golden packets, the bonuses are big!')],
        [1e5, N('İpucu: Overclock hazır olunca üretimi 5 kat artırır.', 'Tip: Overclock boosts production ×5 when ready.')]
    ];

    const ACH = [];
    [[1e3, 'Bayt Avcısı', 'Byte Hunter'], [1e6, 'Megabayt Koleksiyoncusu', 'Megabyte Collector'], [1e9, 'Gigabayt Baronu', 'Gigabyte Baron'], [1e12, 'Terabayt Kralı', 'Terabyte King'], [1e15, 'Petabayt İmparatoru', 'Petabyte Emperor']]
        .forEach(a => ACH.push({ id: 't' + a[0], n: N(a[1], a[2]), d: N(fmt(a[0]) + ' bayt kazan', 'Earn ' + fmt(a[0]) + ' bytes'), ok: S => S.total >= a[0] }));
    [[100, 'Tıkla Tıkla', 'Click Click'], [1000, 'Parmak Atleti', 'Finger Athlete'], [10000, 'Mekanik Efsane', 'Mechanical Legend']]
        .forEach(a => ACH.push({ id: 'c' + a[0], n: N(a[1], a[2]), d: N(fmt(a[0]) + ' kez tıkla', 'Click ' + fmt(a[0]) + ' times'), ok: S => S.clicks >= a[0] }));
    ACH.push({ id: 'all', n: N('Tam Kadro', 'Full House'), d: N('Her üreticiden en az 1 tane al', 'Own at least one of every generator'), ok: S => S.gen.every(x => x > 0) });
    GEN.forEach((g, i) => ACH.push({ id: 'g' + i, n: N(g.n.tr + ' Ustası', g.n.en + ' Master'), d: N(g.n.tr + ' sayısını 10\'a çıkar', 'Own 10 ' + g.n.en), ok: S => S.gen[i] >= 10 }));
    [[1, 'Şanslı', 'Lucky'], [10, 'Paket Avcısı', 'Packet Hunter'], [50, 'Altın Radar', 'Golden Radar']]
        .forEach(a => ACH.push({ id: 'o' + a[0], n: N(a[1], a[2]), d: N(a[0] + ' Veri Paketi yakala', 'Catch ' + a[0] + ' Data Packets'), ok: S => S.gold >= a[0] }));
    [[5, 'Meraklı', 'Curious'], [15, 'Teknoloji Delisi', 'Tech Addict'], [30, 'Tam Donanım', 'Fully Loaded']]
        .forEach(a => ACH.push({ id: 'u' + a[0], n: N(a[1], a[2]), d: N(a[0] + ' yükseltme satın al', 'Buy ' + a[0] + ' upgrades'), ok: S => Object.keys(S.up).length >= a[0] }));
    ACH.push({ id: 'f1', n: N('Yeni Başlangıç', 'Fresh Start'), d: N('İlk kez Formatla', 'Format for the first time'), ok: S => S.prestiges >= 1 });
    ACH.push({ id: 'f5', n: N('Format Ustası', 'Format Master'), d: N('5 kez Formatla', 'Format 5 times'), ok: S => S.prestiges >= 5 });
    [[100, 'Hızlı Başlangıç', 'Quick Start'], [1e4, 'Hız Canavarı', 'Speed Demon'], [1e6, 'Işık Hızı', 'Light Speed'], [1e8, 'Zaman Bükücü', 'Time Bender']]
        .forEach(a => ACH.push({ id: 's' + a[0], n: N(a[1], a[2]), d: N(fmt(a[0]) + ' bayt/sn üret', 'Produce ' + fmt(a[0]) + ' bytes/s'), ok: (S, cps) => cps >= a[0] }));
    ACH.push({ id: 'q10', n: N('Görev Adamı', 'Taskmaster'), d: N('10 görev tamamla', 'Complete 10 quests'), ok: S => S.stat.quests >= 10 });
    ACH.push({ id: 'oc5', n: N('Aşırı Isınma', 'Overheated'), d: N('Overclock\'u 5 kez kullan', 'Use Overclock 5 times'), ok: S => S.stat.oc >= 5 });

    const def = () => ({ v: 2, bytes: 0, total: 0, run: 0, clicks: 0, gen: Array(GEN.length).fill(0), up: {}, ach: {}, lic: 0, spent: 0, perk: {}, gold: 0, prestiges: 0, quests: [], stat: { time: 0, bestCps: 0, quests: 0, oc: 0 }, last: Date.now() });
    function load() {
        try {
            const o = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (!o || typeof o.bytes !== 'number') return null;
            const s = Object.assign(def(), o); s.gen = GEN.map((_, i) => Math.max(0, Math.floor(+(o.gen || [])[i] || 0)));
            s.up = o.up && typeof o.up === 'object' ? o.up : {}; s.ach = o.ach && typeof o.ach === 'object' ? o.ach : {}; s.perk = o.perk && typeof o.perk === 'object' ? o.perk : {};
            s.stat = Object.assign({ time: 0, bestCps: 0, quests: 0, oc: 0 }, o.stat || {}); s.quests = Array.isArray(o.quests) ? o.quests.filter(q => q && q.t && q.goal > 0).slice(0, 3) : [];
            ['bytes', 'total', 'run', 'clicks', 'lic', 'spent', 'gold', 'prestiges', 'last'].forEach(k => { if (!isFinite(+s[k]) || +s[k] < 0) s[k] = 0; else s[k] = +s[k]; });
            PERK.forEach(p => { s.perk[p.id] = Math.min(p.cost.length, Math.max(0, Math.floor(+s.perk[p.id] || 0))); });
            return s;
        } catch (e) { return null; }
    }

    function create(host) {
        AK.injectCss();
        host.innerHTML = `<style>
.ty-root{--a:#fbbf24;--b:#f97316;flex-direction:column}
.ty-root.wide{flex-direction:row}
.ty-left{position:relative;isolation:isolate;flex:0 0 auto;height:48%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;padding:10px;border-bottom:1px solid rgba(255,255,255,.08);overflow:hidden}
.ty-root.wide .ty-left{width:42%;height:auto;flex:none;border-bottom:0;border-right:1px solid rgba(255,255,255,.08)}
.ty-bg{position:absolute;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none;opacity:.9}
.ty-amt{font:900 clamp(26px,5.4cqmin,46px)/1 system-ui;background:linear-gradient(180deg,#fff,var(--a));-webkit-background-clip:text;background-clip:text;color:transparent;text-align:center}
.ty-unit{font:700 11px system-ui;letter-spacing:.14em;text-transform:uppercase;opacity:.6;text-align:center;margin-top:-2px}
.ty-sub{font:700 14px system-ui;color:#fde68a;text-align:center}
.ty-cw{position:relative;margin:4px 0;display:flex;align-items:center;justify-content:center}
.ty-root.wide .ty-cw{margin:58px 0}
.ty-core{width:var(--cs,170px);height:var(--cs,170px);border-radius:50%;border:0;cursor:pointer;color:#fff;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 35% 28%,#fde68a,var(--a) 38%,var(--b) 100%);box-shadow:0 0 0 6px rgba(251,191,36,.12),0 0 50px rgba(249,115,22,.45),inset 0 -10px 28px rgba(0,0,0,.28),inset 0 8px 18px rgba(255,255,255,.35);transition:transform .08s,box-shadow .3s;touch-action:manipulation;-webkit-tap-highlight-color:transparent;position:relative;z-index:2}
.ty-core:active,.ty-core.p{transform:scale(.94)}
.ty-core svg{width:46%;height:46%;filter:drop-shadow(0 3px 5px rgba(0,0,0,.35))}
.ty-core::after{content:"";position:absolute;inset:-8px;border-radius:50%;border:2px dashed rgba(251,191,36,.35);animation:tySpin 18s linear infinite;pointer-events:none}
.ty-root.fr .ty-core{box-shadow:0 0 0 6px rgba(244,63,94,.25),0 0 70px rgba(244,63,94,.75),inset 0 -10px 28px rgba(0,0,0,.28),inset 0 8px 18px rgba(255,255,255,.35)}
.ty-root.oc .ty-core{box-shadow:0 0 0 6px rgba(56,189,248,.3),0 0 80px rgba(56,189,248,.85),inset 0 -10px 28px rgba(0,0,0,.28),inset 0 8px 18px rgba(255,255,255,.35)}
.ty-root.oc .ty-core::after{border-color:rgba(56,189,248,.7);animation-duration:3s}
.ty-orb{position:absolute;left:50%;top:50%;width:0;height:0;pointer-events:none;opacity:0;transition:opacity .6s;animation:tySpin var(--d) linear infinite;animation-delay:var(--dl);display:none}
.ty-root.wide .ty-orb{display:block}
.ty-orb.on{opacity:1}
.ty-orb i{position:absolute;left:var(--r);top:0;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:10px;display:flex;align-items:center;justify-content:center;background:rgba(18,12,4,.82);border:1px solid rgba(251,191,36,.55);color:#fde68a;box-shadow:0 0 14px rgba(251,191,36,.35);animation:tySpinR var(--d) linear infinite;animation-delay:var(--dl)}
.ty-buffs{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;min-height:22px}
.ty-bf{padding:3px 10px;border-radius:99px;background:linear-gradient(90deg,#f43f5e,#f97316);font:800 11.5px system-ui;color:#fff;box-shadow:0 3px 14px rgba(244,63,94,.4)}
.ty-bf.b{background:linear-gradient(90deg,#0ea5e9,#6366f1)}.ty-bf.g{background:linear-gradient(90deg,#10b981,#06b6d4)}
.ty-ocb{position:relative;display:flex;align-items:center;gap:8px;padding:8px 16px;border-radius:13px;border:1px solid rgba(56,189,248,.45);background:linear-gradient(135deg,rgba(14,165,233,.35),rgba(99,102,241,.3));color:#fff;font:800 13px system-ui;cursor:pointer;overflow:hidden;min-width:170px;justify-content:center}
.ty-ocb .f{position:absolute;left:0;top:0;bottom:0;width:0;background:rgba(0,0,0,.45);transition:width .2s linear;pointer-events:none}
.ty-ocb span,.ty-ocb svg{position:relative}
.ty-ocb.rdy{animation:tyGlow 1.4s ease-in-out infinite}
.ty-ocb.act{background:linear-gradient(135deg,#0ea5e9,#6366f1);border-color:#7dd3fc}
.ty-st{display:flex;gap:6px;justify-content:center;flex-wrap:wrap}
.ty-sc{padding:5px 10px;border-radius:11px;background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.07);text-align:center;min-width:78px}
.ty-sc b{display:block;font:800 13px system-ui;color:#fff}.ty-sc span{font:700 9px system-ui;letter-spacing:.08em;text-transform:uppercase;opacity:.6}
.ty-news{font:600 11.5px/1.3 system-ui;color:rgba(255,255,255,.7);text-align:center;min-height:30px;max-width:94%;animation:akFade .6s}
.ty-fl{position:absolute;pointer-events:none;font:900 18px system-ui;color:#fff;text-shadow:0 2px 8px rgba(0,0,0,.7),0 0 12px rgba(251,191,36,.9);animation:tyFloat .95s ease-out forwards;white-space:nowrap;z-index:4}
.ty-gold{position:absolute;z-index:6;width:58px;height:58px;border-radius:50%;border:0;cursor:pointer;color:#7c2d12;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 35% 30%,#fff7ad,#fbbf24 55%,#d97706);box-shadow:0 0 0 4px rgba(253,224,71,.35),0 0 34px rgba(253,224,71,.95);animation:tyGold 1s ease-in-out infinite,akPop .3s ease}
.ty-gold svg{width:30px;height:30px}
.ty-right{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column}
.ty-tabs{display:flex;gap:4px;padding:8px 8px 0;flex-wrap:wrap}
.ty-tab{flex:1;min-width:72px;display:flex;align-items:center;justify-content:center;gap:5px;padding:9px 4px;border-radius:12px 12px 0 0;border:0;background:rgba(255,255,255,.05);color:rgba(255,255,255,.65);font:700 12px system-ui;cursor:pointer;position:relative}
.ty-tab.on{background:linear-gradient(180deg,color-mix(in srgb,var(--a) 28%,transparent),rgba(255,255,255,.05));color:#fff}
.ty-tab i{position:absolute;top:5px;right:6px;width:8px;height:8px;border-radius:50%;background:#f43f5e;display:none}.ty-tab i.on{display:block}
.ty-body{flex:1;min-height:0;overflow:auto;padding:10px 10px 14px;background:rgba(255,255,255,.035)}
.ty-p{display:none;flex-direction:column;gap:8px}.ty-p.on{display:flex}
.ty-hint{font:600 11px system-ui;opacity:.55;padding:0 2px}
.ty-g{display:flex;align-items:center;gap:10px;padding:9px 10px;border-radius:14px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.08);cursor:pointer;transition:background .12s,transform .08s,opacity .15s;user-select:none}
.ty-g:hover{background:rgba(255,255,255,.1)}.ty-g:active{transform:scale(.985)}
.ty-g.lock{opacity:.4;pointer-events:none;filter:grayscale(.8)}
.ty-g.can{border-color:rgba(251,191,36,.45);background:linear-gradient(90deg,rgba(251,191,36,.14),rgba(255,255,255,.05))}
.ty-g.fl{animation:tyBuy .35s ease}
.ty-gi{width:42px;height:42px;border-radius:12px;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,var(--a),var(--b));color:#fff;flex:none;box-shadow:0 4px 14px rgba(249,115,22,.3)}
.ty-gm{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
.ty-gm b{font:800 14px system-ui;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ty-gm span{font:600 11px system-ui;opacity:.68;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ty-gn{font:900 24px system-ui;opacity:.85;min-width:34px;text-align:right}
.ty-bc{min-width:92px;padding:8px 10px;border-radius:11px;border:0;background:rgba(255,255,255,.1);color:#fff;font:800 12.5px system-ui;display:flex;flex-direction:column;align-items:center;gap:1px;pointer-events:none}
.ty-g.can .ty-bc{background:linear-gradient(135deg,var(--a),var(--b));color:#2b1300}
.ty-bc small{font:700 9.5px system-ui;opacity:.75}
.ty-amt-seg{display:flex;gap:4px;padding:4px;border-radius:12px;background:rgba(0,0,0,.28);align-self:flex-start}
.ty-amt-seg button{padding:6px 14px;border:0;border-radius:9px;background:transparent;color:rgba(255,255,255,.7);font:800 12px system-ui;cursor:pointer}
.ty-amt-seg button.on{background:linear-gradient(135deg,var(--a),var(--b));color:#2b1300}
.ty-u{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:14px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.08);cursor:pointer}
.ty-u.can{border-color:rgba(52,211,153,.5);background:linear-gradient(90deg,rgba(52,211,153,.14),rgba(255,255,255,.05))}
.ty-u:active{transform:scale(.985)}
.ty-um{flex:1;min-width:0}.ty-um b{display:block;font:800 13.5px system-ui}.ty-um span{font:600 11.5px system-ui;opacity:.72}
.ty-uc{font:800 13px system-ui;color:#fde68a;white-space:nowrap}.ty-u:not(.can) .ty-uc{color:rgba(255,255,255,.5)}
.ty-empty{padding:26px 10px;text-align:center;opacity:.6;font:600 13px system-ui}
.ty-ah{display:flex;justify-content:space-between;align-items:center;font:800 13px system-ui;padding:2px 2px 6px}
.ty-ag{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
.ty-a{display:flex;align-items:center;gap:8px;padding:9px;border-radius:12px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.07);opacity:.45}
.ty-a.on{opacity:1;background:linear-gradient(135deg,rgba(251,191,36,.2),rgba(249,115,22,.1));border-color:rgba(251,191,36,.4)}
.ty-a .ty-ai{width:30px;height:30px;border-radius:9px;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.1);flex:none;color:#fff}
.ty-a.on .ty-ai{background:linear-gradient(135deg,var(--a),var(--b))}
.ty-a b{display:block;font:800 12px system-ui;line-height:1.2}.ty-a span{font:600 10.5px/1.25 system-ui;opacity:.7}
.ty-card{padding:14px;border-radius:16px;background:linear-gradient(180deg,rgba(255,255,255,.09),rgba(255,255,255,.04));border:1px solid rgba(255,255,255,.1);display:flex;flex-direction:column;gap:10px}
.ty-card h4{margin:0;font:800 15px system-ui;display:flex;align-items:center;gap:8px}
.ty-card p{margin:0;font:500 12.5px/1.45 system-ui;opacity:.8}
.ty-row{display:flex;gap:8px;flex-wrap:wrap}
.ty-pill{flex:1;min-width:104px;padding:8px 10px;border-radius:12px;background:rgba(0,0,0,.28);text-align:center}
.ty-pill b{display:block;font:900 18px system-ui;color:#fde68a}.ty-pill span{font:700 10px system-ui;letter-spacing:.08em;text-transform:uppercase;opacity:.6}
.ty-btn{padding:12px 16px;border-radius:13px;border:0;cursor:pointer;font:800 14px system-ui;color:#2b1300;background:linear-gradient(135deg,var(--a),var(--b));display:flex;gap:8px;align-items:center;justify-content:center}
.ty-btn[disabled]{opacity:.35;pointer-events:none}.ty-btn.d{background:rgba(255,255,255,.1);color:#fff}.ty-btn.warn{background:linear-gradient(135deg,#f43f5e,#be123c);color:#fff}
.ty-q{display:flex;flex-direction:column;gap:7px;padding:11px 12px;border-radius:14px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.08)}
.ty-q.ok{border-color:rgba(52,211,153,.6)}
.ty-qh{display:flex;align-items:center;gap:10px}.ty-qh b{flex:1;font:800 13.5px system-ui}.ty-qh span{font:800 12px system-ui;color:#fde68a;white-space:nowrap}
.ty-bar{height:9px;border-radius:5px;background:rgba(0,0,0,.35);overflow:hidden}.ty-bar i{display:block;height:100%;width:0;border-radius:5px;background:linear-gradient(90deg,var(--a),var(--b));transition:width .25s}
.ty-pk{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px}
.ty-k{display:flex;flex-direction:column;gap:6px;padding:10px;border-radius:13px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08);cursor:pointer}
.ty-k.can{border-color:rgba(167,139,250,.65);background:linear-gradient(135deg,rgba(167,139,250,.2),rgba(255,255,255,.04))}
.ty-k.max{opacity:.6;cursor:default}
.ty-kh{display:flex;align-items:center;gap:8px}.ty-kh b{flex:1;font:800 12.5px system-ui}.ty-kh em{font:800 11px system-ui;font-style:normal;color:#c4b5fd}
.ty-k span{font:600 11px/1.3 system-ui;opacity:.75}
.ty-pips{display:flex;gap:3px}.ty-pips i{flex:1;height:5px;border-radius:3px;background:rgba(255,255,255,.14)}.ty-pips i.on{background:#a78bfa}
.ty-kc{font:800 11.5px system-ui;color:#c4b5fd}
.ty-sl{display:grid;grid-template-columns:1fr auto;gap:5px 12px;font:600 12.5px system-ui}.ty-sl b{text-align:right;color:#fde68a}
.ty-root.wide .ty-toasts{left:21%;max-width:38%}
.ty-root:not(.wide) .ty-news{display:none}
.ty-root:not(.wide) .ty-toasts{top:calc(48% - 6px);transform:translate(-50%,-100%)}
.ty-toasts{position:absolute;top:10px;left:50%;transform:translateX(-50%);display:flex;flex-direction:column;gap:6px;z-index:8;pointer-events:none;align-items:center;width:max-content;max-width:94%}
.ty-t{display:flex;align-items:center;gap:8px;padding:8px 14px;border-radius:14px;background:rgba(20,16,6,.94);border:1px solid rgba(251,191,36,.5);box-shadow:0 8px 30px rgba(0,0,0,.5);font:700 12.5px system-ui;animation:akPop .3s ease,tyOut .5s ease 3.2s forwards}
.ty-t svg{color:#fbbf24}
@keyframes tySpin{to{transform:rotate(360deg)}}
@keyframes tySpinR{to{transform:rotate(-360deg)}}
@keyframes tyFloat{0%{opacity:0;transform:translateY(0) scale(.7)}15%{opacity:1}100%{opacity:0;transform:translateY(-70px) scale(1.15)}}
@keyframes tyGold{50%{transform:scale(1.12) rotate(6deg)}}
@keyframes tyGlow{50%{box-shadow:0 0 22px rgba(56,189,248,.8)}}
@keyframes tyBuy{0%{transform:scale(1)}40%{transform:scale(1.03);background:rgba(251,191,36,.3)}100%{transform:scale(1)}}
@keyframes tyOut{to{opacity:0;transform:translateY(-8px)}}
</style>
<div class="ak-root ty-root"><div class="ty-toasts"></div>
<div class="ty-left"><canvas class="ty-bg"></canvas>
    <div class="ak-tools" style="top:6px;right:6px"><button class="ak-ib ty-snd" title="${AK.esc(L('Ses', 'Sound'))}"></button></div>
    <div class="ty-amt">0</div><div class="ty-unit">${AK.esc(L('Bayt', 'Bytes'))}</div><div class="ty-sub">0 ${AK.esc(L('bayt/sn', 'bytes/s'))}</div>
    <div class="ty-cw"><button class="ty-core" title="${AK.esc(L('Tıkla!', 'Click!'))}">${ic('cpu', 80)}</button></div>
    <div class="ty-buffs"></div>
    <button class="ty-ocb">${ic('gauge', 17)}<span class="ty-oct"></span><i class="f"></i></button>
    <div class="ty-st"><div class="ty-sc"><b class="ty-s1">1</b><span>${AK.esc(L('Tık başına', 'Per click'))}</span></div><div class="ty-sc"><b class="ty-s2">0</b><span>${AK.esc(L('Toplam', 'Total'))}</span></div><div class="ty-sc"><b class="ty-s3">+0%</b><span>${AK.esc(L('Bonus', 'Bonus'))}</span></div></div>
    <div class="ty-news"></div>
</div>
<div class="ty-right"><div class="ty-tabs"></div><div class="ty-body"></div></div></div>`;
        const root = host.querySelector('.ty-root'), left = root.querySelector('.ty-left'), core = root.querySelector('.ty-core'), cw = root.querySelector('.ty-cw'), body = root.querySelector('.ty-body'), bg = root.querySelector('.ty-bg');
        const $ = (s) => root.querySelector(s);
        const eAmt = $('.ty-amt'), eSub = $('.ty-sub'), eS1 = $('.ty-s1'), eS2 = $('.ty-s2'), eS3 = $('.ty-s3'), eBuffs = $('.ty-buffs'), eToasts = $('.ty-toasts'), eNews = $('.ty-news'), bOc = $('.ty-ocb'), eOct = $('.ty-oct'), eOcf = bOc.querySelector('.f');
        const bSnd = $('.ty-snd'); const paintSnd = () => { bSnd.innerHTML = AK.ico(AK.sound.on ? 'volume' : 'volumeX', 16); }; paintSnd();
        bSnd.onclick = () => { AK.sound.toggle(); paintSnd(); AK.sound.play('click'); };

        let S = load() || def(), buyN = 1, tab = 0, dead = false, tickIv = 0, last = performance.now(), saveT = 0, achT = 0, qT = 0, repT = 0, newsT = 6, autoAcc = 0;
        let goldEl = null, goldLife = 0, goldT = 30 + Math.random() * 40;
        let buff = { fr: 0, ck: 0, sale: 0 }, oc = { t: 0, cd: 0 }, upKey = '', qKey = '', pkKey = '', confirm = { fmt: 0, reset: 0 }, raf = 0, bgT = 0;
        const pk = (id) => (S.perk[id] || 0);

        const achCount = () => Object.keys(S.ach).length;
        const licBonus = () => 0.08 + 0.02 * pk('lic');
        const meta = () => (1 + 0.01 * achCount()) * (1 + licBonus() * S.lic);
        function genMult(i) { let m = 1; MS.forEach(x => { if (S.gen[i] >= x) m *= 2; }); UP.forEach(u => { if (u.type === 'gen' && u.tgt === i && S.up[u.id]) m *= 2; }); return m; }
        function globMult() { let m = 1; UP.forEach(u => { if (u.type === 'global' && S.up[u.id]) m *= 1 + u.val; }); return m; }
        function rawCps() { let s = 0; for (let i = 0; i < GEN.length; i++) s += S.gen[i] * GEN[i].cps * genMult(i); return s * globMult() * meta(); }
        const cpsNow = () => rawCps() * (buff.fr > 0 ? 7 : 1) * (oc.t > 0 ? OC_MULT : 1);
        function clickVal() {
            let mul = 1, pct = 0; UP.forEach(u => { if (S.up[u.id]) { if (u.type === 'click') mul *= 2; else if (u.type === 'clickpct') pct += u.val; } });
            return (mul * meta() + rawCps() * pct) * (1 + 0.5 * pk('fing')) * (buff.ck > 0 ? 50 : 1);
        }
        const costMult = () => Math.pow(0.97, pk('cheap')) * (buff.sale > 0 ? 0.75 : 1);
        const unitCost = (i) => GEN[i].cost * Math.pow(R, S.gen[i]) * costMult();
        const bulkCost = (i, k) => unitCost(i) * (Math.pow(R, k) - 1) / (R - 1);
        function maxBuy(i) { const c = unitCost(i); if (S.bytes < c) return 0; return Math.min(2000, Math.floor(Math.log(S.bytes * (R - 1) / c + 1) / Math.log(R))); }
        const licGain = () => Math.floor(Math.sqrt(Math.max(0, S.run) / LIC_DIV));
        const tp = () => Math.max(0, S.lic - S.spent);
        const offRate = () => Math.min(0.9, 0.5 + 0.1 * pk('sleep')), offCap = () => (12 + 6 * pk('sleep')) * 3600;
        const ocDur = () => OC_DUR + 3 * pk('oc'), ocCd = () => OC_CD * Math.pow(0.85, pk('oc'));
        function earn(v) { S.bytes += v; S.total += v; S.run += v; S.quests.forEach(q => { if (q.t === 'earn') q.p += v; }); }

        function newQuest() {
            const c = rawCps(), have = S.quests.map(q => q.t), pool = ['click', 'earn', 'buy', 'gold'].filter(t => !have.includes(t)); if (!pool.length) return null;
            const t = pool[Math.floor(Math.random() * pool.length)], gens = S.gen.reduce((a, b) => a + b, 0);
            const goal = t === 'click' ? 25 * (1 + Math.floor(Math.log10(S.total + 10) * 3)) : t === 'earn' ? Math.max(300, Math.round(c * 180)) : t === 'buy' ? 4 + Math.floor(gens * 0.08) : 1;
            return { t, goal, p: 0 };
        }
        function fillQuests() { let g = 0; while (S.quests.length < 3 && g++ < 6) { const q = newQuest(); if (!q) break; S.quests.push(q); } }
        const qReward = () => Math.max(150, rawCps() * 420);
        const qText = (q) => ({ click: L(fmt(q.goal) + ' kez tıkla', 'Click ' + fmt(q.goal) + ' times'), earn: L(fmt(q.goal) + ' bayt kazan', 'Earn ' + fmt(q.goal) + ' bytes'), buy: L(q.goal + ' üretici satın al', 'Buy ' + q.goal + ' generators'), gold: L('1 Veri Paketi yakala', 'Catch 1 Data Packet') }[q.t]);
        function questAdd(t, v) { S.quests.forEach(q => { if (q.t === t) q.p += v; }); }
        function checkQuests() {
            let done = false;
            S.quests = S.quests.filter(q => { if (q.p >= q.goal) { const r = qReward(); earn(r); S.stat.quests++; done = true; toast(L('Görev tamamlandı! +', 'Quest complete! +') + fmt(r), 'target'); AK.sound.play('level'); return false; } return true; });
            if (done) { fillQuests(); qKey = ''; }
        }

        function floatText(txt, x, y) { const s = document.createElement('span'); s.className = 'ty-fl'; s.textContent = txt; s.style.left = x + 'px'; s.style.top = y + 'px'; left.appendChild(s); setTimeout(() => s.remove(), 1000); }
        function clickCore(e) {
            const v = clickVal(); earn(v); S.clicks++; questAdd('click', 1); AK.sound.play('note');
            const lr = left.getBoundingClientRect(); let x, y;
            if (e && e.clientX != null && (e.clientX || e.clientY)) { x = e.clientX - lr.left; y = e.clientY - lr.top; } else { const cr = core.getBoundingClientRect(); x = cr.left - lr.left + cr.width / 2; y = cr.top - lr.top + cr.height / 3; }
            floatText('+' + fmt(v), x + (Math.random() - .5) * 40, y - 10);
            core.classList.add('p'); setTimeout(() => core.classList.remove('p'), 70); refreshTop();
        }
        function buyGen(i) {
            let k = buyN === 'max' ? maxBuy(i) : buyN; if (k < 1) return;
            const cost = bulkCost(i, k); if (S.bytes < cost) return;
            const before = S.gen[i]; S.bytes -= cost; S.gen[i] += k; questAdd('buy', k); AK.sound.play('place');
            const ms = MS.find(m => before < m && S.gen[i] >= m); if (ms) toast(nm(GEN[i].n) + ' ' + L('kilometre taşı', 'milestone') + ': ×2 (' + ms + ')', GEN[i].ic);
            const el = gRows[i] && gRows[i].el; if (el) { el.classList.remove('fl'); void el.offsetWidth; el.classList.add('fl'); }
            refresh(true);
        }
        function buyUp(id) {
            const u = UP.find(x => x.id === id); if (!u || S.up[id] || S.bytes < u.cost) return false;
            S.bytes -= u.cost; S.up[id] = 1; AK.sound.play('hold'); upKey = ''; return true;
        }
        function buyAllUps() {
            let n = 0; const av = () => UP.filter(u => !S.up[u.id] && S.bytes >= u.cost && S.total >= u.cost * 0.3 && (!u.need || S.gen[u.tgt] >= u.need)).sort((a, b) => a.cost - b.cost);
            for (let a = av(); a.length && n < 60; a = av()) { if (!buyUp(a[0].id)) break; n++; }
            if (n) { toast(L(n + ' yükseltme alındı', n + ' upgrades bought'), 'arrowUp'); refresh(true); } else AK.sound.play('error');
        }
        function toast(txt, icon) {
            const t = document.createElement('div'); t.className = 'ty-t'; t.innerHTML = ic(icon || 'award', 18) + '<span>' + AK.esc(txt) + '</span>'; eToasts.appendChild(t);
            while (eToasts.children.length > 3) eToasts.firstChild.remove(); setTimeout(() => t.remove(), 3800);
        }
        function checkAch() {
            const c = rawCps(), got = [];
            ACH.forEach(a => { if (!S.ach[a.id] && a.ok(S, c)) { S.ach[a.id] = 1; got.push(a); } });
            if (got.length) {
                AK.sound.play('win');
                toast(got.length > 2 ? L(got.length + ' başarım açıldı: ', got.length + ' achievements unlocked: ') + got.slice(0, 2).map(a => nm(a.n)).join(', ') + '…' : got.map(a => nm(a.n) + ' · ' + nm(a.d)).join('  |  '), 'award');
                buildAch();
            }
        }
        function useOc() {
            if (oc.cd > 0 || oc.t > 0) { AK.sound.play('error'); return; }
            oc.t = ocDur(); oc.cd = ocCd() + ocDur(); S.stat.oc++; AK.sound.play('clear4'); toast(L('OVERCLOCK! Üretim ×5 (' + Math.round(oc.t) + ' sn)', 'OVERCLOCK! Production ×5 (' + Math.round(oc.t) + 's)'), 'gauge'); refresh(true);
        }
        function spawnGold() {
            if (goldEl) return;
            const b = document.createElement('button'); b.className = 'ty-gold'; b.innerHTML = AK.ico('sparkles', 30); b.title = L('Veri Paketi!', 'Data Packet!');
            const lw = left.clientWidth, lh = left.clientHeight; b.style.left = (12 + Math.random() * Math.max(10, lw - 82)) + 'px'; b.style.top = (40 + Math.random() * Math.max(10, lh - 120)) + 'px';
            b.onpointerdown = (e) => { e.stopPropagation(); e.preventDefault(); catchGold(); };
            left.appendChild(b); goldEl = b; goldLife = 13 + 2 * pk('gold');
        }
        function catchGold() {
            if (!goldEl) return; goldEl.remove(); goldEl = null; S.gold++; questAdd('gold', 1); AK.sound.play('gold');
            const r = Math.random(), c = rawCps(), lk = 1 + 0.5 * pk('luck'), ext = 10 * pk('luck');
            if (r < .4) { const g = (c * 600 + 13) * lk; earn(g); toast(L('Veri Paketi: +', 'Data Packet: +') + fmt(g) + ' ' + L('bayt', 'bytes'), 'database'); }
            else if (r < .65) { buff.fr = 30 + ext; toast(L('Çılgınlık! Üretim ×7 (' + Math.round(buff.fr) + ' sn)', 'Frenzy! Production ×7 (' + Math.round(buff.fr) + 's)'), 'zap'); }
            else if (r < .8) { buff.ck = 12 + ext * 0.4; toast(L('Tık Çılgınlığı! Tıklama ×50', 'Click Frenzy! Clicks ×50'), 'zap'); }
            else { buff.sale = 25 + ext; toast(L('İndirim! Üreticiler %25 ucuz (' + Math.round(buff.sale) + ' sn)', 'Sale! Generators 25% off (' + Math.round(buff.sale) + 's)'), 'tag'); }
            refresh(true);
        }
        function doFormat() {
            const g = licGain(); if (g < 1) return;
            const keep = { total: S.total, clicks: S.clicks, ach: S.ach, lic: S.lic + g, spent: S.spent, perk: S.perk, gold: S.gold, prestiges: S.prestiges + 1, stat: S.stat };
            AK.report('tycoon', S.total); S = Object.assign(def(), keep); buff = { fr: 0, ck: 0, sale: 0 }; oc = { t: 0, cd: 0 }; upKey = qKey = pkKey = '';
            const cap = pk('cap'); if (cap > 0) S.bytes = 500 * Math.pow(10, cap - 1);
            fillQuests(); AK.sound.play('level'); toast(L('Sistem formatlandı! +', 'System formatted! +') + g + ' ' + L('lisans', 'licenses'), 'hardDrive'); save(); refresh(true); checkAch(); buildAch();
        }
        function buyPerk(id) {
            const p = PERK.find(x => x.id === id), lv = pk(id); if (!p || lv >= p.cost.length) return; const c = p.cost[lv]; if (tp() < c) { AK.sound.play('error'); return; }
            S.spent += c; S.perk[id] = lv + 1; AK.sound.play('hold'); toast(nm(p.n) + ' ' + L('seviye ', 'level ') + (lv + 1), p.ic); pkKey = ''; refresh(true);
        }

        const TABS = [[L('Üret', 'Build'), 'trendingUp'], [L('Yükselt', 'Upgrades'), 'arrowUp'], [L('Görev', 'Quests'), 'target'], [L('Başarım', 'Awards'), 'award'], [L('Sistem', 'System'), 'hardDrive']];
        const tabsEl = $('.ty-tabs'); const panels = [];
        TABS.forEach((t, i) => {
            const b = document.createElement('button'); b.className = 'ty-tab'; b.innerHTML = ic(t[1], 15) + AK.esc(t[0]) + '<i></i>'; b.onclick = () => { tab = i; AK.sound.play('click'); showTab(); refresh(true); }; tabsEl.appendChild(b);
            const p = document.createElement('div'); p.className = 'ty-p'; body.appendChild(p); panels.push(p);
        });
        function showTab() { tabsEl.querySelectorAll('.ty-tab').forEach((b, i) => b.classList.toggle('on', i === tab)); panels.forEach((p, i) => p.classList.toggle('on', i === tab)); }
        const pg = panels[0], pu = panels[1], pq = panels[2], pa = panels[3], pf = panels[4];
        pg.innerHTML = `<div class="ty-amt-seg">${[[1, '×1'], [10, '×10'], [100, '×100'], ['max', 'MAX']].map(a => `<button data-n="${a[0]}" class="${a[0] === 1 ? 'on' : ''}">${a[1]}</button>`).join('')}</div><div class="ty-hint">${AK.esc(L('Kısayol: 1-8 satın al · O overclock · U hepsini yükselt · Space tıkla', 'Hotkeys: 1-8 buy · O overclock · U buy all upgrades · Space click'))}</div>`;
        pg.querySelectorAll('.ty-amt-seg button').forEach(b => b.onclick = () => { buyN = b.dataset.n === 'max' ? 'max' : +b.dataset.n; pg.querySelectorAll('.ty-amt-seg button').forEach(x => x.classList.toggle('on', x === b)); AK.sound.play('click'); refresh(true); });
        const gRows = GEN.map((g, i) => {
            const r = document.createElement('div'); r.className = 'ty-g';
            r.innerHTML = `<div class="ty-gi">${ic(g.ic, 22)}</div><div class="ty-gm"><b>${AK.esc(nm(g.n))}</b><span class="d1"></span><span class="d2"></span></div><div class="ty-gn">0</div><div class="ty-bc"><span class="c"></span><small></small></div>`;
            r.onpointerdown = (e) => { e.preventDefault(); buyGen(i); }; pg.appendChild(r);
            return { el: r, n: r.querySelector('.ty-gn'), d1: r.querySelector('.d1'), d2: r.querySelector('.d2'), c: r.querySelector('.c'), s: r.querySelector('.ty-bc small'), name: r.querySelector('b') };
        });
        const orbs = GEN.map((g, i) => { const o = document.createElement('div'), d = 48; o.className = 'ty-orb'; o.style.setProperty('--d', d + 's'); o.style.setProperty('--dl', (-(i * d / GEN.length)) + 's'); o.style.setProperty('--r', 'calc(var(--cs,170px) / 2 + 34px)'); o.innerHTML = '<i>' + ic(g.ic, 15) + '</i>'; cw.appendChild(o); return o; });
        pf.innerHTML = `<div class="ty-card"><h4>${ic('hardDrive', 20)}${AK.esc(L('Sistemi Formatla', 'Format the System'))}</h4>
            <p class="f-desc"></p>
            <div class="ty-row"><div class="ty-pill"><b class="f-lic">0</b><span>${AK.esc(L('Lisans', 'Licenses'))}</span></div><div class="ty-pill"><b class="f-bon">+0%</b><span>${AK.esc(L('Bonus', 'Bonus'))}</span></div><div class="ty-pill"><b class="f-run">0</b><span>${AK.esc(L('Bu tur', 'This run'))}</span></div></div>
            <div class="ty-row"><div class="ty-pill"><b class="f-gain">0</b><span>${AK.esc(L('Kazanılacak lisans', 'Licenses to gain'))}</span></div><div class="ty-pill"><b class="f-next">0</b><span>${AK.esc(L('Sonraki için', 'For the next one'))}</span></div></div>
            <button class="ty-btn f-btn">${AK.esc(L('Formatla', 'Format'))}</button></div>
            <div class="ty-card"><h4>${ic('cpu', 20)}${AK.esc(L('Teknoloji Ağacı', 'Tech Tree'))}<span style="margin-left:auto;font:800 12px system-ui;color:#c4b5fd">${AK.esc(L('Puan', 'Points'))}: <span class="f-tp">0</span></span></h4>
            <p>${AK.esc(L('Her kazandığın Lisans 1 teknoloji puanı verir. Yetenekler Formatla\'dan sonra da kalır.', 'Every License you earn gives 1 tech point. Perks stay after formatting.'))}</p><div class="ty-pk"></div></div>
            <div class="ty-card"><h4>${ic('chart', 20)}${AK.esc(L('İstatistikler', 'Statistics'))}</h4><div class="ty-sl f-stats"></div></div>
            <div class="ty-card"><h4>${AK.esc(L('Kayıt', 'Save data'))}</h4><p>${AK.esc(L('İlerleme otomatik kaydedilir. Uygulama kapalıyken de kazanç birikir.', 'Progress saves automatically. You keep earning while away.'))}</p>
            <button class="ty-btn d f-reset">${AK.esc(L('Tüm ilerlemeyi sil', 'Delete all progress'))}</button></div>`;
        const fBtn = pf.querySelector('.f-btn'), fReset = pf.querySelector('.f-reset'), pkEl = pf.querySelector('.ty-pk');
        fBtn.onclick = () => {
            if (licGain() < 1) return;
            if (!confirm.fmt) { confirm.fmt = 1; fBtn.textContent = L('Emin misin? Tekrar bas', 'Sure? Press again'); fBtn.classList.add('warn'); setTimeout(() => { confirm.fmt = 0; fBtn.classList.remove('warn'); fBtn.textContent = L('Formatla', 'Format'); }, 3500); }
            else { confirm.fmt = 0; fBtn.classList.remove('warn'); fBtn.textContent = L('Formatla', 'Format'); doFormat(); }
        };
        fReset.onclick = () => {
            if (!confirm.reset) { confirm.reset = 1; fReset.textContent = L('Gerçekten sil? Tekrar bas', 'Really delete? Press again'); fReset.classList.add('warn'); setTimeout(() => { confirm.reset = 0; fReset.classList.remove('warn'); fReset.textContent = L('Tüm ilerlemeyi sil', 'Delete all progress'); }, 3500); }
            else { S = def(); buff = { fr: 0, ck: 0, sale: 0 }; oc = { t: 0, cd: 0 }; upKey = qKey = pkKey = ''; try { localStorage.removeItem(SAVE_KEY); } catch (e) {  } confirm.reset = 0; fReset.classList.remove('warn'); fReset.textContent = L('Tüm ilerlemeyi sil', 'Delete all progress'); fillQuests(); buildAch(); refresh(true); }
        };
        function upDesc(u) {
            if (u.type === 'click') return L('Tıklama gücü ×2', 'Click power ×2');
            if (u.type === 'clickpct') return L('Her tık, üretimin %' + Math.round(u.val * 100) + ' kadarını ekler', 'Each click adds ' + Math.round(u.val * 100) + '% of your production');
            if (u.type === 'global') return L('Tüm üretim +%' + Math.round(u.val * 100), 'All production +' + Math.round(u.val * 100) + '%');
            return nm(GEN[u.tgt].n) + L(' üretimi ×2', ' production ×2');
        }
        const availUps = () => UP.filter(u => !S.up[u.id] && S.total >= u.cost * 0.3 && (!u.need || S.gen[u.tgt] >= u.need)).sort((a, b) => a.cost - b.cost);
        function buildUps() {
            const av = availUps(); const key = av.map(u => u.id).join(',') + '|' + Object.keys(S.up).length; if (key === upKey) return; upKey = key;
            if (!av.length) { pu.innerHTML = `<div class="ty-empty">${AK.esc(L('Şimdilik yükseltme yok. Daha fazla üretici al ve bayt kazan!', 'No upgrades yet. Build more and earn more bytes!'))}</div>`; return; }
            pu.innerHTML = `<button class="ty-btn ua">${ic('arrowUp', 17)}${AK.esc(L('Alınabilenleri al (U)', 'Buy all affordable (U)'))}</button>`; pu.querySelector('.ua').onclick = buyAllUps;
            av.forEach(u => {
                const d = document.createElement('div'); d.className = 'ty-u'; d.dataset.id = u.id;
                d.innerHTML = `<div class="ty-gi" style="width:36px;height:36px">${ic(u.type === 'gen' ? GEN[u.tgt].ic : u.type === 'global' ? 'zap' : 'cpu', 18)}</div><div class="ty-um"><b>${AK.esc(nm(u.n))}</b><span>${AK.esc(upDesc(u))}</span></div><div class="ty-uc">${fmt(u.cost)}</div>`;
                d.onpointerdown = (e) => { e.preventDefault(); if (buyUp(u.id)) refresh(true); }; pu.appendChild(d);
            });
        }
        function buildQuests() {
            const key = S.quests.map(q => q.t + q.goal).join(','); if (key === qKey) return; qKey = key;
            pq.innerHTML = `<div class="ty-hint">${AK.esc(L('Görevleri tamamla, anında bayt kazan. Ödül üretimine göre büyür.', 'Complete quests for instant bytes. Rewards scale with your production.'))}</div>` +
                S.quests.map((q, i) => `<div class="ty-q" data-i="${i}"><div class="ty-qh">${ic(q.t === 'click' ? 'cpu' : q.t === 'earn' ? 'database' : q.t === 'buy' ? 'server' : 'sparkles', 18)}<b>${AK.esc(qText(q))}</b><span class="qr"></span></div><div class="ty-bar"><i></i></div></div>`).join('');
        }
        function buildAch() {
            const n = achCount();
            pa.innerHTML = `<div class="ty-ah"><span>${AK.esc(L('Başarımlar', 'Achievements'))} ${n}/${ACH.length}</span><span style="color:#fde68a">+${n}% ${AK.esc(L('üretim', 'production'))}</span></div><div class="ty-ag">` +
                ACH.map(a => `<div class="ty-a${S.ach[a.id] ? ' on' : ''}" title="${AK.esc(nm(a.d))}"><div class="ty-ai">${ic(S.ach[a.id] ? 'award' : 'lock', 16)}</div><div><b>${AK.esc(nm(a.n))}</b><span>${AK.esc(nm(a.d))}</span></div></div>`).join('') + '</div>';
        }
        function buildPerks() {
            const key = PERK.map(p => pk(p.id)).join(',') + '|' + tp(); if (key === pkKey) return; pkKey = key;
            pkEl.innerHTML = ''; const pts = tp();
            PERK.forEach(p => {
                const lv = pk(p.id), max = lv >= p.cost.length, c = max ? 0 : p.cost[lv], can = !max && pts >= c;
                const d = document.createElement('div'); d.className = 'ty-k' + (can ? ' can' : '') + (max ? ' max' : '');
                d.innerHTML = `<div class="ty-kh"><div class="ty-gi" style="width:30px;height:30px;border-radius:9px;background:linear-gradient(135deg,#a78bfa,#6366f1);box-shadow:none">${ic(p.ic, 16)}</div><b>${AK.esc(nm(p.n))}</b><em>${lv}/${p.cost.length}</em></div><span>${AK.esc(nm(p.d))}</span><div class="ty-pips">${p.cost.map((_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div><div class="ty-kc">${max ? 'MAX' : c + ' ' + L('puan', 'pts')}</div>`;
                d.onclick = () => buyPerk(p.id); pkEl.appendChild(d);
            });
        }

        function refreshTop() {
            const c = cpsNow(); eAmt.textContent = fmt(S.bytes); eSub.textContent = fmt(c) + ' ' + L('bayt/sn', 'bytes/s');
            eS1.textContent = fmt(clickVal()); eS2.textContent = fmt(S.total); eS3.textContent = '+' + Math.round((meta() - 1) * 100) + '%';
        }
        function refresh(full) {
            refreshTop(); const m = meta() * globMult();
            let maxOwned = -1; S.gen.forEach((c, i) => { if (c > 0) maxOwned = i; });
            gRows.forEach((r, i) => {
                const locked = i > maxOwned + 1 || (i > 0 && i === maxOwned + 1 && S.total < GEN[i].cost * 0.5 && !S.gen[i]);
                r.el.classList.toggle('lock', locked && !S.gen[i]); orbs[i].classList.toggle('on', S.gen[i] > 0);
                if (locked && !S.gen[i]) { r.name.textContent = '???'; r.d1.textContent = L('Kilitli', 'Locked'); r.d2.textContent = ''; r.n.textContent = ''; r.c.textContent = fmt(GEN[i].cost * costMult()); r.s.textContent = ''; return; }
                r.name.textContent = (i + 1) + '. ' + nm(GEN[i].n);
                const k = buyN === 'max' ? Math.max(1, maxBuy(i)) : buyN, cost = bulkCost(i, k), can = S.bytes >= cost;
                r.el.classList.toggle('can', can); r.n.textContent = S.gen[i]; r.c.textContent = fmt(cost); r.s.textContent = '+' + k;
                const each = GEN[i].cps * genMult(i) * m; r.d1.textContent = '+' + fmt(each) + L(' bayt/sn her biri', ' bytes/s each');
                const nx = MS.find(x => x > S.gen[i]); r.d2.textContent = L('Toplam ', 'Total ') + fmt(each * S.gen[i]) + '/' + L('sn', 's') + (nx ? ' · ×2 @ ' + nx : '');
            });
            buildUps();
            pu.querySelectorAll('.ty-u').forEach(d => { const u = UP.find(x => x.id === d.dataset.id); d.classList.toggle('can', !!u && S.bytes >= u.cost); });
            buildQuests();
            pq.querySelectorAll('.ty-q').forEach(d => { const q = S.quests[+d.dataset.i]; if (!q) return; const pr = Math.min(1, q.p / q.goal); d.querySelector('.ty-bar i').style.width = (pr * 100) + '%'; d.querySelector('.qr').textContent = '+' + fmt(qReward()); d.classList.toggle('ok', pr >= 1); });
            const canUp = availUps().some(u => S.bytes >= u.cost), g = licGain();
            tabsEl.children[1].querySelector('i').classList.toggle('on', canUp && tab !== 1);
            tabsEl.children[4].querySelector('i').classList.toggle('on', (g >= 5 || PERK.some(p => pk(p.id) < p.cost.length && tp() >= p.cost[pk(p.id)])) && tab !== 4);
            let h = '';
            if (buff.fr > 0) h += `<span class="ty-bf">${AK.esc(L('Çılgınlık ×7', 'Frenzy ×7'))} · ${Math.ceil(buff.fr)}${L('sn', 's')}</span>`;
            if (buff.ck > 0) h += `<span class="ty-bf">${AK.esc(L('Tık ×50', 'Click ×50'))} · ${Math.ceil(buff.ck)}${L('sn', 's')}</span>`;
            if (buff.sale > 0) h += `<span class="ty-bf g">${AK.esc(L('İndirim -%25', 'Sale -25%'))} · ${Math.ceil(buff.sale)}${L('sn', 's')}</span>`;
            if (eBuffs.dataset.h !== h) { eBuffs.dataset.h = h; eBuffs.innerHTML = h; }
            root.classList.toggle('fr', buff.fr > 0); root.classList.toggle('oc', oc.t > 0);
            if (oc.t > 0) { eOct.textContent = 'OVERCLOCK · ' + Math.ceil(oc.t) + L('sn', 's'); eOcf.style.width = '0'; bOc.className = 'ty-ocb act'; }
            else if (oc.cd > 0) { eOct.textContent = 'OVERCLOCK · ' + Math.ceil(oc.cd) + L('sn', 's'); eOcf.style.width = (oc.cd / (ocCd() + ocDur()) * 100) + '%'; bOc.className = 'ty-ocb'; }
            else { eOct.textContent = 'OVERCLOCK (O)'; eOcf.style.width = '0'; bOc.className = 'ty-ocb rdy'; }
            if (tab === 4 || full) {
                pf.querySelector('.f-desc').textContent = L('Tüm üreticilerini ve yükseltmelerini sıfırla; karşılığında kalıcı Lisans kazan. Her lisans üretimi ve tıklamayı +%' + Math.round(licBonus() * 100) + ' artırır ve 1 teknoloji puanı verir. Başarımların ve rekorların korunur.', 'Reset all generators and upgrades in exchange for permanent Licenses. Each license boosts production and clicks by +' + Math.round(licBonus() * 100) + '% and gives 1 tech point. Achievements and records are kept.');
                pf.querySelector('.f-lic').textContent = S.lic; pf.querySelector('.f-bon').textContent = '+' + Math.round(S.lic * licBonus() * 100) + '%'; pf.querySelector('.f-run').textContent = fmt(S.run);
                pf.querySelector('.f-gain').textContent = '+' + g; pf.querySelector('.f-next').textContent = fmt(Math.pow(g + 1, 2) * LIC_DIV); pf.querySelector('.f-tp').textContent = tp(); fBtn.disabled = g < 1;
                buildPerks();
                const st = S.stat; pf.querySelector('.f-stats').innerHTML = [[L('Oyun süresi', 'Play time'), fmtDur(st.time)], [L('Toplam tık', 'Total clicks'), fmt(S.clicks)], [L('Toplam bayt', 'Total bytes'), fmt(S.total)], [L('En yüksek bayt/sn', 'Best bytes/s'), fmt(st.bestCps)], [L('Yakalanan paket', 'Packets caught'), S.gold], [L('Tamamlanan görev', 'Quests done'), st.quests], [L('Overclock', 'Overclocks'), st.oc], [L('Formatla', 'Formats'), S.prestiges]].map(a => `<span>${AK.esc(a[0])}</span><b>${AK.esc(a[1])}</b>`).join('');
            }
        }
        function save() { S.last = Date.now(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {  } }

        const bits = []; let bw = 0, bh = 0;
        function sizeBg() { bw = left.clientWidth; bh = left.clientHeight; if (bw && bh && (bg.width !== bw || bg.height !== bh)) { bg.width = bw; bg.height = bh; } }
        function drawBg(dt) {
            if (!bw || !bh) return; const c = bg.getContext('2d'); const want = Math.min(80, Math.round(10 + Math.log10(cpsNow() + 1) * 9) + (oc.t > 0 ? 25 : 0));
            while (bits.length < want) bits.push({ x: Math.random() * bw, y: Math.random() * bh, v: 14 + Math.random() * 40, c: Math.random() < .5 ? '0' : '1', a: .08 + Math.random() * .22, s: 10 + Math.random() * 6 });
            if (bits.length > want) bits.length = want;
            c.clearRect(0, 0, bw, bh); const sp = oc.t > 0 ? 3.2 : buff.fr > 0 ? 2 : 1, col = oc.t > 0 ? '125,211,252' : buff.fr > 0 ? '251,113,133' : '251,191,36';
            for (const b of bits) { b.y -= b.v * sp * dt; if (b.y < -14) { b.y = bh + 10; b.x = Math.random() * bw; b.c = Math.random() < .5 ? '0' : '1'; } c.font = '700 ' + b.s + 'px monospace'; c.fillStyle = 'rgba(' + col + ',' + b.a + ')'; c.fillText(b.c, b.x, b.y); }
        }
        let bgLast = performance.now();
        function bgLoop(now) { if (dead) return; raf = requestAnimationFrame(bgLoop); if (now - bgLast < 33) return; const dt = Math.min(.1, (now - bgLast) / 1000); bgLast = now; if (document.hidden || !AK.isActive(host)) return; drawBg(dt); }

        function tick() {
            if (dead) return; const now = performance.now(); const dt = Math.min(1, (now - last) / 1000); last = now;
            ['fr', 'ck', 'sale'].forEach(k => { if (buff[k] > 0) buff[k] = Math.max(0, buff[k] - dt); }); if (oc.t > 0) oc.t = Math.max(0, oc.t - dt); if (oc.cd > 0) oc.cd = Math.max(0, oc.cd - dt);
            const c = cpsNow(); earn(c * dt); S.stat.time += dt; if (c > S.stat.bestCps) S.stat.bestCps = c;
            if (pk('auto') > 0) { autoAcc += dt * pk('auto'); while (autoAcc >= 1) { autoAcc -= 1; earn(clickVal() * 0.5); } }
            achT += dt; if (achT >= 1) { achT = 0; checkAch(); }
            qT += dt; if (qT >= .5) { qT = 0; checkQuests(); }
            saveT += dt; if (saveT >= 8) { saveT = 0; save(); }
            repT += dt; if (repT >= 45) { repT = 0; AK.report('tycoon', S.total); }
            newsT -= dt; if (newsT <= 0) { newsT = 9; const el = NEWS.filter(n => S.total >= n[0]); const n = el[Math.floor(Math.random() * el.length)]; eNews.style.animation = 'none'; void eNews.offsetWidth; eNews.style.animation = ''; eNews.textContent = nm(n[1]); }
            if (goldEl) { goldLife -= dt; if (goldLife <= 0) { goldEl.remove(); goldEl = null; } }
            else { goldT -= dt; if (goldT <= 0) { goldT = (50 + Math.random() * 70) * Math.pow(0.85, pk('gold')); if (AK.isActive(host)) spawnGold(); } }
            refresh(false);
        }

        (function offline() {
            const el = (Date.now() - (S.last || Date.now())) / 1000;
            if (el >= 120 && rawCps() > 0) {
                const sec = Math.min(el, offCap()), gain = rawCps() * sec * offRate(); earn(gain);
                AK.overlay(root, {
                    icon: ic('cpu', 36), title: L('Tekrar hoş geldin!', 'Welcome back!'), sub: L('Sen yokken sistemin çalışmaya devam etti.', 'Your system kept running while you were away.'),
                    stats: [[L('Süre', 'Away'), fmtDur(el)], [L('Kazanç', 'Earned'), '+' + fmt(gain)]],
                    buttons: [{ label: L('Topla', 'Collect'), icon: 'check', pri: true, fn: () => { AK.closeOverlay(root); AK.sound.play('gold'); } }]
                });
            }
            S.last = Date.now();
        })();

        core.addEventListener('pointerdown', (e) => { e.preventDefault(); clickCore(e); });
        core.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) clickCore(null); } });
        bOc.onclick = useOc;
        const kd = (e) => {
            if (!AK.isActive(host) || e.ctrlKey || e.metaKey || e.altKey || root.querySelector('.ak-ov')) return;
            const t = e.target; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
            if (e.key === ' ' && !(t && t.tagName === 'BUTTON')) { e.preventDefault(); if (!e.repeat) clickCore(null); return; }
            if (/^[1-8]$/.test(e.key)) { const i = +e.key - 1; if (!gRows[i].el.classList.contains('lock')) buyGen(i); return; }
            if (e.key === 'o' || e.key === 'O') { useOc(); return; } if (e.key === 'u' || e.key === 'U') { buyAllUps(); }
        };
        document.addEventListener('keydown', kd);
        const fit = () => {
            const w = root.clientWidth, h = root.clientHeight; if (!w || !h) return; const wide = w >= 720; root.classList.toggle('wide', wide);
            const lw = wide ? w * 0.42 : w, lh = wide ? h : h * 0.48;
            cw.style.setProperty('--cs', Math.max(84, Math.min(wide ? Math.min(lw * 0.42, lh * 0.3) : Math.min(lh * 0.3, lw * 0.34), 210)) + 'px'); sizeBg();
        };
        const ro = new ResizeObserver(fit); ro.observe(root); fit();
        const onUnload = () => save(); window.addEventListener('beforeunload', onUnload);

        fillQuests(); buildAch(); showTab(); refresh(true); checkAch(); eNews.textContent = nm(NEWS[0][1]);
        tickIv = setInterval(tick, 100); raf = requestAnimationFrame(bgLoop);
        return { destroy() { dead = true; clearInterval(tickIv); cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('keydown', kd); window.removeEventListener('beforeunload', onUnload); save(); AK.report('tycoon', S.total); } };
    }

    let inst = null;
    LiteApps.register('tycoon', {
        setup: (win, body) => { body.style.overflow = 'hidden'; body.style.padding = '0'; if (inst) inst.destroy(); inst = create(body); },
        teardown: () => { if (inst) inst.destroy(); inst = null; }
    });
})();
