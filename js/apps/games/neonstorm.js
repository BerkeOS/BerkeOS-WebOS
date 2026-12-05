const NeonStorm = (function () {
    'use strict';

    const SAVE_KEY = 'neonstorm_save_v1';
    const LI = { tr: 0, en: 1, de: 2, fr: 3 };
    function li() { let l = 'tr'; try { if (typeof getCurrentLang === 'function') l = getCurrentLang(); } catch (e) {  } return LI[l] != null ? LI[l] : 1; }

    const S = {
        sandbox: ['Sandbox', 'Sandbox'], sbK: ['DENEME ALANI', 'TEST ARENA'],
        sbH: ['Her şeyi kendin ayarla. Boş bıraktığın kutu karakterin varsayılanını kullanır; sayılara üst sınır yok.', 'Tune everything yourself. Blank boxes use the class default; numbers have no upper limit.'],
        sbNoRew: ['Sandbox: BerkeCoin, skor ve başarım kazanılmaz.', 'Sandbox: no BerkeCoin, score or achievements are earned.'],
        sbPlayer: ['OYUNCU', 'PLAYER'], sbEnemy: ['DÜŞMANLAR', 'ENEMIES'], sbWorld: ['BAŞLANGIÇ', 'START'], sbUps: ['BAŞLANGIÇ GÜÇLENDİRMELERİ (seviye)', 'STARTING UPGRADES (level)'], sbDef: ['sınıf', 'class'],
        f_cls: ['Karakter', 'Class'], f_hp: ['Maks. can', 'Max HP'], f_dmg: ['Hasar', 'Damage'], f_spd: ['Hız', 'Speed'], f_rate: ['Atış aralığı (sn)', 'Fire interval (s)'], f_bspd: ['Mermi hızı', 'Bullet speed'], f_bsize: ['Mermi boyu', 'Bullet size'],
        f_crit: ['Kritik şansı %', 'Crit chance %'], f_armor: ['Zırh %', 'Armor %'], f_mag: ['Mıknatıs menzili', 'Magnet range'], f_extra: ['Ek mermi (maks 100)', 'Extra bullets (max 100)'], f_regen: ['Can yenileme /sn', 'Regen /s'],
        f_eHp: ['Düşman canı x', 'Enemy HP x'], f_eDmg: ['Düşman hasarı x', 'Enemy damage x'], f_eSpd: ['Düşman hızı x', 'Enemy speed x'], f_bHp: ['Boss canı x', 'Boss HP x'], f_bDmg: ['Boss hasarı x', 'Boss damage x'],
        f_spawn: ['Doğuş hızı x (0 = yok)', 'Spawn rate x (0 = none)'], f_wave: ['Başlangıç dalgası', 'Start wave'], f_god: ['Ölümsüzlük', 'Invincible'], f_boss: ['Boss çıksın', 'Spawn bosses'], f_events: ['Rastgele olaylar', 'Random events'],
        sbReset: ['Varsayılan', 'Reset'], sbGo: ['Sandbox\'ı başlat', 'Start Sandbox'], t_sb: ['Sandbox • B: boss  N: 10 düşman  K: hepsini yok et', 'Sandbox • B: boss  N: 10 enemies  K: clear all'],
        kicker: ['ARCADE • HAYATTA KALMA', 'ARCADE • SURVIVAL', 'ARCADE • ÜBERLEBEN', 'ARCADE • SURVIE'],
        sub: ['Neon şehrin son savunucusu sensin. Düşmanları alt et, kristalleri topla, güçlen ve boss\'ları devir. Skorun BerkeCoin\'e dönüşür!',
            'You are the last defender of the neon city. Crush enemies, collect crystals, grow stronger and take down the bosses. Your score turns into BerkeCoin!',
            'Du bist der letzte Verteidiger der Neonstadt. Besiege Gegner, sammle Kristalle, werde stärker und stürze die Bosse. Dein Score wird zu BerkeCoin!',
            'Tu es le dernier défenseur de la ville néon. Écrase les ennemis, récolte les cristaux, deviens plus fort et abats les boss. Ton score devient des BerkeCoin !'],
        start: ['OYNA', 'PLAY', 'SPIELEN', 'JOUER'], how: ['NASIL OYNANIR?', 'HOW TO PLAY', 'SPIELANLEITUNG', 'COMMENT JOUER'],
        shop: ['DÜKKAN', 'SHOP', 'SHOP', 'BOUTIQUE'], back: ['GERİ', 'BACK', 'ZURÜCK', 'RETOUR'],
        resume: ['DEVAM ET', 'RESUME', 'WEITER', 'REPRENDRE'], menu: ['ANA MENÜ', 'MAIN MENU', 'HAUPTMENÜ', 'MENU PRINCIPAL'],
        again: ['TEKRAR OYNA', 'PLAY AGAIN', 'NOCHMAL', 'REJOUER'],
        paused: ['DURAKLATILDI', 'PAUSED', 'PAUSIERT', 'EN PAUSE'], pauseK: ['SİSTEM BEKLEMEDE', 'SYSTEM ON HOLD', 'SYSTEM WARTET', 'SYSTÈME EN ATTENTE'],
        hp: ['CAN', 'HEALTH', 'LEBEN', 'VIE'], wave: ['DALGA', 'WAVE', 'WELLE', 'VAGUE'], score: ['SKOR', 'SCORE', 'PUNKTE', 'SCORE'],
        lvl: ['SEV. {n}', 'LV {n}', 'LV {n}', 'NIV {n}'], best: ['REKOR', 'BEST', 'REKORD', 'RECORD'], foes: ['Düşman: {n}', 'Enemies: {n}', 'Gegner: {n}', 'Ennemis : {n}'],
        diff: ['ZORLUK', 'DIFFICULTY', 'SCHWIERIGKEIT', 'DIFFICULTÉ'],
        d1: ['RAHAT', 'CHILL', 'ENTSPANNT', 'DÉTENDU'], d2: ['KOLAY', 'EASY', 'LEICHT', 'FACILE'], d3: ['DENGELİ', 'BALANCED', 'AUSGEWOGEN', 'ÉQUILIBRÉ'],
        d4: ['ZOR', 'HARD', 'SCHWER', 'DIFFICILE'], d5: ['KABUS', 'NIGHTMARE', 'ALBTRAUM', 'CAUCHEMAR'],
        coinx: ['BerkeCoin çarpanı: x{m}', 'BerkeCoin multiplier: x{m}', 'BerkeCoin-Multiplikator: x{m}', 'Multiplicateur BerkeCoin : x{m}'],
        chars: ['KARAKTER', 'CHARACTER', 'CHARAKTER', 'PERSONNAGE'],
        c_striker: ['AVCI', 'STRIKER', 'JÄGER', 'CHASSEUR'], cd_striker: ['Dengeli, her işe yarar.', 'Balanced all-rounder.', 'Ausgewogener Allrounder.', 'Polyvalent et équilibré.'],
        c_tank: ['KALE', 'BULWARK', 'BOLLWERK', 'REMPART'], cd_tank: ['Çok dayanıklı ama yavaş. Şok dalgasıyla başlar.', 'Very sturdy but slower. Starts with a shockwave.', 'Sehr robust, aber langsamer. Startet mit Schockwelle.', 'Très robuste mais plus lent. Commence avec une onde de choc.'],
        c_phantom: ['HAYALET', 'PHANTOM', 'PHANTOM', 'FANTÔME'], cd_phantom: ['Hızlı ve kritik odaklı ama kırılgan.', 'Fast and crit-focused, but fragile.', 'Schnell und krit-fokussiert, aber zerbrechlich.', 'Rapide et axé critique, mais fragile.'],
        unlock: ['{n} BerkeCoin', '{n} BerkeCoin', '{n} BerkeCoin', '{n} BerkeCoin'], selected: ['SEÇİLİ', 'SELECTED', 'GEWÄHLT', 'CHOISI'],
        unlocked: ['Karakter açıldı!', 'Character unlocked!', 'Charakter freigeschaltet!', 'Personnage débloqué !'],
        noCoin: ['Yetersiz BerkeCoin', 'Not enough BerkeCoin', 'Nicht genug BerkeCoin', 'Pas assez de BerkeCoin'],
        balance: ['Bakiye', 'Balance', 'Guthaben', 'Solde'], max: ['MAKS', 'MAX', 'MAX', 'MAX'], lvtxt: ['Sv {a}/{b}', 'Lv {a}/{b}', 'St. {a}/{b}', 'Niv {a}/{b}'],
        shopK: ['KALICI GÜÇLENDİRME', 'PERMANENT UPGRADES', 'DAUERHAFTE UPGRADES', 'AMÉLIORATIONS PERMANENTES'],
        shopH: ['BerkeCoin ile her oyunda geçerli bonuslar al.', 'Spend BerkeCoin on bonuses that apply to every run.', 'Gib BerkeCoin für Boni aus, die in jedem Run gelten.', 'Dépense des BerkeCoin pour des bonus valables à chaque partie.'],
        m_hp: ['Zırhlı Çekirdek', 'Armored Core', 'Panzerkern', 'Noyau blindé'], md_hp: ['Başlangıç canı +%10 / seviye', 'Starting health +10% per level', 'Start-Leben +10 % pro Stufe', 'PV de départ +10 % par niveau'],
        m_dmg: ['Plazma Namlusu', 'Plasma Barrel', 'Plasmalauf', 'Canon plasma'], md_dmg: ['Hasar +%8 / seviye', 'Damage +8% per level', 'Schaden +8 % pro Stufe', 'Dégâts +8 % par niveau'],
        m_spd: ['İyon Botları', 'Ion Boots', 'Ionenstiefel', 'Bottes ioniques'], md_spd: ['Hız +%5 / seviye', 'Speed +5% per level', 'Tempo +5 % pro Stufe', 'Vitesse +5 % par niveau'],
        m_mag: ['Kristal Çekimi', 'Crystal Pull', 'Kristallsog', 'Attraction de cristaux'], md_mag: ['Toplama menzili +%15 / seviye', 'Pickup range +15% per level', 'Sammelreichweite +15 % pro Stufe', 'Portée de collecte +15 % par niveau'],
        m_xp: ['Veri Emici', 'Data Siphon', 'Datensauger', 'Siphon de données'], md_xp: ['Deneyim +%10 / seviye', 'XP gain +10% per level', 'XP +10 % pro Stufe', 'XP +10 % par niveau'],
        m_coin: ['Coin Madeni', 'Coin Mine', 'Coin-Mine', 'Mine de coins'], md_coin: ['Kazanılan BerkeCoin +%15 / seviye', 'BerkeCoin earned +15% per level', 'Verdiente BerkeCoin +15 % pro Stufe', 'BerkeCoin gagnés +15 % par niveau'],
        runs: ['OYUN', 'RUNS', 'SPIELE', 'PARTIES'], bwave: ['EN İYİ DALGA', 'BEST WAVE', 'BESTE WELLE', 'MEILLEURE VAGUE'], tkills: ['TOPLAM ÖLDÜRME', 'TOTAL KILLS', 'KILLS GESAMT', 'KILLS TOTAUX'],
        how_pc: ['Bilgisayar: WASD / oklar ile hareket et, fareyle nişan al (ateş otomatik), Boşluk ile atıl, Esc duraklat, M sesi kapat.', 'Desktop: WASD / arrows to move, mouse to aim (auto-fire), Space to dash, Esc to pause, M to mute.', 'PC: WASD / Pfeile bewegen, Maus zielt (Autofeuer), Leertaste = Dash, Esc = Pause, M = Ton.', 'PC : WASD / flèches pour bouger, souris pour viser (tir auto), Espace pour dasher, Échap pause, M son.'],
        how_touch: ['Dokunmatik: ekranı sürükleyerek hareket et, ATIL düğmesine dokun.', 'Touch: drag on the screen to move, tap the DASH button.', 'Touch: zum Bewegen ziehen, DASH-Taste antippen.', 'Tactile : glisse pour te déplacer, touche le bouton DASH.'],
        how_tip: ['İpucu: Kombo yap, güç toplayıcıları kap, her 3 dalgada bir boss gelir. Skorun BerkeCoin kazandırır; Dükkan\'dan kalıcı güçlendirme al.', 'Tip: chain kills for combos, grab power-ups, a boss arrives every 3 waves. Your score earns BerkeCoin; spend it in the Shop for permanent upgrades.', 'Tipp: Kombos aufbauen, Power-ups schnappen, alle 3 Wellen kommt ein Boss. Dein Score bringt BerkeCoin, die du im Shop ausgibst.', 'Astuce : enchaîne les kills pour les combos, prends les bonus, un boss arrive toutes les 3 vagues. Ton score rapporte des BerkeCoin à dépenser en boutique.'],
        dash: ['ATIL', 'DASH', 'DASH', 'DASH'],
        upK: ['SİSTEM GELİŞTİRMESİ', 'SYSTEM UPGRADE', 'SYSTEM-UPGRADE', 'AMÉLIORATION SYSTÈME'], upT: ['SEVİYE ATLADIN!', 'LEVEL UP!', 'LEVEL UP!', 'NIVEAU SUPÉRIEUR !'],
        upH: ['Bir geliştirme seç (1-3 tuşları).', 'Pick an upgrade (keys 1-3).', 'Wähle ein Upgrade (Tasten 1–3).', 'Choisis une amélioration (touches 1-3).'],
        u_damage: ['GÜÇLÜ ATIŞ', 'POWER SHOT', 'KRAFTSCHUSS', 'TIR PUISSANT'], ud_damage: ['Hasar %25 artar.', 'Damage +25%.', 'Schaden +25 %.', 'Dégâts +25 %.'],
        u_speed: ['HIZ TAKVİYESİ', 'SPEED BOOST', 'TEMPO-SCHUB', 'BOOST DE VITESSE'], ud_speed: ['Hareket hızı %15 artar.', 'Move speed +15%.', 'Tempo +15 %.', 'Vitesse +15 %.'],
        u_rapid: ['HIZLI TETİK', 'RAPID FIRE', 'SCHNELLFEUER', 'TIR RAPIDE'], ud_rapid: ['Daha sık ateş edersin.', 'You fire faster.', 'Du feuerst schneller.', 'Tu tires plus vite.'],
        u_health: ['ONARIM', 'REPAIR', 'REPARATUR', 'RÉPARATION'], ud_health: ['Maks. can +35 ve tam iyileşme.', 'Max HP +35 and a full heal.', 'Max-Leben +35 und volle Heilung.', 'PV max +35 et soin complet.'],
        u_magnet: ['MIKNATIS', 'MAGNET', 'MAGNET', 'AIMANT'], ud_magnet: ['Kristalleri daha uzaktan çekersin.', 'Pull crystals from farther away.', 'Zieht Kristalle aus größerer Entfernung an.', 'Attire les cristaux de plus loin.'],
        u_extra: ['ÇOKLU ATIŞ', 'MULTI SHOT', 'MEHRFACHSCHUSS', 'TIR MULTIPLE'], ud_extra: ['Her atışta +1 mermi.', '+1 projectile per shot.', '+1 Projektil pro Schuss.', '+1 projectile par tir.'],
        u_bullet: ['HIZLI MERMİ', 'FAST ROUNDS', 'SCHNELLE GESCHOSSE', 'BALLES RAPIDES'], ud_bullet: ['Mermiler hızlanır ve büyür.', 'Faster, bigger bullets.', 'Schnellere, größere Geschosse.', 'Balles plus rapides et plus grosses.'],
        u_armor: ['KALKAN', 'BARRIER', 'BARRIERE', 'BARRIÈRE'], ud_armor: ['Aldığın hasar %12 azalır.', 'Damage taken -12%.', 'Erlittener Schaden -12 %.', 'Dégâts subis -12 %.'],
        u_crit: ['KRİTİK', 'CRITICAL', 'KRITISCH', 'CRITIQUE'], ud_crit: ['Kritik şansı %10 artar.', 'Crit chance +10%.', 'Krit-Chance +10 %.', 'Chance critique +10 %.'],
        u_regen: ['YENİLENME', 'REGEN', 'REGENERATION', 'RÉGÉNÉRATION'], ud_regen: ['Saniyede 1.5 can yenilenir.', 'Regenerate 1.5 HP per second.', 'Regeneriert 1,5 LP pro Sekunde.', 'Régénère 1,5 PV par seconde.'],
        u_dash: ['ATILMA USTASI', 'DASH MASTER', 'DASH-MEISTER', 'MAÎTRE DU DASH'], ud_dash: ['Atılma daha hızlı yenilenir.', 'Dash recharges faster.', 'Dash lädt schneller auf.', 'Le dash se recharge plus vite.'],
        u_lifesteal: ['ENERJİ HASADI', 'ENERGY HARVEST', 'ENERGIEERNTE', 'MOISSON D\'ÉNERGIE'], ud_lifesteal: ['Düşman indirince iyileşme şansı.', 'Chance to heal on every kill.', 'Chance auf Heilung bei jedem Kill.', 'Chance de soin à chaque kill.'],
        u_orbit: ['YÖRÜNGE BIÇAKLARI', 'ORBIT BLADES', 'KREISKLINGEN', 'LAMES ORBITALES'], ud_orbit: ['Etrafında dönen bıçaklar düşmanları keser.', 'Blades spin around you and slice enemies.', 'Klingen kreisen um dich und schneiden Gegner.', 'Des lames tournent autour de toi et tranchent les ennemis.'],
        u_nova: ['ŞOK DALGASI', 'SHOCKWAVE', 'SCHOCKWELLE', 'ONDE DE CHOC'], ud_nova: ['Periyodik patlama düşmanları yaralar ve iter.', 'A periodic blast hurts and pushes enemies.', 'Eine periodische Explosion verletzt und stößt Gegner zurück.', 'Une explosion périodique blesse et repousse les ennemis.'],
        u_chain: ['ZİNCİR ŞİMŞEK', 'CHAIN LIGHTNING', 'KETTENBLITZ', 'FOUDRE EN CHAÎNE'], ud_chain: ['İsabetler yakındaki düşmana sıçrar.', 'Hits arc to nearby enemies.', 'Treffer springen auf nahe Gegner über.', 'Les tirs rebondissent sur les ennemis proches.'],
        u_pierce: ['DELİCİ MERMİ', 'PIERCING ROUNDS', 'DURCHSCHLAG', 'BALLES PERFORANTES'], ud_pierce: ['Mermiler +1 düşmanı deler.', 'Bullets pierce +1 enemy.', 'Geschosse durchbohren +1 Gegner.', 'Les balles percent +1 ennemi.'],
        ev_meteor: ['METEOR YAĞMURU', 'METEOR SHOWER', 'METEORREGEN', 'PLUIE DE MÉTÉORES'], ev_doublexp: ['ÇİFTE ENERJİ', 'DOUBLE ENERGY', 'DOPPELTE ENERGIE', 'ÉNERGIE DOUBLE'],
        ev_swarm: ['SÜRÜ SALDIRISI', 'SWARM ATTACK', 'SCHWARMANGRIFF', 'ATTAQUE D\'ESSAIM'], ev_mutants: ['MUTASYON', 'MUTATION', 'MUTATION', 'MUTATION'],
        ev_speedsters: ['HIZLI DÜŞMANLAR', 'FAST ENEMIES', 'SCHNELLE GEGNER', 'ENNEMIS RAPIDES'], ev_supply: ['İKMAL PAKETİ', 'SUPPLY DROP', 'NACHSCHUB', 'LARGAGE'],
        ev_overdrive: ['AŞIRI YÜK', 'OVERDRIVE', 'OVERDRIVE', 'SURCHARGE'], ev_armored: ['ZIRHLI SALDIRI', 'ARMORED ASSAULT', 'PANZERANGRIFF', 'ASSAUT BLINDÉ'],
        pk_heal: ['ONARIM!', 'REPAIR!', 'REPARATUR!', 'RÉPARATION !'], pk_shield: ['KALKAN!', 'SHIELD!', 'SCHILD!', 'BOUCLIER !'], pk_nuke: ['NÜKLEER PATLAMA!', 'NUKE!', 'NUKE!', 'NUKE !'],
        pk_freeze: ['DONDURMA!', 'FREEZE!', 'EINFRIEREN!', 'GEL !'], pk_vac: ['KRİSTAL ÇEKİMİ!', 'CRYSTAL PULL!', 'KRISTALLSOG!', 'ASPIRATION !'], pk_over: ['AŞIRI YÜK!', 'OVERDRIVE!', 'OVERDRIVE!', 'SURCHARGE !'],
        t_wave: ['DALGA {n} — DÜŞMANLAR GÜÇLENİYOR!', 'WAVE {n} — ENEMIES GROW STRONGER!', 'WELLE {n} — GEGNER WERDEN STÄRKER!', 'VAGUE {n} — LES ENNEMIS SE RENFORCENT !'],
        t_go: ['DALGA 1 — ZORLUK {n}/10', 'WAVE 1 — DIFFICULTY {n}/10', 'WELLE 1 — SCHWIERIGKEIT {n}/10', 'VAGUE 1 — DIFFICULTÉ {n}/10'],
        t_boss: ['BOSS GELİYOR!', 'BOSS INCOMING!', 'BOSS NAHT!', 'BOSS EN APPROCHE !'], t_bossdown: ['BOSS YENİLDİ!', 'BOSS DEFEATED!', 'BOSS BESIEGT!', 'BOSS VAINCU !'],
        t_elite: ['ELİT AVCI GELİYOR!', 'ELITE HUNTER INCOMING!', 'ELITE-JÄGER NAHT!', 'CHASSEUR D\'ÉLITE EN APPROCHE !'], t_evend: ['EVENT BİTTİ', 'EVENT OVER', 'EVENT VORBEI', 'ÉVÉNEMENT TERMINÉ'],
        combo: ['KOMBO x{n}', 'COMBO x{n}', 'KOMBO x{n}', 'COMBO x{n}'],
        goK: ['SİNYAL KAYBEDİLDİ', 'SIGNAL LOST', 'SIGNAL VERLOREN', 'SIGNAL PERDU'], goT: ['OYUN BİTTİ', 'GAME OVER', 'SPIEL VORBEI', 'PARTIE TERMINÉE'],
        newBest: ['YENİ REKOR!', 'NEW RECORD!', 'NEUER REKORD!', 'NOUVEAU RECORD !'], kills: ['YOK EDİLEN', 'KILLS', 'ABGESCHOSSEN', 'ÉLIMINÉS'],
        time: ['SÜRE', 'TIME', 'ZEIT', 'TEMPS'], mcombo: ['EN İYİ KOMBO', 'BEST COMBO', 'BESTE KOMBO', 'MEILLEUR COMBO'], boss: ['BOSS', 'BOSS', 'BOSS', 'BOSS'],
        earned: ['KAZANILAN BERKECOIN', 'BERKECOIN EARNED', 'VERDIENTE BERKECOIN', 'BERKECOIN GAGNÉS'],
        formula: ['Skor, dalga, boss ve öldürme sayısına göre hesaplanır.', 'Based on score, wave, bosses and kills.', 'Berechnet aus Score, Welle, Bossen und Kills.', 'Calculé selon le score, la vague, les boss et les kills.'],
        u_execute: ['İDAM', 'EXECUTE', 'HINRICHTUNG', 'EXÉCUTION'], ud_execute: ['Canı %7 altına düşen düşmanlar anında ölür (seviye başına +%7).', 'Enemies below 7% health die instantly (+7% per level).', 'Gegner unter 7 % Leben sterben sofort (+7 % pro Stufe).', 'Les ennemis sous 7 % de PV meurent (+7 % par niveau).'],
        u_scholar: ['BİLGE', 'SCHOLAR', 'GELEHRTER', 'ÉRUDIT'], ud_scholar: ['Kristallerden %15 daha fazla XP kazanırsın.', 'Gain 15% more XP from crystals.', '15 % mehr XP aus Kristallen.', 'Gagne 15 % d\'XP en plus des cristaux.'],
        u_frost: ['BUZ MERMİSİ', 'FROST ROUNDS', 'FROSTGESCHOSSE', 'BALLES GLACÉES'], ud_frost: ['Vurulan düşmanlar yavaşlar.', 'Enemies you hit are slowed.', 'Getroffene Gegner werden verlangsamt.', 'Les ennemis touchés sont ralentis.'],
        u_splash: ['PATLAYICI UÇ', 'BLAST TIPS', 'SPLITTERKUGELN', 'BALLES EXPLOSIVES'], ud_splash: ['Mermiler çarptığı yerde alan hasarı verir.', 'Bullets deal area damage on impact.', 'Geschosse verursachen Flächenschaden.', 'Les balles infligent des dégâts de zone.'],
        u_berserk: ['BERSERK', 'BERSERK', 'BERSERKER', 'BERSERK'], ud_berserk: ['Canın %50 altındayken hasarın artar.', 'Deal more damage below 50% health.', 'Mehr Schaden bei unter 50 % Leben.', 'Plus de dégâts sous 50 % de PV.'],
        u_aegis: ['KALKAN ÇEKİRDEĞİ', 'AEGIS CORE', 'AEGIS-KERN', 'NOYAU ÉGIDE'], ud_aegis: ['Belli aralıklarla kısa süreli kalkan açılır.', 'A brief shield activates periodically.', 'Ein kurzer Schild aktiviert sich regelmäßig.', 'Un bouclier bref s\'active périodiquement.'],
        u_lucky: ['ŞANS', 'LUCK', 'GLÜCK', 'CHANCE'], ud_lucky: ['Güç düşme şansı artar.', 'Power-ups drop more often.', 'Power-ups fallen häufiger.', 'Les bonus tombent plus souvent.'],
        u_blink: ['ATILIM DARBESİ', 'DASH STRIKE', 'STURMSTOSS', 'FRAPPE ÉCLAIR'], ud_blink: ['Atılırken çevrendeki düşmanlara hasar verir.', 'Dashing damages nearby enemies.', 'Dash schadet Gegnern in der Nähe.', 'Le dash blesse les ennemis proches.'],
        u_mine: ['MAYIN', 'MINES', 'MINEN', 'MINES'], ud_mine: ['Arkanda mayın bırakır, düşman basınca patlar.', 'Drops mines behind you that explode on contact.', 'Legt Minen, die bei Kontakt explodieren.', 'Pose des mines qui explosent au contact.'],
        bn3: ['KOVAN', 'HIVE', 'SCHWARM', 'RUCHE'], bn4: ['FIRTINA LORDU', 'STORM LORD', 'STURMHERR', 'SEIGNEUR DE L\'ORAGE'],
        c_volt: ['VOLT', 'VOLT', 'VOLT', 'VOLT'], cd_volt: ['Zincir şimşekle başlar, orta can.', 'Starts with chain lightning, medium health.', 'Startet mit Kettenblitz, mittleres Leben.', 'Commence avec la foudre en chaîne, PV moyens.'],
        c_reaper: ['BİÇİCİ', 'REAPER', 'SENSENMANN', 'FAUCHEUR'], cd_reaper: ['Az can, ağır hasar, enerji hasadıyla başlar.', 'Low health, heavy damage, starts with energy harvest.', 'Wenig Leben, hoher Schaden, startet mit Energieernte.', 'Peu de PV, gros dégâts, commence avec la moisson d\'énergie.'],
        u_drone: ['DRON', 'DRONE', 'DROHNE', 'DRONE'], ud_drone: ['Seni takip eden bir dron düşmanlara ateş eder.', 'A drone follows you and fires at enemies.', 'Eine Drohne folgt dir und beschießt Gegner.', 'Un drone te suit et tire sur les ennemis.'],
        u_bounce: ['RİKOŞE', 'RICOCHET', 'QUERSCHLÄGER', 'RICOCHET'], ud_bounce: ['Mermiler duvarlardan seker.', 'Bullets bounce off the walls.', 'Geschosse prallen von den Wänden ab.', 'Les balles rebondissent sur les murs.'],
        u_thorns: ['DİKENLİ ZIRH', 'THORN ARMOR', 'DORNENPANZER', 'ARMURE ÉPINEUSE'], ud_thorns: ['Sana çarpan düşmanlar hasar alır.', 'Enemies that touch you take damage.', 'Gegner, die dich berühren, nehmen Schaden.', 'Les ennemis qui te touchent subissent des dégâts.'],
        u_revive: ['İKİNCİ NEFES', 'SECOND WIND', 'ZWEITER ATEM', 'SECOND SOUFFLE'], ud_revive: ['Ölünce bir kez %50 canla dirilirsin.', 'Once per run, revive with 50% health.', 'Einmal pro Run mit 50 % Leben wiederbeleben.', 'Une fois par partie, reviens avec 50 % de PV.'],
        t_revive: ['İKİNCİ NEFES!', 'SECOND WIND!', 'ZWEITER ATEM!', 'SECOND SOUFFLE !'],
        ev_blackhole: ['KARA DELİK', 'BLACK HOLE', 'SCHWARZES LOCH', 'TROU NOIR'], ev_goldrush: ['ALTIN HÜCUMU', 'GOLD RUSH', 'GOLDRAUSCH', 'RUÉE VERS L\'OR'],
        ev_thunder: ['YILDIRIM FIRTINASI', 'THUNDERSTORM', 'GEWITTER', 'ORAGE'], ev_bounty: ['KELLE AVI', 'BOUNTY HUNT', 'KOPFGELD', 'CHASSE À LA PRIME'], ev_eclipse: ['TUTULMA', 'ECLIPSE', 'FINSTERNIS', 'ÉCLIPSE'],
        pk_coin: ['BERKECOIN!', 'BERKECOIN!', 'BERKECOIN!', 'BERKECOIN !'], pk_haste: ['HIZLANMA!', 'HASTE!', 'TEMPO!', 'VITESSE !'],
        bn0: ['ÇEKİRDEK', 'CORE', 'KERN', 'NOYAU'], bn1: ['PRİZMA', 'PRISM', 'PRISMA', 'PRISME'], bn2: ['MUHAFIZ', 'WARDEN', 'WÄCHTER', 'GARDIEN'],
        ach: ['BAŞARIMLAR', 'ACHIEVEMENTS', 'ERFOLGE', 'SUCCÈS'], achK: ['HEDEFLER', 'GOALS', 'ZIELE', 'OBJECTIFS'],
        achH: ['Hedefleri tamamla, BerkeCoin ödülünü al.', 'Complete goals and claim BerkeCoin rewards.', 'Erfülle Ziele und hole dir BerkeCoin-Belohnungen.', 'Remplis des objectifs et récupère des BerkeCoin.'],
        claimed: ['ALINDI', 'CLAIMED', 'ERHALTEN', 'RÉCUPÉRÉ'],
        a_kills: ['AVCI', 'HUNTER', 'JÄGER', 'CHASSEUR'], ad_kills: ['Toplam {n} düşman yok et', 'Destroy {n} enemies in total', 'Zerstöre insgesamt {n} Gegner', 'Détruis {n} ennemis au total'],
        a_wave: ['HAYATTA KALAN', 'SURVIVOR', 'ÜBERLEBENDER', 'SURVIVANT'], ad_wave: ['{n}. dalgaya ulaş', 'Reach wave {n}', 'Erreiche Welle {n}', 'Atteins la vague {n}'],
        a_boss: ['BOSS AVCISI', 'BOSS HUNTER', 'BOSSJÄGER', 'CHASSEUR DE BOSS'], ad_boss: ['Toplam {n} boss yen', 'Defeat {n} bosses in total', 'Besiege insgesamt {n} Bosse', 'Vaincs {n} boss au total'],
        a_combo: ['KOMBO USTASI', 'COMBO MASTER', 'KOMBO-MEISTER', 'MAÎTRE DU COMBO'], ad_combo: ['{n} kombo yap', 'Reach a {n} combo', 'Erreiche eine {n}er Kombo', 'Atteins un combo de {n}'],
        a_score: ['REKORTMEN', 'HIGH ROLLER', 'PUNKTEJÄGER', 'CHASSEUR DE SCORE'], ad_score: ['{n} skora ulaş', 'Reach a score of {n}', 'Erreiche {n} Punkte', 'Atteins un score de {n}'],
        a_events: ['FIRTINA AVCISI', 'STORM CHASER', 'STURMJÄGER', 'CHASSEUR D\'ORAGES'], ad_events: ['Toplam {n} event yaşa', 'Experience {n} events in total', 'Erlebe insgesamt {n} Events', 'Vis {n} événements au total']
    };
    function T(k, v) {
        const a = S[k]; let s = a ? (a[li()] || a[1]) : k;
        if (v) for (const x in v) s = s.split('{' + x + '}').join(v[x]);
        return s;
    }
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    const ICO = {
        flask: '<path d="M10 2v7.527a2 2 0 0 1-.211.896L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.069-10.127A2 2 0 0 1 14 9.527V2"/><path d="M8.5 2h7"/><path d="M7 16h10"/>',
        sword: '<path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="M13 19l6-6"/><path d="M16 16l4 4"/><path d="M19 21l2-2"/>',
        wind: '<path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"/><path d="M9.6 4.6A2 2 0 1 1 11 8H2"/><path d="M12.6 19.4A2 2 0 1 0 14 16H2"/>',
        zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
        heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
        magnet: '<path d="m6 15-4-4 6.75-6.77a7.79 7.79 0 0 1 11 11L13 22l-4-4 6.39-6.36a2.14 2.14 0 0 0-3-3L6 15"/><path d="m5 8 4 4"/><path d="m12 15 4 4"/>',
        sparkles: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
        dot: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="1"/>',
        shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
        target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
        sprout: '<path d="M7 20h10"/><path d="M10 20c5.5-2.5.8-6.4 3-10"/><path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z"/><path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z"/>',
        dash: '<path d="M5 12h10"/><path d="m11 6 6 6-6 6"/><path d="M19 5v14"/>',
        orbit: '<circle cx="12" cy="12" r="3"/><circle cx="19" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><path d="M10.4 21.9a10 10 0 0 0 9.94-15.42"/><path d="M13.5 2.1a10 10 0 0 0-9.84 15.42"/>',
        nova: '<circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49"/><path d="M7.76 16.24a6 6 0 0 1 0-8.49"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/><path d="M4.93 19.07a10 10 0 0 1 0-14.14"/>',
        chain: '<path d="m13 2-9 12h7l-1 8 9-12h-7z"/>',
        pierce: '<path d="M3 12h13"/><path d="m12 6 6 6-6 6"/><path d="M21 5v14"/>',
        coin: '<circle cx="12" cy="12" r="9"/><path d="M14.5 9.2c-.4-.8-1.3-1.2-2.5-1.2-1.5 0-2.5.8-2.5 1.9 0 2.6 5 1.3 5 3.9 0 1.1-1 1.9-2.5 1.9-1.2 0-2.1-.5-2.5-1.3"/><path d="M12 6.5V8"/><path d="M12 16v1.5"/>',
        lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
        check: '<path d="m5 12 5 5L20 7"/>', play: '<path d="M6 4l14 8-14 8z"/>', pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
        vol: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/>',
        mute: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="m22 9-6 6"/><path d="m16 9 6 6"/>',
        store: '<path d="M3 9l1.5-5h15L21 9"/><path d="M4 9v11h16V9"/><path d="M9 20v-6h6v6"/>',
        help: '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
        home: '<path d="M3 11 12 3l9 8"/><path d="M5 10v10h14V10"/>', redo: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
        trophy: '<path d="M6 4h12v5a6 6 0 0 1-12 0z"/><path d="M6 6H3v2a3 3 0 0 0 3 3"/><path d="M18 6h3v2a3 3 0 0 1-3 3"/><path d="M12 15v4"/><path d="M8 21h8"/>',
        snow: '<path d="M12 2v20"/><path d="M4 7l16 10"/><path d="M20 7 4 17"/>',
        boom: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3"/><path d="M12 19v3"/><path d="M2 12h3"/><path d="M19 12h3"/><path d="M5 5l2 2"/><path d="M17 17l2 2"/><path d="M19 5l-2 2"/><path d="M5 19l2-2"/>',
        flame: '<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 3-7 1 1 2 2 3 1z"/>',
        clover: '<circle cx="9" cy="9" r="3"/><circle cx="15" cy="9" r="3"/><circle cx="9" cy="15" r="3"/><circle cx="15" cy="15" r="3"/>',
        mine: '<circle cx="12" cy="12" r="5"/><path d="M12 3v3"/><path d="M12 18v3"/><path d="M3 12h3"/><path d="M18 12h3"/>',
        drone: '<circle cx="12" cy="12" r="3"/><path d="M12 2v4"/><path d="M12 18v4"/><path d="M2 12h4"/><path d="M18 12h4"/>',
        bounce: '<path d="M4 4v6l8 10 8-10V4"/>',
        thorns: '<path d="M12 3l2 6 6-1-4 5 4 5-6-1-2 6-2-6-6 1 4-5-4-5 6 1z"/>',
        skull: '<circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><path d="M8 20v2h8v-2"/><path d="M12.5 17h-1"/><path d="M16 20a2 2 0 0 0 1.56-3.25 8 8 0 1 0-11.12 0A2 2 0 0 0 8 20"/>'
    };
    function ic(n, s) { s = s || 20; return '<svg class="ns-ic" viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICO[n] || '') + '</svg>'; }
    const LOGO = '<svg class="ns-logo" viewBox="0 0 128 128" aria-hidden="true"><defs><linearGradient id="nsb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1b2a5e"/><stop offset="1" stop-color="#070a1c"/></linearGradient><linearGradient id="nsz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d6fdff"/><stop offset="1" stop-color="#4dfcff"/></linearGradient></defs><rect width="128" height="128" rx="28" fill="url(#nsb)"/><circle cx="64" cy="64" r="44" fill="none" stroke="#ff4fd8" stroke-width="4" stroke-dasharray="40 14" stroke-linecap="round" opacity=".85"/><circle cx="64" cy="64" r="32" fill="none" stroke="#4dfcff" stroke-width="2" opacity=".4"/><path d="M72 16 38 70h24l-8 42 36-58H66z" fill="url(#nsz)" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>';

    const CLASSES = {
        striker: { hp: 100, spd: 230, dmg: 22, rate: .32, armor: 0, crit: 0, cost: 0, col: '#4dfcff', start: null, dcd: 1.6, ico: 'zap' },
        tank: { hp: 150, spd: 200, dmg: 24, rate: .36, armor: .1, crit: 0, cost: 150, col: '#b36cff', start: 'nova', dcd: 1.9, ico: 'shield' },
        phantom: { hp: 80, spd: 265, dmg: 20, rate: .27, armor: 0, crit: .12, cost: 400, col: '#ff4fd8', start: null, dcd: 1.1, ico: 'wind' },
        volt: { hp: 110, spd: 235, dmg: 19, rate: .30, armor: 0, crit: .05, cost: 700, col: '#fff04d', start: 'chain', dcd: 1.4, ico: 'chain' },
        reaper: { hp: 70, spd: 245, dmg: 30, rate: .38, armor: 0, crit: .1, cost: 1200, col: '#ff4040', start: 'lifesteal', dcd: 1.3, ico: 'skull' }
    };
    const META = ['hp', 'dmg', 'spd', 'mag', 'xp', 'coin'], META_ICO = { hp: 'heart', dmg: 'sword', spd: 'wind', mag: 'magnet', xp: 'sparkles', coin: 'coin' }, META_MAX = 5;
    const ET = {
        chaser: { r: 12, hp: 1, spd: 1, dmg: 1, col: '#ff4f85', val: 10 }, runner: { r: 9, hp: .65, spd: 1.65, dmg: .8, col: '#ffb34f', val: 13 },
        tank: { r: 21, hp: 3.7, spd: .62, dmg: 1.45, col: '#b36cff', val: 28 }, shooter: { r: 14, hp: 1.15, spd: .78, dmg: 1, col: '#4da9ff', val: 22 },
        splitter: { r: 16, hp: 1.7, spd: .82, dmg: 1, col: '#77ffb3', val: 24 }, charger: { r: 13, hp: 1.25, spd: .85, dmg: 1.2, col: '#ff6b32', val: 20 },
        leech: { r: 12, hp: 1.1, spd: .9, dmg: .9, col: '#ff5ce1', val: 22 }, bomber: { r: 14, hp: .9, spd: 1.1, dmg: 0, col: '#ffe14d', val: 20 },
        phaser: { r: 12, hp: .9, spd: .9, dmg: 1.1, col: '#7df9ff', val: 24 }, healer: { r: 13, hp: 1.3, spd: .7, dmg: .6, col: '#9dff7a', val: 30 }, sniper: { r: 12, hp: .85, spd: .6, dmg: 1.6, col: '#ff3d6e', val: 30 },
        golem: { r: 21, hp: 2.8, spd: .5, dmg: 1.4, col: '#b0b8c8', val: 45 }, summoner: { r: 14, hp: 1.2, spd: .6, dmg: .5, col: '#c77dff', val: 40 }, spinner: { r: 13, hp: 1.1, spd: .55, dmg: .7, col: '#ff9f43', val: 35 }
    };
    const UP = {
        damage: ['sword', 8, p => p.damage *= 1.25], speed: ['wind', 5, p => p.speed *= 1.15], rapid: ['zap', 6, p => p.fireRate = Math.max(.095, p.fireRate * .83)],
        health: ['heart', 8, p => { p.maxHp += 35; p.hp = p.maxHp; }], magnet: ['magnet', 5, p => p.magnet += 90], extra: ['sparkles', 4, p => p.extra++],
        bullet: ['dot', 5, p => { p.bulletSpeed *= 1.18; p.bulletSize = Math.min(8, p.bulletSize + .7); }], armor: ['shield', 5, p => p.armor = Math.min(.6, p.armor + .12)],
        crit: ['target', 6, p => p.crit = Math.min(.6, p.crit + .1)], regen: ['sprout', 6, p => p.regen += 1.5], dash: ['dash', 3, () => { }], lifesteal: ['coin', 5, () => { }],
        orbit: ['orbit', 5, () => { }], nova: ['nova', 5, () => { }], chain: ['chain', 5, () => { }], pierce: ['pierce', 4, () => { }],
        drone: ['drone', 4, () => { }], bounce: ['bounce', 3, () => { }], thorns: ['thorns', 4, () => { }], revive: ['heart', 1, () => { }],
        execute: ['skull', 4, () => { }], scholar: ['sparkles', 5, () => { }], frost: ['snow', 4, () => { }], splash: ['boom', 4, () => { }],
        berserk: ['flame', 4, () => { }], aegis: ['shield', 4, () => { }], lucky: ['clover', 4, () => { }], blink: ['dash', 3, () => { }], mine: ['mine', 5, () => { }]
    };
    const EVENTS = ['meteor', 'doublexp', 'swarm', 'mutants', 'speedsters', 'supply', 'overdrive', 'armored', 'blackhole', 'goldrush', 'thunder', 'bounty', 'eclipse'];
    const PK = { heal: ['#4cff9a', '+'], shield: ['#4dfcff', 'S'], nuke: ['#ff7a45', 'N'], freeze: ['#9fd4ff', '*'], vac: ['#d98cff', 'M'], over: ['#ffe14d', 'O'], coin: ['#ffd24d', '$'], haste: ['#7dffb0', '>'] };
    const PKS = Object.keys(PK);
    const ACH = {
        kills: [() => sv.kills, 500, 50], wave: [() => sv.bestWave, 10, 100], boss: [() => sv.stat.boss, 3, 80],
        combo: [() => sv.stat.combo, 30, 60], score: [() => sv.best, 10000, 120], events: [() => sv.stat.events, 20, 60]
    };

    function loadSave() {
        let d = {}; try { d = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') || {}; } catch (e) { d = {}; }
        const m = { hp: 0, dmg: 0, spd: 0, mag: 0, xp: 0, coin: 0 };
        META.forEach(k => { m[k] = Math.max(0, Math.min(META_MAX, (d.meta && d.meta[k]) | 0)); });
        const un = Object.assign({ striker: 1 }, d.unlocked || {}); un.striker = 1;
        return { best: +d.best || 0, bestWave: +d.bestWave || 0, runs: +d.runs || 0, kills: +d.kills || 0, cls: CLASSES[d.cls] && un[d.cls] ? d.cls : 'striker',
            diff: Math.max(1, Math.min(10, +d.diff || 5)), mute: !!d.mute, unlocked: un, meta: m, sb: (d.sb && typeof d.sb === 'object') ? d.sb : {},
            stat: { boss: +(d.stat && d.stat.boss) || 0, combo: +(d.stat && d.stat.combo) || 0, events: +(d.stat && d.stat.events) || 0 }, ach: Object.assign({}, d.ach || {}) };
    }
    let sv = loadSave();
    function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(sv)); } catch (e) {  } }
    const coins = () => { try { return BerkeCoin.get(); } catch (e) { return 0; } };

    let host = null, root = null, cv = null, cx = null, uiEl = null, hud = {}, ro = null, raf = 0, last = 0, noteT = 0;
    let W = 640, H = 480, DPR = 1, state = 'menu', screen = 'menu';
    let player, enemies = [], bullets = [], ebullets = [], gems = [], pickups = [], parts = [], floats = [], rings = [], arcs = [], stars = [];
    let keys = {}, mouse = { x: 0, y: 0, active: false }, joy = null, coarse = false;
    let elapsed = 0, score = 0, kills = 0, wave = 1, level = 1, xp = 0, xpNeed = 8, pending = 0, spawnT = 0, shotT = 0, shake = 0, toastT = 0;
    let eventT = 0, ev = null, evLeft = 0, bonusXp = 1, eliteT = 0, bossN = 0, bossKills = 0, dashCd = 0, invuln = 0, up = {}, orbA = 0, novaT = 0;
    let combo = 0, comboT = 0, maxCombo = 0, shieldT = 0, freezeT = 0, overT = 0, newBest = false, lastRew = 0, sfxT = 0, diff = 5, cls = 'striker', won = false;
    let runCoin = 0, hasteT = 0, evSeen = 0, droneA = 0, droneT = 0, aegisT = 0, mineT = 0, droneF = false, mines = [];
    let ac = null, sbx = null;

    const rand = (a, b) => Math.random() * (b - a) + a, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const lv = (id) => up[id] || 0;

    function beep(f, d, type, vol, slide) {
        if (sv.mute) return;
        try {
            if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
            if (ac.state === 'suspended') ac.resume();
            const o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime;
            o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, slide), t0 + d);
            g.gain.setValueAtTime(vol || .04, t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + d);
            o.connect(g); g.connect(ac.destination); o.start(t0); o.stop(t0 + d);
        } catch (e) {  }
    }
    const sfx = {
        kill() { const n = performance.now(); if (n - sfxT < 55) return; sfxT = n; beep(260 + Math.random() * 120, .08, 'square', .025, 120); },
        hit() { beep(140, .16, 'sawtooth', .05, 60); }, gem() { beep(880, .05, 'sine', .02); }, level() { beep(520, .12, 'triangle', .05); setTimeout(() => beep(780, .16, 'triangle', .05), 90); },
        pick() { beep(660, .1, 'triangle', .05, 1100); }, boss() { beep(90, .5, 'sawtooth', .07, 50); }, over() { beep(330, .5, 'sawtooth', .06, 70); },
        dash() { beep(300, .1, 'sine', .04, 700); }, nova() { beep(120, .3, 'triangle', .06, 40); }
    };

    function newPlayer() {
        const c = CLASSES[cls], m = sbx ? { hp: 0, dmg: 0, spd: 0, mag: 0, xp: 0, coin: 0 } : sv.meta, hp = Math.round(c.hp * (1 + .1 * m.hp));
        return { x: W / 2, y: H / 2, r: 13, hp, maxHp: hp, speed: c.spd * (1 + .05 * m.spd), damage: c.dmg * (1 + .08 * m.dmg), fireRate: c.rate, bulletSpeed: 600, bulletSize: 4,
            magnet: 85 * (1 + .15 * m.mag), crit: c.crit, extra: 0, regen: 0, armor: c.armor, angle: 0, col: c.col };
    }
    function reset() {
        diff = sbx ? 5 : sv.diff; cls = sbx ? sbx.cls : sv.cls; player = newPlayer(); enemies = []; bullets = []; ebullets = []; gems = []; pickups = []; parts = []; floats = []; rings = []; arcs = [];
        score = 0; kills = 0; wave = 1; level = 1; xp = 0; xpNeed = 8; pending = 0; spawnT = .4; shotT = 0; elapsed = 0; shake = 0; dashCd = 0; invuln = 0; up = {}; orbA = 0;
        eventT = rand(10, 17); ev = null; evLeft = 0; bonusXp = 1; eliteT = Math.max(35, 90 - diff * 4); bossN = 0; bossKills = 0; combo = 0; comboT = 0; maxCombo = 0;
        shieldT = 0; freezeT = 0; overT = 0; newBest = false; won = false; keys = {}; joy = null;
        if (CLASSES[cls].start) up[CLASSES[cls].start] = 1;
        novaT = 3; runCoin = 0; hasteT = 0; evSeen = 0; droneA = 0; droneT = 0; aegisT = 0; mineT = 0; mines = [];
        if (sbx) applySandbox();
    }
    function applySandbox() {
        const c = sbx, p = player, o = c.p;
        for (const id in c.ups) { const n = c.ups[id]; for (let i = 0; i < n; i++) UP[id][2](p); up[id] = n; }
        if (o.hp != null) p.maxHp = o.hp; if (o.dmg != null) p.damage = o.dmg; if (o.spd != null) p.speed = o.spd; if (o.rate != null) p.fireRate = o.rate;
        if (o.bspd != null) p.bulletSpeed = o.bspd; if (o.bsize != null) p.bulletSize = o.bsize; if (o.crit != null) p.crit = o.crit; if (o.armor != null) p.armor = o.armor;
        if (o.mag != null) p.magnet = o.mag; if (o.extra != null) p.extra = o.extra; if (o.regen != null) p.regen = o.regen;
        p.hp = p.maxHp; wave = c.wave; elapsed = (wave - 1) * 22; bossN = Math.floor((wave - 1) / 3); spawnT = c.rate <= 0 ? 9 : .4 / c.rate;
    }
    function setToast(txt, sec) { if (hud.toast) { hud.toast.textContent = txt; toastT = sec || 1.5; } }
    function burst(x, y, col, n) { if (parts.length > 420) return; for (let i = 0; i < n; i++) { const a = rand(0, 6.283), s = rand(40, 240); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: rand(1, 4), life: rand(.2, .65), max: .65, col }); } }
    function floater(x, y, text, col) { if (floats.length < 40) floats.push({ x, y, text, col: col || '#fff', life: .85 }); }
    function pickType() {
        const w = [['chaser', 31], ['runner', 17]];
        if (wave >= 2) { w.push(['tank', 14]); w.push(['shooter', 8]); }
        if (wave >= 3) w.push(['splitter', 10]);
        if (wave >= 4) { w.push(['charger', 9]); w.push(['bomber', 8]); }
        if (wave >= 5) w.push(['leech', 7]);
        if (wave >= 3) w.push(['phaser', 7]); if (wave >= 4) w.push(['healer', 5]); if (wave >= 6) w.push(['sniper', 4]);
        if (wave >= 4) w.push(['spinner', 3]); if (wave >= 5) w.push(['golem', 6]); if (wave >= 6) w.push(['summoner', 3]);
        let tot = 0; w.forEach(x => tot += x[1]); let r = Math.random() * tot;
        let rg = 0; for (const e of enemies) if (!e.dead && (e.type === 'shooter' || e.type === 'sniper' || e.type === 'spinner')) rg++;
        for (const x of w) { r -= x[1]; if (r <= 0) return (rg >= 3 + Math.floor(wave / 4) && (x[0] === 'shooter' || x[0] === 'sniper' || x[0] === 'spinner')) ? 'chaser' : x[0]; }
        return 'chaser';
    }
    function spawnEnemy(force, elite) {
        const side = (Math.random() * 4) | 0, pad = 35; let x, y;
        if (side === 0) { x = rand(0, W); y = -pad; } else if (side === 1) { x = W + pad; y = rand(0, H); } else if (side === 2) { x = rand(0, W); y = H + pad; } else { x = -pad; y = rand(0, H); }
        const sc = (1 + wave * .075) * (.62 + diff * .115) * (ev && ev.id === 'mutants' ? 1.3 : 1);
        const type = force || pickType(), d = ET[type];
        const e = { x, y, type, r: d.r, hp: 34 * sc * d.hp, maxHp: 0, speed: (62 + wave * 1.8) * (.76 + diff * .055) * d.spd, dmg: (10 + wave * .5) * (.55 + diff * .14) * d.dmg,
            col: d.col, val: d.val, shoot: rand(1, 2.5), elite: !!elite, t: rand(1, 3), st: 0, fuse: 0, hit: 0, dead: false };
        if (elite) { e.r *= 1.35; e.hp *= 2.7; e.speed *= 1.15; e.dmg *= 1.7; e.val *= 5; e.col = '#ffe66d'; }
        if (ev && ev.id === 'speedsters') e.speed *= 1.5;
        if (ev && ev.id === 'armored') e.hp *= 1.65;
        if (sbx) { e.hp *= sbx.eHp; e.dmg *= sbx.eDmg; e.speed *= sbx.eSpd; }
        e.maxHp = e.hp; enemies.push(e); return e;
    }
    function spawnBoss() {
        bossN++; const sc = (1 + wave * .075) * (.62 + diff * .115), hp = 520 * sc * (1 + bossN * .45) * (sbx ? sbx.bHp : 1);
        enemies.push({ x: W / 2, y: -70, type: 'boss', boss: true, r: 38, hp, maxHp: hp, speed: 46 * (.8 + diff * .05), dmg: (16 + wave) * (.55 + diff * .14) * (sbx ? sbx.bDmg : 1), kind: (bossN - 1) % 5, col: ['#ff4fd8', '#4dfcff', '#ffb34f', '#7dff5c', '#fff04d'][(bossN - 1) % 5], val: 300,
            at: 2, pat: 0, elite: true, hit: 0, dead: false, shoot: 0, t: 0, st: 0, fuse: 0 });
        setToast(T('t_boss') + ' — ' + T('bn' + ((bossN - 1) % 5)), 2.4); sfx.boss(); shake = 8;
    }
    const hasBoss = () => enemies.some(e => e.boss && !e.dead);
    function ebullet(x, y, a, v, dmg, r) { ebullets.push({ x, y, vx: Math.cos(a) * v * .8, vy: Math.sin(a) * v * .8, r: r || 5, life: 3.2, dmg }); }
    function bossAI(e, a, dt) {
        if (freezeT > 0) return; e.at -= dt; if (e.at > 0) return;
        const p = e.pat++ % 3, v = 170 + wave * 2;
        if (e.kind === 3) {
            if (p === 0) { if (enemies.length < 90) for (let i = 0; i < 4; i++) { const m = spawnEnemy('chaser'); m.x = e.x + rand(-50, 50); m.y = e.y + rand(-20, 50); } for (let i = 0; i < 12; i++) ebullet(e.x, e.y, i * .5236, v * .8, e.dmg * .6, 5); e.at = 2.4; }
            else if (p === 1) { for (let i = 0; i < 24; i++) ebullet(e.x, e.y, i * .26 + elapsed * 2, v * .85, e.dmg * .65, 5); e.at = 1.4; }
            else { rings.push({ x: e.x, y: e.y, r: 0, max: 160, life: .45, col: '#7dff5c' }); shake = Math.max(shake, 8); if (dist(player, e) < 160) damagePlayer(e.dmg); for (let i = -2; i <= 2; i++) ebullet(e.x, e.y, a + i * .18, v * 1.3, e.dmg * .8, 5); e.at = 2.6; }
            beep(110, .2, 'sawtooth', .04, 80); return;
        }
        if (e.kind === 4) {
            if (p === 0) { for (let i = -3; i <= 3; i++) { const x = clamp(player.x + i * 60, 10, W - 10); arcs.push({ x1: x, y1: -10, x2: x, y2: 40, life: .2 }); ebullet(x, -10, 1.5708, 300, e.dmg * .8, 7); } e.at = 1.6; }
            else if (p === 1) { for (let i = -2; i <= 2; i++) ebullet(e.x, e.y, a + i * .12, v * 1.7, e.dmg, 5); e.at = 1.3; }
            else { const ba = rand(0, 6.283); e.x = clamp(player.x + Math.cos(ba) * 250, 40, W - 40); e.y = clamp(player.y + Math.sin(ba) * 250, 40, H - 40); burst(e.x, e.y, e.col, 25); for (let i = 0; i < 16; i++) ebullet(e.x, e.y, i * .3927, v * .95, e.dmg * .75, 6); e.at = 2.4; }
            beep(300, .12, 'square', .04, 900); return;
        }
        if (e.kind === 1) {
            if (p === 0) { for (let i = 0; i < 18; i++) ebullet(e.x, e.y, i * .349 + elapsed * 1.7, v * .8, e.dmg * .7, 5); e.at = 1.3; }
            else if (p === 1) { for (let i = -3; i <= 3; i++) ebullet(e.x, e.y, a + i * .1, v * 1.4, e.dmg * .9, 5); e.at = 1.8; }
            else { for (let i = 0; i < 2; i++) { const m = spawnEnemy('shooter'); m.x = e.x + rand(-40, 40); m.y = e.y + rand(-20, 40); } e.at = 3.2; }
            beep(200, .15, 'square', .04, 500); return;
        }
        if (e.kind === 2) {
            if (p === 0) { const ba = rand(0, 6.283); e.x = clamp(player.x + Math.cos(ba) * 230, 40, W - 40); e.y = clamp(player.y + Math.sin(ba) * 230, 40, H - 40); burst(e.x, e.y, e.col, 25); for (let i = 0; i < 20; i++) ebullet(e.x, e.y, i * .314, v * .9, e.dmg * .8, 6); e.at = 2; }
            else if (p === 1) { for (let i = -3; i <= 3; i++) ebullet(e.x, e.y, a + i * .22, v * 1.1, e.dmg, 5); e.at = 1.5; }
            else { for (let i = 0; i < 3; i++) { const m = spawnEnemy('runner'); m.x = e.x + rand(-30, 30); m.y = e.y + rand(-30, 30); } rings.push({ x: e.x, y: e.y, r: 0, max: 130, life: .4, col: '#ffb34f' }); if (dist(player, e) < 130) damagePlayer(e.dmg * .8); e.at = 3; }
            beep(130, .2, 'sawtooth', .04, 60); return;
        }
        if (p === 0) { for (let i = 0; i < 14; i++) ebullet(e.x, e.y, i * 6.283 / 14 + elapsed, v * .85, e.dmg * .8, 6); e.at = 2.3; }
        else if (p === 1) { for (let i = -2; i <= 2; i++) ebullet(e.x, e.y, a + i * .16, v * 1.25, e.dmg, 5); e.at = 1.7; }
        else { for (let i = 0; i < 4; i++) { const m = spawnEnemy('chaser'); m.x = e.x + rand(-30, 30); m.y = e.y + rand(-30, 30); } e.at = 3; }
        beep(110, .2, 'square', .04, 60);
    }
    function mv(e, a, sp, dt) { e.x += Math.cos(a) * sp * dt; e.y += Math.sin(a) * sp * dt; }
    function damagePlayer(d) {
        if (invuln > 0 || shieldT > 0 || state !== 'playing' || (sbx && sbx.god)) return;
        const real = Math.max(1, d * (1 - player.armor)); player.hp = Math.max(0, player.hp - real); invuln = .7; shake = 10;
        burst(player.x, player.y, '#ff4f84', 12); floater(player.x, player.y - 20, '-' + Math.ceil(real), '#ff668c'); sfx.hit(); combo = Math.max(0, combo - 4);
        if (player.hp <= 0) {
            if (lv('revive') > (player.rev || 0)) {
                player.rev = 1; player.hp = player.maxHp * .5; invuln = 2; shake = 12; setToast(T('t_revive'), 1.8); sfx.level();
                rings.push({ x: player.x, y: player.y, r: 0, max: 220, life: .5, col: '#4cff9a' });
                enemies.forEach(e => { if (!e.dead && !e.boss && dist(player, e) < 220) { const a = Math.atan2(e.y - player.y, e.x - player.x); e.x += Math.cos(a) * 90; e.y += Math.sin(a) * 90; } });
            } else endGame();
        }
    }
    function dropPickup(x, y, force) { if (force || Math.random() < .035 + .02 * lv('lucky')) pickups.push({ x, y, type: PKS[(Math.random() * PKS.length) | 0], life: 14, ph: rand(0, 6) }); }
    function explode(e) {
        rings.push({ x: e.x, y: e.y, r: 0, max: 75, life: .35, col: '#ffe14d' }); burst(e.x, e.y, '#ffe14d', 18); shake = Math.max(shake, 5);
        if (dist(player, e) < 75 + player.r) damagePlayer((14 + wave) * (.55 + diff * .14));
    }
    function killEnemy(e) {
        if (e.dead) return; e.dead = true; burst(e.x, e.y, e.col, e.boss ? 45 : (e.type === 'tank' ? 22 : 12));
        combo++; comboT = 2.2; maxCombo = Math.max(maxCombo, combo); const mult = 1 + Math.min(4, Math.floor(combo / 8));
        score += Math.round(e.val * wave * mult * (ev && ev.id === 'eclipse' ? 2 : 1)); kills++; sfx.kill();
        if (e.boss) {
            bossKills++; score += 500 * wave; for (let i = 0; i < 14; i++) gems.push({ x: e.x + rand(-40, 40), y: e.y + rand(-40, 40), r: 6, value: 3, ph: rand(0, 6) });
            dropPickup(e.x, e.y, true); dropPickup(e.x + 30, e.y, true); setToast(T('t_bossdown'), 2.4); shake = 14; rings.push({ x: e.x, y: e.y, r: 0, max: 200, life: .7, col: '#ff4fd8' });
            player.hp = Math.min(player.maxHp, player.hp + player.maxHp * .25); sfx.level();
        } else {
            if (Math.random() < .96) gems.push({ x: e.x, y: e.y, r: 6, value: (e.type === 'tank' || e.type === 'golem') ? 3 : 1, ph: rand(0, 6) });
            if (e.gold) { runCoin += 10 + wave * 2; pickups.push({ x: e.x, y: e.y, type: 'coin', life: 14, ph: 0 }); }
            if (ev && ev.id === 'goldrush' && Math.random() < .22) pickups.push({ x: e.x, y: e.y, type: 'coin', life: 10, ph: 0 });
            if (e.elite) dropPickup(e.x, e.y, true); else dropPickup(e.x, e.y, false);
        }
        const ls = lv('lifesteal'); if (ls && Math.random() < ls * .1) player.hp = Math.min(player.maxHp, player.hp + 2);
        if (e.type === 'splitter' && !e.elite) for (let n = 0; n < 2; n++) { const c = spawnEnemy('chaser'); c.x = e.x + rand(-12, 12); c.y = e.y + rand(-12, 12); c.r = 8; c.hp = c.maxHp = c.hp * .45; c.speed *= 1.2; c.val = 4; }
        if (e.type === 'bomber') explode(e);
    }
    function hurt(e, dmg, crit) {
        if (e.dead) return; e.hp -= dmg; burst(e.x, e.y, e.col, 3); if (crit) floater(e.x, e.y - e.r, Math.round(dmg) + '!', '#fff49a');
        const ex = lv('execute'); if (ex && !e.boss && e.hp > 0 && e.hp < e.maxHp * .07 * ex) e.hp = 0;
        if (e.hp <= 0) killEnemy(e);
    }
    function chainFrom(e, dmg) {
        const c = lv('chain'); if (!c || Math.random() > .3 + c * .1) return;
        let best = null, bd = 170; for (const o of enemies) { if (o.dead || o === e) continue; const d = dist(o, e); if (d < bd) { bd = d; best = o; } }
        if (best) { arcs.push({ x1: e.x, y1: e.y, x2: best.x, y2: best.y, life: .16 }); hurt(best, dmg * .55); }
    }
    function nearest() { let b = null, bd = 1e9; for (const e of enemies) { if (e.dead) continue; const d = Math.hypot(e.x - player.x, e.y - player.y); if (d < bd) { bd = d; b = e; } } return b; }
    function shoot() {
        let target = null;
        if (mouse.active && !coarse) { let bd = 1e9; for (const e of enemies) { if (e.dead) continue; const d = Math.hypot(e.x - mouse.x, e.y - mouse.y); if (d < bd) { bd = d; target = e; } } if (target && bd > 520) target = null; }
        if (!target) target = nearest(); if (!target) return;
        const ang = Math.atan2(target.y - player.y, target.x - player.x), total = 1 + player.extra;
        for (let i = 0; i < total; i++) {
            const a = ang + (i - (total - 1) / 2) * .13, cr = Math.random() < player.crit;
            bullets.push({ x: player.x + Math.cos(a) * 14, y: player.y + Math.sin(a) * 14, vx: Math.cos(a) * player.bulletSpeed, vy: Math.sin(a) * player.bulletSpeed, r: player.bulletSize,
                dmg: player.damage * (cr ? 2 : 1) * (player.hp < player.maxHp * .5 ? 1 + .2 * lv('berserk') : 1), crit: cr, life: 1.5, col: cr ? '#fff49a' : '#4dfcff', pierce: lv('pierce'), h: [], bn: lv('bounce') });
        }
        player.angle = ang; shotT = player.fireRate * (overT > 0 ? .55 : 1);
    }
    function collectGem(g) {
        const m = (1 + .1 * (sbx ? 0 : sv.meta.xp)) * (1 + .15 * lv('scholar')); xp += g.value * bonusXp * m; score += 2 * bonusXp; burst(g.x, g.y, '#4dfcff', 4); sfx.gem();
        while (xp >= xpNeed) { xp -= xpNeed; level++; xpNeed = Math.min(150, Math.ceil(xpNeed * 1.15 + 2)); pending++; }
    }
    function applyPickup(p) {
        sfx.pick(); setToast(T('pk_' + p.type), 1.3); burst(p.x, p.y, PK[p.type][0], 16);
        if (p.type === 'heal') player.hp = Math.min(player.maxHp, player.hp + player.maxHp * .35);
        else if (p.type === 'coin') { const g = 6 + wave * 2; runCoin += g; floater(p.x, p.y - 16, '+' + g, '#ffd24d'); } else if (p.type === 'haste') hasteT = 6;
        else if (p.type === 'shield') shieldT = 4; else if (p.type === 'freeze') freezeT = 5; else if (p.type === 'over') overT = 8;
        else if (p.type === 'vac') gems.forEach(g => g.vac = true);
        else if (p.type === 'nuke') {
            shake = 14; rings.push({ x: player.x, y: player.y, r: 0, max: Math.max(W, H), life: .6, col: '#ff7a45' }); sfx.nova();
            enemies.forEach(e => { if (e.dead) return; if (e.boss) hurt(e, e.maxHp * .15); else killEnemy(e); }); ebullets = [];
        }
    }
    function openUpgrade() {
        state = 'upgrade'; screen = 'upgrade'; sfx.level();
        const pool = Object.keys(UP).filter(id => lv(id) < UP[id][1]).sort(() => Math.random() - .5).slice(0, 3);
        if (!pool.length) { state = 'playing'; screen = ''; return; }
        player._choices = pool; showUI();
    }
    function pickUpgrade(i) {
        const id = player._choices && player._choices[i]; if (!id) return;
        up[id] = lv(id) + 1; UP[id][2](player); player._choices = null; hud.toast && setToast(T('u_' + id), 1.2);
        if (pending > 0) pending--;
        if (root) root.focus(); state = 'playing'; screen = ''; last = performance.now(); showUI();
    }
    function beginEvent() {
        const id = EVENTS[(Math.random() * EVENTS.length) | 0], dur = { meteor: 12, doublexp: 16, swarm: 12, mutants: 15, speedsters: 12, supply: 3, overdrive: 12, armored: 15, blackhole: 10, goldrush: 12, thunder: 12, bounty: 20, eclipse: 14 }[id];
        ev = { id }; evLeft = dur;
        if (id === 'supply') { player.hp = Math.min(player.maxHp, player.hp + 35); gems.push({ x: W / 2, y: H / 2, r: 11, value: 8, ph: 0 }); dropPickup(W / 2 + 40, H / 2, true); burst(W / 2, H / 2, '#b7ff6b', 30); }
        if (id === 'overdrive') overT = dur; if (id === 'doublexp') bonusXp = 2; evSeen++;
        if (id === 'blackhole') { ev.x = rand(W * .25, W * .75); ev.y = rand(H * .25, H * .75); }
        if (id === 'bounty') { const b = spawnEnemy('runner', true); b.gold = true; b.col = '#ffd24d'; b.val = 150; b.hp = b.maxHp = b.hp * .6; b.speed *= 1.25; }
        if (hud.evt) { hud.evt.textContent = T('ev_' + id); hud.evt.hidden = false; }
        setToast(T('ev_' + id), 1.8);
    }
    function finishEvent() { ev = null; bonusXp = 1; if (hud.evt) hud.evt.hidden = true; eventT = rand(18, 29); setToast(T('t_evend'), 1.2); }
    function dash() {
        if (state !== 'playing' || dashCd > 0) return;
        let dx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0), dy = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
        if (joy) { dx += joy.vx; dy += joy.vy; } if (!dx && !dy) { dx = Math.cos(player.angle); dy = Math.sin(player.angle); }
        const l = Math.hypot(dx, dy) || 1; player.x = clamp(player.x + dx / l * 150, player.r, W - player.r); player.y = clamp(player.y + dy / l * 150, player.r, H - player.r);
        invuln = Math.max(invuln, .25); dashCd = Math.max(.5, CLASSES[cls].dcd - lv('dash') * .35); burst(player.x, player.y, player.col, 14); sfx.dash();
        const bl = lv('blink'); if (bl) { rings.push({ x: player.x, y: player.y, r: 0, max: 90, life: .3, col: player.col }); for (const o of enemies) if (!o.dead && Math.hypot(o.x - player.x, o.y - player.y) < 90) hurt(o, player.damage * (1.5 + bl)); }
    }
    function reward() {
        const dm = .6 + diff * .1; let c = Math.floor(score / 250) + wave * 3 + bossKills * 10 + Math.floor(kills / 20);
        c = Math.round(c * dm * (1 + .15 * sv.meta.coin)); return Math.max(1, c + runCoin);
    }
    function endGame() {
        if (state === 'over') return; state = 'over'; screen = 'over'; sfx.over();
        if (sbx) { lastRew = 0; newBest = false; if (hud.root) hud.root.hidden = true; showUI(); return; }
        newBest = score > sv.best; if (newBest) sv.best = score; sv.bestWave = Math.max(sv.bestWave, wave); sv.runs++; sv.kills += kills; sv.stat.boss += bossKills; sv.stat.combo = Math.max(sv.stat.combo, maxCombo); sv.stat.events += evSeen;
        lastRew = reward(); try { BerkeCoin.add(lastRew); } catch (e) {  }
        try { if (window.Lite5 && Lite5.games) { Lite5.games.reportScore('neonstorm', score); if (wave >= 10) Lite5.games.reportWin('neonstorm'); } } catch (e) {  }
        persist(); if (hud.root) hud.root.hidden = true; showUI();
    }
    function update(dt) {
        elapsed += dt; dashCd = Math.max(0, dashCd - dt); invuln = Math.max(0, invuln - dt); shake = Math.max(0, shake - dt * 22);
        shieldT = Math.max(0, shieldT - dt); freezeT = Math.max(0, freezeT - dt); overT = Math.max(0, overT - dt); hasteT = Math.max(0, hasteT - dt);
        const ag = lv('aegis'); if (ag) { aegisT -= dt; if (aegisT <= 0) { aegisT = 24 - ag * 3.5; shieldT = Math.max(shieldT, 1.2 + ag * .3); rings.push({ x: player.x, y: player.y, r: 0, max: 60, life: .35, col: '#4dfcff' }); } }
        const hs = hasteT > 0 ? 1.4 : 1;
        if (toastT > 0) { toastT -= dt; if (toastT <= 0 && hud.toast) hud.toast.textContent = ''; }
        if (comboT > 0) { comboT -= dt; if (comboT <= 0) combo = 0; }
        let dx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0), dy = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
        if (joy) { dx += joy.vx; dy += joy.vy; } const ln = Math.hypot(dx, dy); if (ln > 1) { dx /= ln; dy /= ln; }
        player.x = clamp(player.x + dx * player.speed * hs * dt, player.r, W - player.r); player.y = clamp(player.y + dy * player.speed * hs * dt, player.r, H - player.r);
        if (player.regen) player.hp = Math.min(player.maxHp, player.hp + player.regen * dt);
        if (sbx && sbx.rate <= 0) spawnT = 9;
        spawnT -= dt;
        if (spawnT <= 0) {
            spawnEnemy(null, Math.random() < (.018 + diff * .004)); if (ev && ev.id === 'swarm' && Math.random() < .5) spawnEnemy();
            spawnT = Math.max(.12, (1.28 - wave * .035) * (1.18 - diff * .075)) * rand(.58, 1.25) / (sbx ? sbx.rate || 1 : 1); if (enemies.length > 150) spawnT = .2;
        }
        eventT -= dt; if (eventT <= 0 && !ev && !(sbx && !sbx.events)) beginEvent(); if (ev) { evLeft -= dt; if (evLeft <= 0) finishEvent(); }
        eliteT -= dt; if (eliteT <= 0) { spawnEnemy('tank', true); eliteT = Math.max(28, 90 - diff * 5); setToast(T('t_elite'), 2); }
        if (Math.floor(elapsed / 22) + 1 > wave) {
            wave++; setToast(T('t_wave', { n: wave }), 2); burst(W / 2, H / 2, '#ff4fd8', 35);
            if (wave % 3 === 0 && !hasBoss() && !(sbx && !sbx.boss)) spawnBoss();
        }
        shotT -= dt; if (shotT <= 0) shoot();
        const mn = lv('mine');
        if (mn) { mineT -= dt; if (mineT <= 0) { mineT = Math.max(1.5, 4.2 - mn * .55); mines.push({ x: player.x, y: player.y, life: 14, arm: .6 }); } }
        for (let i = mines.length - 1; i >= 0; i--) {
            const m = mines[i]; m.arm -= dt; m.life -= dt; let boom = false;
            if (m.arm <= 0) for (const e of enemies) if (!e.dead && Math.hypot(e.x - m.x, e.y - m.y) < e.r + 14) { boom = true; break; }
            if (boom) { const R = 85 + mn * 6; rings.push({ x: m.x, y: m.y, r: 0, max: R, life: .35, col: '#ff9a4d' }); burst(m.x, m.y, '#ff9a4d', 14); shake = Math.max(shake, 5); for (const e of enemies) if (!e.dead && Math.hypot(e.x - m.x, e.y - m.y) < R + e.r) hurt(e, player.damage * (2 + (mn || 1) * .8)); }
            if (boom || m.life <= 0) mines.splice(i, 1);
        }
        const dr = lv('drone');
        if (dr) {
            droneA += dt * 1.8; droneT -= dt;
            if (droneT <= 0) {
                const t = nearest();
                if (t) { const off = (dr >= 3 && (droneF = !droneF)) ? Math.PI : 0, x0 = player.x + Math.cos(droneA + off) * 42, y0 = player.y + Math.sin(droneA + off) * 42, a = Math.atan2(t.y - y0, t.x - x0); bullets.push({ x: x0, y: y0, vx: Math.cos(a) * 560, vy: Math.sin(a) * 560, r: 3, dmg: player.damage * (.45 + dr * .12), crit: false, life: 1.2, col: '#9dff7a', pierce: 0, h: [], bn: 0 }); droneT = Math.max(.3, 1.05 - dr * .18); }
                else droneT = .2;
            }
        }
        const ob = lv('orbit');
        if (ob) {
            orbA += dt * 3.2; const n = ob + 1;
            for (let k = 0; k < n; k++) {
                const a = orbA + k * 6.283 / n, bx = player.x + Math.cos(a) * 58, by = player.y + Math.sin(a) * 58;
                for (const e of enemies) { if (e.dead || e.hit > 0) continue; if (Math.hypot(e.x - bx, e.y - by) < e.r + 8) { e.hit = .3; hurt(e, player.damage * .7); } }
            }
        }
        const nv = lv('nova');
        if (nv) {
            novaT -= dt;
            if (novaT <= 0) {
                novaT = Math.max(2.2, 6.5 - nv * .8); const R = 110 + nv * 28; rings.push({ x: player.x, y: player.y, r: 0, max: R, life: .45, col: player.col }); sfx.nova();
                for (const e of enemies) { if (e.dead) continue; const d = Math.hypot(e.x - player.x, e.y - player.y); if (d < R + e.r) { const a = Math.atan2(e.y - player.y, e.x - player.x); if (!e.boss) { e.x += Math.cos(a) * 55; e.y += Math.sin(a) * 55; } hurt(e, player.damage * 1.4); } }
            }
        }
        for (let i = bullets.length - 1; i >= 0; i--) {
            const b = bullets[i]; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
            if (b.bn > 0) { if (b.x < 0 || b.x > W) { b.vx = -b.vx; b.x = clamp(b.x, 0, W); b.bn--; } if (b.y < 0 || b.y > H) { b.vy = -b.vy; b.y = clamp(b.y, 0, H); b.bn--; } }
            if (b.life <= 0 || b.x < -20 || b.x > W + 20 || b.y < -20 || b.y > H + 20) { bullets.splice(i, 1); continue; }
            let gone = false;
            for (let j = 0; j < enemies.length; j++) {
                const e = enemies[j]; if (e.dead || b.h.indexOf(e) >= 0) continue;
                if (Math.hypot(e.x - b.x, e.y - b.y) < e.r + b.r) { hurt(e, b.dmg, b.crit); chainFrom(e, b.dmg);
                    if (lv('frost')) e.slow = 1.6;
                    const sp2 = lv('splash'); if (sp2) { const rr = 34 + sp2 * 9; rings.push({ x: e.x, y: e.y, r: 0, max: rr, life: .2, col: '#ff9a4d' }); for (const o of enemies) if (!o.dead && o !== e && Math.hypot(o.x - e.x, o.y - e.y) < rr) hurt(o, b.dmg * (.3 + sp2 * .06)); } if (b.pierce > 0) { b.pierce--; b.h.push(e); } else gone = true; break; }
            }
            if (gone) bullets.splice(i, 1);
        }
        for (let i = 0; i < enemies.length; i++) {
            const e = enemies[i]; if (e.dead) continue;
            const a = Math.atan2(player.y - e.y, player.x - e.x), d = Math.hypot(player.x - e.x, player.y - e.y), sp = e.speed * (freezeT > 0 ? .25 : 1) * (e.slow > 0 ? Math.max(.4, 1 - .15 * lv('frost')) : 1);
            if (e.hit > 0) e.hit -= dt; if (e.thc > 0) e.thc -= dt; if (e.slow > 0) e.slow -= dt;
            if (e.type === 'shooter') {
                if (freezeT <= 0) { e.shoot -= dt; if (e.shoot <= 0 && d < 400) { ebullet(e.x, e.y, a, 185 + wave * 2, e.dmg * 1.1); e.shoot = rand(2.4, 3.6); } }
                if (d > 230) mv(e, a, sp, dt); else if (d < 170) mv(e, a + Math.PI, sp * .6, dt);
            } else if (e.type === 'charger') {
                e.t -= dt;
                if (e.st === 0) { mv(e, a, sp, dt); if (e.t <= 0) { e.st = 1; e.t = .6; } }
                else if (e.st === 1) { e.ca = a; if (e.t <= 0) { e.st = 2; e.t = .5; } }
                else { mv(e, e.ca, sp * 4.2, dt); if (e.t <= 0) { e.st = 0; e.t = rand(2, 3.5); } }
            } else if (e.type === 'bomber') {
                if (e.fuse > 0) { e.fuse -= dt; if (e.fuse <= 0) { e.dead = true; explode(e); continue; } } else { mv(e, a, sp, dt); if (d < 62) e.fuse = .55; }
            } else if (e.type === 'summoner') {
                if (d < 260) mv(e, a + Math.PI, sp, dt); else if (d > 340) mv(e, a, sp, dt);
                e.shoot -= dt;
                if (e.shoot <= 0 && freezeT <= 0) { e.shoot = 4; rings.push({ x: e.x, y: e.y, r: 0, max: 50, life: .4, col: e.col }); if (enemies.length < 90) for (let i = 0; i < 2; i++) { const m = spawnEnemy('chaser'); m.x = e.x + rand(-20, 20); m.y = e.y + rand(-20, 20); m.hp = m.maxHp = m.hp * .6; } }
            } else if (e.type === 'spinner') {
                mv(e, a, sp, dt); e.shoot -= dt;
                if (e.shoot <= 0 && freezeT <= 0) { e.shoot = .45; ebullet(e.x, e.y, elapsed * 4 + e.t, 190, e.dmg * .7, 4); ebullet(e.x, e.y, elapsed * 4 + e.t + 3.1416, 190, e.dmg * .7, 4); }
            } else if (e.type === 'phaser') {
                mv(e, a, sp, dt); e.t -= dt;
                if (e.t <= 0 && freezeT <= 0) { e.t = rand(2.2, 3.6); burst(e.x, e.y, e.col, 8); const ba = rand(0, 6.283); e.x = clamp(player.x + Math.cos(ba) * 140, 10, W - 10); e.y = clamp(player.y + Math.sin(ba) * 140, 10, H - 10); burst(e.x, e.y, e.col, 8); }
            } else if (e.type === 'healer') {
                if (d < 200) mv(e, a + Math.PI, sp, dt); else mv(e, a, sp * .7, dt);
                e.shoot -= dt;
                if (e.shoot <= 0 && freezeT <= 0) {
                    e.shoot = 1.6; rings.push({ x: e.x, y: e.y, r: 0, max: 120, life: .4, col: '#9dff7a' });
                    for (const o of enemies) if (!o.dead && o !== e && o.hp < o.maxHp && Math.hypot(o.x - e.x, o.y - e.y) < 120) { o.hp = Math.min(o.maxHp, o.hp + o.maxHp * .12); arcs.push({ x1: e.x, y1: e.y, x2: o.x, y2: o.y, life: .16 }); }
                }
            } else if (e.type === 'sniper') {
                if (d < 320) mv(e, a + Math.PI, sp, dt); else if (d > 420) mv(e, a, sp, dt);
                if (freezeT <= 0) {
                    if (e.st === 0) { e.shoot -= dt; if (e.shoot <= 0) { e.st = 1; e.t = 1.1; e.ca = a; } }
                    else { e.t -= dt; if (e.t > .35) e.ca = a; if (e.t <= 0) { ebullet(e.x, e.y, e.ca, 520, e.dmg * 1.3, 4); beep(900, .08, 'square', .03, 300); e.st = 0; e.shoot = rand(3.4, 4.8); } }
                }
            } else if (e.boss) { if (e.y < 90) e.y += 70 * dt; else mv(e, a, sp, dt); bossAI(e, a, dt); }
            else mv(e, a, sp, dt);
            if (!e.dead && e.type !== 'bomber' && d < e.r + player.r) { const th = lv('thorns'); if (th && !(e.thc > 0)) { e.thc = .4; hurt(e, player.damage * .8 * th); if (e.dead) continue; } damagePlayer(e.dmg); if (e.type === 'leech') e.hp = Math.min(e.maxHp, e.hp + e.maxHp * .15); }
        }
        if (enemies.length && enemies.some(e => e.dead)) enemies = enemies.filter(e => !e.dead);
        for (let i = ebullets.length - 1; i >= 0; i--) {
            const b = ebullets[i]; b.x += b.vx * dt * (freezeT > 0 ? .3 : 1); b.y += b.vy * dt * (freezeT > 0 ? .3 : 1); b.life -= dt;
            if (b.life <= 0 || b.x < -20 || b.x > W + 20 || b.y < -20 || b.y > H + 20) { ebullets.splice(i, 1); continue; }
            if (Math.hypot(player.x - b.x, player.y - b.y) < player.r + b.r) { damagePlayer(b.dmg); ebullets.splice(i, 1); }
        }
        if (ev && ev.id === 'meteor' && Math.random() < dt * (.8 + diff * .22)) {
            const mx = rand(35, W - 35), my = rand(55, H - 55); burst(mx, my, '#ff9a52', 12); rings.push({ x: mx, y: my, r: 0, max: 40, life: .3, col: '#ff9a52' });
            if (Math.hypot(player.x - mx, player.y - my) < 35) damagePlayer(9 + diff * 2);
            for (const e of enemies) if (!e.dead && Math.hypot(e.x - mx, e.y - my) < 40) hurt(e, 25);
        }
        if (ev && ev.id === 'blackhole') {
            const bx = ev.x, by = ev.y;
            const pull = (o, k) => { const d = Math.hypot(bx - o.x, by - o.y) || 1, f = k * 14000 / (d + 70); o.x += (bx - o.x) / d * f * dt; o.y += (by - o.y) / d * f * dt; };
            pull(player, .45); player.x = clamp(player.x, player.r, W - player.r); player.y = clamp(player.y, player.r, H - player.r);
            for (const e of enemies) if (!e.dead && !e.boss) { pull(e, 1); if (Math.hypot(bx - e.x, by - e.y) < 28) hurt(e, e.maxHp * 2 * dt + 1); }
            for (const g of gems) pull(g, .8);
            if (Math.hypot(bx - player.x, by - player.y) < 26) damagePlayer(8 + diff * 1.5);
        }
        if (ev && ev.id === 'thunder' && enemies.length && Math.random() < dt * 1.5) {
            const t = enemies[(Math.random() * enemies.length) | 0];
            if (t && !t.dead) { arcs.push({ x1: t.x, y1: -10, x2: t.x, y2: t.y, life: .22 }); rings.push({ x: t.x, y: t.y, r: 0, max: 55, life: .3, col: '#fff49a' }); shake = Math.max(shake, 4); for (const o of enemies) if (!o.dead && Math.hypot(o.x - t.x, o.y - t.y) < 55) hurt(o, 55 + wave * 6); }
        }
        for (let i = gems.length - 1; i >= 0; i--) {
            const g = gems[i]; g.ph += dt * 4; const d = Math.hypot(player.x - g.x, player.y - g.y);
            if (g.vac) { g.x += (player.x - g.x) * dt * 7; g.y += (player.y - g.y) * dt * 7; }
            else if (d < player.magnet) { const pull = clamp((player.magnet - d) / player.magnet, 0, 1); g.x += (player.x - g.x) * pull * dt * 4; g.y += (player.y - g.y) * pull * dt * 4; }
            if (d < player.r + g.r + 4) { collectGem(g); gems.splice(i, 1); }
        }
        for (let i = pickups.length - 1; i >= 0; i--) {
            const p = pickups[i]; p.life -= dt; p.ph += dt * 4;
            if (p.life <= 0) { pickups.splice(i, 1); continue; }
            if (Math.hypot(player.x - p.x, player.y - p.y) < player.r + 16) { applyPickup(p); pickups.splice(i, 1); }
        }
        for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.pow(.08, dt); p.vy *= Math.pow(.08, dt); p.life -= dt; if (p.life <= 0) parts.splice(i, 1); }
        for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.y -= 28 * dt; f.life -= dt; if (f.life <= 0) floats.splice(i, 1); }
        for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i]; r.life -= dt; r.r = r.max * (1 - Math.max(0, r.life) / (r.t0 || (r.t0 = r.life + dt))); if (r.life <= 0) rings.splice(i, 1); }
        for (let i = arcs.length - 1; i >= 0; i--) { arcs[i].life -= dt; if (arcs[i].life <= 0) arcs.splice(i, 1); }
        stars.forEach(s => { s.y += s.s * dt; if (s.y > H) { s.y = 0; s.x = Math.random() * W; } });
        if (pending > 0 && state === 'playing') openUpgrade();
        updateHUD();
    }

    function draw() {
        cx.clearRect(0, 0, W, H);
        const g = cx.createRadialGradient(W * .5, H * .48, 0, W * .5, H * .48, Math.max(W, H) * .72); g.addColorStop(0, '#101d3b'); g.addColorStop(1, '#070a16'); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
        cx.save(); cx.globalAlpha = .12; cx.strokeStyle = '#3e78a8'; cx.lineWidth = 1; const gr = 44, ox = (elapsed * 9) % gr, oy = (elapsed * 4) % gr;
        cx.beginPath(); for (let x = -gr + ox; x < W + gr; x += gr) { cx.moveTo(x, 0); cx.lineTo(x, H); } for (let y = -gr + oy; y < H + gr; y += gr) { cx.moveTo(0, y); cx.lineTo(W, y); } cx.stroke(); cx.restore();
        cx.fillStyle = '#b7faff'; for (const s of stars) { cx.globalAlpha = s.a * (.65 + .35 * Math.sin(elapsed * 2 + s.x)); cx.beginPath(); cx.arc(s.x, s.y, s.r, 0, 6.283); cx.fill(); } cx.globalAlpha = 1;
        if (!player) return;
        cx.save(); if (shake > 0) cx.translate(rand(-shake, shake), rand(-shake, shake));
        for (const q of gems) { const pu = 1 + Math.sin(q.ph) * .18; cx.save(); cx.translate(q.x, q.y); cx.rotate(.785); cx.shadowBlur = 14; cx.shadowColor = '#4dfcff'; cx.fillStyle = '#4dfcff'; cx.fillRect(-q.r * pu / 2, -q.r * pu / 2, q.r * pu, q.r * pu); cx.restore(); }
        for (const p of pickups) {
            const c = PK[p.type], bob = Math.sin(p.ph) * 3, fade = p.life < 3 ? (Math.floor(p.life * 6) % 2 ? .35 : 1) : 1;
            cx.save(); cx.globalAlpha = fade; cx.shadowBlur = 16; cx.shadowColor = c[0]; cx.strokeStyle = c[0]; cx.lineWidth = 2.5; cx.fillStyle = '#0b1530'; cx.beginPath(); cx.arc(p.x, p.y + bob, 13, 0, 6.283); cx.fill(); cx.stroke();
            cx.shadowBlur = 0; cx.fillStyle = c[0]; cx.font = 'bold 14px Segoe UI, Arial'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(c[1], p.x, p.y + bob + 1); cx.restore();
        }
        for (const b of bullets) { cx.save(); cx.shadowBlur = 14; cx.shadowColor = b.col; cx.fillStyle = b.col; cx.beginPath(); cx.arc(b.x, b.y, b.r, 0, 6.283); cx.fill(); cx.restore(); }
        cx.fillStyle = '#ff8aa9'; for (const b of ebullets) { cx.globalAlpha = .35; cx.beginPath(); cx.arc(b.x, b.y, b.r + 4, 0, 6.283); cx.fill(); cx.globalAlpha = 1; cx.beginPath(); cx.arc(b.x, b.y, b.r, 0, 6.283); cx.fill(); }
        for (const e of enemies) drawEnemy(e);
        if (ev && ev.id === 'blackhole') {
            cx.save(); cx.translate(ev.x, ev.y); const bg = cx.createRadialGradient(0, 0, 4, 0, 0, 46); bg.addColorStop(0, '#000'); bg.addColorStop(.55, '#1a0b3a'); bg.addColorStop(1, 'rgba(120,60,255,0)');
            cx.fillStyle = bg; cx.beginPath(); cx.arc(0, 0, 46, 0, 6.283); cx.fill(); cx.rotate(elapsed * 3); cx.strokeStyle = '#b36cff'; cx.lineWidth = 2; cx.shadowBlur = 16; cx.shadowColor = '#b36cff';
            cx.beginPath(); cx.arc(0, 0, 24, 0, 4.2); cx.stroke(); cx.beginPath(); cx.arc(0, 0, 34, 2, 5.2); cx.stroke(); cx.restore();
        }
        const ob = lv('orbit');
        if (ob) { const n = ob + 1; cx.save(); cx.shadowBlur = 14; cx.shadowColor = player.col; cx.fillStyle = '#e8ffff'; for (let k = 0; k < n; k++) { const a = orbA + k * 6.283 / n; cx.beginPath(); cx.arc(player.x + Math.cos(a) * 58, player.y + Math.sin(a) * 58, 7, 0, 6.283); cx.fill(); } cx.restore(); }
        const dn = lv('drone');
        for (const m of mines) { cx.save(); cx.translate(m.x, m.y); cx.globalAlpha = m.arm > 0 ? .4 : .6 + .4 * Math.sin(elapsed * 8); cx.strokeStyle = '#ff9a4d'; cx.fillStyle = '#ff9a4d'; cx.lineWidth = 2; cx.beginPath(); cx.arc(0, 0, 7, 0, 6.283); cx.stroke(); cx.fillRect(-2, -2, 4, 4); cx.restore(); }
        if (dn >= 3) { cx.save(); cx.translate(player.x - Math.cos(droneA) * 42, player.y - Math.sin(droneA) * 42); cx.rotate(-droneA * 2); cx.shadowBlur = 12; cx.shadowColor = '#9dff7a'; cx.fillStyle = '#9dff7a'; cx.fillRect(-5, -5, 10, 10); cx.fillStyle = '#071020'; cx.fillRect(-2, -2, 4, 4); cx.restore(); }
        if (dn) { cx.save(); cx.translate(player.x + Math.cos(droneA) * 42, player.y + Math.sin(droneA) * 42); cx.rotate(droneA * 2); cx.shadowBlur = 12; cx.shadowColor = '#9dff7a'; cx.fillStyle = '#9dff7a'; cx.fillRect(-5, -5, 10, 10); cx.fillStyle = '#071020'; cx.fillRect(-2, -2, 4, 4); cx.restore(); }
        for (const r of rings) { cx.save(); cx.globalAlpha = clamp(r.life / .45, 0, 1); cx.strokeStyle = r.col; cx.lineWidth = 3; cx.shadowBlur = 14; cx.shadowColor = r.col; cx.beginPath(); cx.arc(r.x, r.y, r.r, 0, 6.283); cx.stroke(); cx.restore(); }
        for (const a of arcs) { cx.save(); cx.globalAlpha = clamp(a.life / .16, 0, 1); cx.strokeStyle = '#fff49a'; cx.lineWidth = 2; cx.shadowBlur = 10; cx.shadowColor = '#fff49a'; cx.beginPath(); cx.moveTo(a.x1, a.y1); cx.lineTo((a.x1 + a.x2) / 2 + rand(-8, 8), (a.y1 + a.y2) / 2 + rand(-8, 8)); cx.lineTo(a.x2, a.y2); cx.stroke(); cx.restore(); }
        for (const p of parts) { cx.globalAlpha = clamp(p.life / p.max, 0, 1); cx.fillStyle = p.col; cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 6.283); cx.fill(); } cx.globalAlpha = 1;
        cx.font = 'bold 14px Segoe UI, Arial'; cx.textAlign = 'center'; cx.textBaseline = 'alphabetic'; for (const f of floats) { cx.globalAlpha = clamp(f.life / .85, 0, 1); cx.fillStyle = f.col; cx.fillText(f.text, f.x, f.y); } cx.globalAlpha = 1;
        cx.save(); cx.translate(player.x, player.y); cx.rotate(player.angle); cx.globalAlpha = invuln > 0 && Math.floor(elapsed * 22) % 2 === 0 ? .4 : 1; cx.shadowBlur = 25; cx.shadowColor = player.col; cx.fillStyle = player.col;
        cx.beginPath(); cx.arc(0, 0, player.r, 0, 6.283); cx.fill(); cx.shadowBlur = 0; cx.fillStyle = '#e8ffff'; cx.beginPath(); cx.arc(-3, -4, 4, 0, 6.283); cx.fill(); cx.fillStyle = '#142442'; cx.fillRect(5, -4, 17, 8); cx.fillStyle = player.col; cx.fillRect(18, -2.5, 6, 5); cx.restore();
        if (shieldT > 0) { cx.save(); cx.globalAlpha = .55 + Math.sin(elapsed * 14) * .2; cx.strokeStyle = '#4dfcff'; cx.lineWidth = 3; cx.shadowBlur = 16; cx.shadowColor = '#4dfcff'; cx.beginPath(); cx.arc(player.x, player.y, player.r + 12, 0, 6.283); cx.stroke(); cx.restore(); }
        if (dashCd > 0) { cx.globalAlpha = .6; cx.strokeStyle = player.col; cx.lineWidth = 2; cx.beginPath(); cx.arc(player.x, player.y, player.r + 8 + dashCd * 2, 0, 6.283); cx.stroke(); cx.globalAlpha = 1; }
        cx.restore();
        if (freezeT > 0) { cx.fillStyle = 'rgba(120,200,255,.07)'; cx.fillRect(0, 0, W, H); }
        if (hasteT > 0) { cx.fillStyle = 'rgba(125,255,176,.05)'; cx.fillRect(0, 0, W, H); }
        if (ev && ev.id === 'eclipse') { const eg = cx.createRadialGradient(player.x, player.y, 70, player.x, player.y, 230); eg.addColorStop(0, 'rgba(2,3,12,0)'); eg.addColorStop(1, 'rgba(2,3,12,.94)'); cx.fillStyle = eg; cx.fillRect(0, 0, W, H); }
        if (state === 'playing' && W > 640 && !coarse) { cx.fillStyle = '#6c82a8'; cx.font = '11px Segoe UI, Arial'; cx.textAlign = 'center'; cx.fillText('WASD • MOUSE • SPACE • ESC • M', W / 2, H - 16); }
    }
    function drawEnemy(e) {
        if (e.type === 'sniper' && e.st === 1) { cx.save(); cx.globalAlpha = .55; cx.strokeStyle = '#ff3d6e'; cx.lineWidth = 1.5; cx.setLineDash([6, 6]); cx.beginPath(); cx.moveTo(e.x, e.y); cx.lineTo(e.x + Math.cos(e.ca) * 900, e.y + Math.sin(e.ca) * 900); cx.stroke(); cx.restore(); }
        cx.save(); cx.translate(e.x, e.y); const glow = e.elite || e.boss; if (glow) { cx.shadowBlur = e.boss ? 30 : 18; cx.shadowColor = e.col; }
        let col = e.col; if (e.type === 'charger' && e.st === 1) col = Math.floor(elapsed * 20) % 2 ? '#fff' : e.col; if (e.type === 'bomber' && e.fuse > 0) col = Math.floor(elapsed * 24) % 2 ? '#fff' : e.col;
        if (freezeT > 0) col = '#9fd4ff';
        cx.fillStyle = col; cx.beginPath();
        if (e.type === 'runner') { const a = Math.atan2(player.y - e.y, player.x - e.x); cx.rotate(a); cx.moveTo(e.r, 0); cx.lineTo(-e.r, -e.r * .75); cx.lineTo(-e.r * .65, 0); cx.lineTo(-e.r, e.r * .75); cx.closePath(); }
        else if (e.type === 'bomber') { cx.moveTo(0, -e.r); cx.lineTo(e.r, 0); cx.lineTo(0, e.r); cx.lineTo(-e.r, 0); cx.closePath(); }
        else if (e.type === 'shooter') { cx.rect(-e.r, -e.r, e.r * 2, e.r * 2); }
        else if (e.type === 'phaser') { cx.moveTo(0, -e.r); cx.lineTo(e.r, e.r * .8); cx.lineTo(-e.r, e.r * .8); cx.closePath(); }
        else if (e.type === 'healer') { for (let k = 0; k < 6; k++) { const a = k * 1.0472 + .52; cx.lineTo(Math.cos(a) * e.r, Math.sin(a) * e.r); } cx.closePath(); }
        else if (e.type === 'sniper') { cx.rect(-e.r * .6, -e.r, e.r * 1.2, e.r * 2); }
        else if (e.type === 'golem') { for (let k = 0; k < 8; k++) { const a = k * .7854 + .39; cx.lineTo(Math.cos(a) * e.r, Math.sin(a) * e.r); } cx.closePath(); }
        else if (e.type === 'summoner') { cx.moveTo(0, -e.r); cx.lineTo(e.r, 0); cx.lineTo(0, e.r); cx.lineTo(-e.r, 0); cx.closePath(); }
        else if (e.type === 'spinner') { for (let k = 0; k < 8; k++) { const a = k * .7854 + elapsed * 2, rr = k % 2 ? e.r * .55 : e.r; cx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } cx.closePath(); }
        else if (e.boss) { const n = e.kind === 3 ? 8 : e.kind === 4 ? 10 : 6; for (let k = 0; k < n; k++) { const a = k * 6.2832 / n + elapsed * .6, rr = e.kind === 4 && k % 2 ? e.r * .6 : e.r; cx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } cx.closePath(); }
        else cx.arc(0, 0, e.r, 0, 6.283);
        cx.fill(); cx.shadowBlur = 0; cx.strokeStyle = '#ffffffa0'; cx.lineWidth = 1.5; cx.stroke();
        cx.fillStyle = '#071020'; cx.beginPath(); cx.arc(-e.r * .28, -e.r * .1, Math.max(1.5, e.r * .14), 0, 6.283); cx.arc(e.r * .28, -e.r * .1, Math.max(1.5, e.r * .14), 0, 6.283); cx.fill();
        if (e.hp < e.maxHp && e.r >= 16 && !e.boss) { cx.fillStyle = '#0008'; cx.fillRect(-e.r, e.r + 5, e.r * 2, 3); cx.fillStyle = '#ff7aa2'; cx.fillRect(-e.r, e.r + 5, e.r * 2 * clamp(e.hp / e.maxHp, 0, 1), 3); }
        cx.restore();
    }

    function setT(k, v) { const el = hud[k]; if (el && el._v !== v) { el._v = v; el.textContent = v; } }
    function setW(k, pct) { const el = hud[k]; const v = Math.round(pct * 10) / 10; if (el && el._v !== v) { el._v = v; el.style.width = v + '%'; } }
    function updateHUD() {
        if (!player || !hud.root) return;
        setT('hp', Math.ceil(player.hp) + ' / ' + player.maxHp); setW('hpbar', clamp(player.hp / player.maxHp * 100, 0, 100));
        setT('wave', String(wave).padStart(2, '0')); setT('foes', T('foes', { n: enemies.length }));
        setT('score', score.toLocaleString()); setT('lvl', T('lvl', { n: level }) + ' • ' + T('best') + ' ' + Math.max(sv.best, score).toLocaleString());
        setW('xp', clamp(xp / xpNeed * 100, 0, 100));
        const b = enemies.find(e => e.boss && !e.dead); if (hud.boss) { hud.boss.hidden = !b; if (b) setW('bossbar', clamp(b.hp / b.maxHp * 100, 0, 100)); }
        const mult = 1 + Math.min(4, Math.floor(combo / 8)); setT('combo', combo >= 3 ? T('combo', { n: combo }) + (mult > 1 ? '  (x' + mult + ')' : '') : '');
        if (hud.dash) hud.dash.classList.toggle('cd', dashCd > 0);
    }

    const diffName = (d) => T('d' + Math.ceil(d / 2));
    const diffMult = (d) => (.6 + d * .1).toFixed(1);
    const SB_NUM = ['hp', 'dmg', 'spd', 'rate', 'bspd', 'bsize', 'crit', 'armor', 'mag', 'extra', 'regen'], SB_MUL = ['eHp', 'eDmg', 'eSpd', 'bHp', 'bDmg', 'spawn'];
    function sandboxHTML() {
        const r = sv.sb || {}, dp = T('sbDef');
        const num = (id, ph, min) => '<label class="ns-sbf"><span>' + esc(T('f_' + id)) + '</span><input id="sb-' + id + '" type="number" inputmode="decimal" step="any" min="' + min + '" value="' + esc(r[id] != null ? r[id] : '') + '" placeholder="' + esc(ph) + '"></label>';
        const chk = (id, def) => '<label class="ns-sbt"><input type="checkbox" id="sb-' + id + '"' + ((r[id] == null ? def : r[id] === '1') ? ' checked' : '') + '>' + esc(T('f_' + id)) + '</label>';
        const opts = Object.keys(CLASSES).map(id => '<option value="' + id + '"' + ((r.cls || 'striker') === id ? ' selected' : '') + '>' + esc(T('c_' + id)) + '</option>').join('');
        const ups = Object.keys(UP).map(id => '<label class="ns-sbf"><span>' + esc(T('u_' + id)) + ' (0-' + UP[id][1] + ')</span><input id="sb-up-' + id + '" type="number" step="1" min="0" max="' + UP[id][1] + '" value="' + esc(r['up-' + id] != null ? r['up-' + id] : '') + '" placeholder="0"></label>').join('');
        return '<div class="ns-panel"><div class="ns-head"><div><div class="ns-kicker">' + esc(T('sbK')) + '</div><h1>' + esc(T('sandbox')) + '</h1></div></div>' +
            '<p class="ns-sub">' + esc(T('sbH')) + '</p><div class="ns-sbnote">' + ic('flask', 16) + '<span>' + esc(T('sbNoRew')) + '</span></div>' +
            '<div class="ns-lbl">' + esc(T('sbPlayer')) + '</div><div class="ns-sbg"><label class="ns-sbf"><span>' + esc(T('f_cls')) + '</span><select id="sb-cls">' + opts + '</select></label>' +
            SB_NUM.map(id => num(id, dp, id === 'rate' ? .005 : 0)).join('') + '</div><div class="ns-sbg ns-sbg2">' + chk('god', false) + '</div>' +
            '<div class="ns-lbl">' + esc(T('sbEnemy')) + '</div><div class="ns-sbg">' + SB_MUL.map(id => num(id, '1', 0)).join('') + '</div><div class="ns-sbg ns-sbg2">' + chk('boss', true) + chk('events', true) + '</div>' +
            '<div class="ns-lbl">' + esc(T('sbWorld')) + '</div><div class="ns-sbg">' + num('wave', '1', 1) + '</div>' +
            '<div class="ns-lbl">' + esc(T('sbUps')) + '</div><div class="ns-sbg">' + ups + '</div>' +
            '<div class="ns-row"><button class="ns-btn pri" data-act="sbstart">' + ic('play', 18) + ' ' + esc(T('sbGo')) + '</button><button class="ns-btn" data-act="sbreset">' + ic('redo', 18) + ' ' + esc(T('sbReset')) + '</button><button class="ns-btn" data-act="menu">' + ic('home', 18) + ' ' + esc(T('back')) + '</button></div></div>';
    }
    function readSandbox() {
        const q = id => uiEl && uiEl.querySelector('#sb-' + id), raw = {};
        SB_NUM.concat(SB_MUL, ['wave']).forEach(id => { const el = q(id); raw[id] = el ? el.value.trim() : ''; });
        ['god', 'boss', 'events'].forEach(id => { const el = q(id); raw[id] = el && el.checked ? '1' : '0'; });
        const ce = q('cls'); raw.cls = ce ? ce.value : 'striker';
        Object.keys(UP).forEach(id => { const el = q('up-' + id); raw['up-' + id] = el ? el.value.trim() : ''; });
        sv.sb = raw; persist();
        const n = (id, min, max) => { const t = raw[id]; if (t === '' || t == null) return null; const x = parseFloat(t); return isFinite(x) ? Math.min(max || 1e9, Math.max(min, x)) : null; };
        const m = (id, d, min) => { const x = n(id, min); return x == null ? d : x; };
        const pc = (x) => x == null ? null : x / 100;
        const p = { hp: n('hp', 1), dmg: n('dmg', 0), spd: n('spd', 0), rate: n('rate', .005), bspd: n('bspd', 1), bsize: n('bsize', .5), crit: pc(n('crit', 0)), armor: pc(n('armor', 0, 99)), mag: n('mag', 0), extra: (x => x == null ? null : Math.round(x))(n('extra', 0, 100)), regen: n('regen', 0) };
        const ups = {}; Object.keys(UP).forEach(id => { const x = n('up-' + id, 0); if (x) ups[id] = Math.min(UP[id][1], Math.round(x)); });
        return { cls: CLASSES[raw.cls] ? raw.cls : 'striker', p, ups, eHp: m('eHp', 1, .001), eDmg: m('eDmg', 1, 0), eSpd: m('eSpd', 1, .01), bHp: m('bHp', 1, .001), bDmg: m('bDmg', 1, 0), rate: m('spawn', 1, 0),
            wave: Math.round(Math.min(100000, m('wave', 1, 1))), god: raw.god === '1', boss: raw.boss !== '0', events: raw.events !== '0' };
    }
    function sbKey(k) {
        if (k === 'b') spawnBoss();
        else if (k === 'n') { for (let i = 0; i < 10; i++) spawnEnemy(); }
        else if (k === 'k') enemies.forEach(e => { if (!e.dead) killEnemy(e); });
    }
    function showUI() {
        if (!uiEl) return;
        if (!screen) { uiEl.innerHTML = ''; return; }
        const bal = '<div class="ns-bal">' + ic('coin', 16) + '<span>' + esc(T('balance')) + ': <b data-bal>' + coins() + '</b></span></div>';
        let h = '';
        if (screen === 'menu') {
            const cc = Object.keys(CLASSES).map(id => {
                const c = CLASSES[id], ok = sv.unlocked[id], sel = sv.cls === id;
                return '<button class="ns-cls' + (sel ? ' sel' : '') + (ok ? '' : ' locked') + '" data-act="cls:' + id + '" style="--c:' + c.col + '"><span class="ns-cls-i">' + ic(ok ? c.ico : 'lock', 22) + '</span><b>' + esc(T('c_' + id)) + '</b><small>' + esc(T('cd_' + id)) + '</small><em>' + (sel ? esc(T('selected')) : ok ? '' : ic('coin', 12) + ' ' + esc(T('unlock', { n: c.cost }))) + '</em></button>';
            }).join('');
            h = '<div class="ns-panel"><div class="ns-head">' + LOGO + '<div><div class="ns-kicker">' + esc(T('kicker')) + '</div><h1>NEON <span>STORM</span></h1></div>' + bal + '</div>' +
                '<p class="ns-sub">' + esc(T('sub')) + '</p>' +
                '<div class="ns-lbl">' + esc(T('chars')) + '</div><div class="ns-clss">' + cc + '</div>' +
                '<div class="ns-lbl">' + esc(T('diff')) + ' <b id="ns-dl">' + sv.diff + ' / 10 • ' + esc(diffName(sv.diff)) + '</b></div>' +
                '<input id="ns-diff" type="range" min="1" max="10" step="1" value="' + sv.diff + '"><div class="ns-hint" id="ns-dm">' + esc(T('coinx', { m: diffMult(sv.diff) })) + '</div>' +
                '<div class="ns-row"><button class="ns-btn pri" data-act="start">' + ic('play', 18) + ' ' + esc(T('start')) + '</button><button class="ns-btn" data-act="shop">' + ic('store', 18) + ' ' + esc(T('shop')) + '</button><button class="ns-btn" data-act="sandbox">' + ic('flask', 18) + ' ' + esc(T('sandbox')) + '</button><button class="ns-btn" data-act="ach">' + ic('trophy', 18) + ' ' + esc(T('ach')) + '</button><button class="ns-btn" data-act="how">' + ic('help', 18) + ' ' + esc(T('how')) + '</button></div>' +
                '<div class="ns-how" hidden>' + esc(T('how_pc')) + '<br>' + esc(T('how_touch')) + '<br><i>' + esc(T('how_tip')) + '</i></div>' +
                '<div class="ns-grid3"><div class="ns-mini"><b>' + sv.best.toLocaleString() + '</b><small>' + esc(T('best')) + '</small></div><div class="ns-mini"><b>' + sv.bestWave + '</b><small>' + esc(T('bwave')) + '</small></div><div class="ns-mini"><b>' + sv.kills.toLocaleString() + '</b><small>' + esc(T('tkills')) + '</small></div></div><div class="ns-note" id="ns-note"></div></div>';
        } else if (screen === 'shop') {
            const rows = META.map(k => {
                const l = sv.meta[k], cost = 60 * (l + 1), maxed = l >= META_MAX, pips = Array.from({ length: META_MAX }, (_, i) => '<i class="' + (i < l ? 'on' : '') + '"></i>').join('');
                return '<div class="ns-shoprow"><span class="ns-shop-i">' + ic(META_ICO[k], 24) + '</span><div class="ns-shop-t"><b>' + esc(T('m_' + k)) + '</b><small>' + esc(T('md_' + k)) + '</small><div class="ns-pips">' + pips + '</div></div>' +
                    '<button class="ns-btn buy" data-act="buy:' + k + '"' + (maxed ? ' disabled' : '') + '>' + (maxed ? esc(T('max')) : ic('coin', 15) + ' ' + cost) + '</button></div>';
            }).join('');
            h = '<div class="ns-panel"><div class="ns-head"><div><div class="ns-kicker">' + esc(T('shopK')) + '</div><h1>' + esc(T('shop')) + '</h1></div>' + bal + '</div><p class="ns-sub">' + esc(T('shopH')) + '</p><div class="ns-shop">' + rows + '</div>' +
                '<div class="ns-row"><button class="ns-btn pri" data-act="menu">' + ic('home', 18) + ' ' + esc(T('back')) + '</button></div><div class="ns-note" id="ns-note"></div></div>';
        } else if (screen === 'ach') {
            const rows = Object.keys(ACH).map(id => {
                const a = ACH[id], cur = a[0](), done = cur >= a[1], got = !!sv.ach[id];
                return '<div class="ns-shoprow"><span class="ns-shop-i">' + ic(got ? 'check' : 'trophy', 24) + '</span><div class="ns-shop-t"><b>' + esc(T('a_' + id)) + '</b><small>' + esc(T('ad_' + id, { n: a[1].toLocaleString() })) + ' — ' + Math.min(cur, a[1]).toLocaleString() + ' / ' + a[1].toLocaleString() + '</small></div>' +
                    '<button class="ns-btn buy" data-act="claim:' + id + '"' + (got || !done ? ' disabled' : '') + '>' + (got ? esc(T('claimed')) : ic('coin', 15) + ' +' + a[2]) + '</button></div>';
            }).join('');
            h = '<div class="ns-panel"><div class="ns-head"><div><div class="ns-kicker">' + esc(T('achK')) + '</div><h1>' + esc(T('ach')) + '</h1></div>' + bal + '</div><p class="ns-sub">' + esc(T('achH')) + '</p><div class="ns-shop">' + rows + '</div>' +
                '<div class="ns-row"><button class="ns-btn pri" data-act="menu">' + ic('home', 18) + ' ' + esc(T('back')) + '</button></div></div>';
        } else if (screen === 'sandbox') {
            h = sandboxHTML();
        } else if (screen === 'upgrade') {
            const cards = (player._choices || []).map((id, i) => '<button class="ns-up" data-act="pick:' + i + '"><span class="ns-up-i">' + ic(UP[id][0], 28) + '</span><span class="ns-up-t"><b>' + esc(T('u_' + id)) + '</b><small>' + esc(T('ud_' + id)) + '</small><em>' + esc(T('lvtxt', { a: lv(id) + 1, b: UP[id][1] })) + '</em></span><kbd>' + (i + 1) + '</kbd></button>').join('');
            h = '<div class="ns-panel"><div class="ns-kicker">' + esc(T('upK')) + '</div><h1 class="sm">' + esc(T('upT')) + '</h1><p class="ns-sub">' + esc(T('upH')) + '</p><div class="ns-ups">' + cards + '</div></div>';
        } else if (screen === 'pause') {
            h = '<div class="ns-panel narrow"><div class="ns-kicker">' + esc(T('pauseK')) + '</div><h1 class="sm">' + esc(T('paused')) + '</h1><div class="ns-row"><button class="ns-btn pri" data-act="resume">' + ic('play', 18) + ' ' + esc(T('resume')) + '</button><button class="ns-btn" data-act="quit">' + ic('home', 18) + ' ' + esc(T('menu')) + '</button></div></div>';
        } else if (screen === 'over') {
            const mins = Math.floor(elapsed / 60), secs = Math.floor(elapsed % 60);
            h = '<div class="ns-panel"><div class="ns-kicker">' + esc(T('goK')) + '</div><h1>' + esc(T('goT')) + '</h1>' + (newBest ? '<div class="ns-best">' + ic('trophy', 18) + ' ' + esc(T('newBest')) + '</div>' : '') +
                '<div class="ns-grid3"><div class="ns-mini"><b>' + score.toLocaleString() + '</b><small>' + esc(T('score')) + '</small></div><div class="ns-mini"><b>' + wave + '</b><small>' + esc(T('wave')) + '</small></div><div class="ns-mini"><b>' + kills + '</b><small>' + esc(T('kills')) + '</small></div>' +
                '<div class="ns-mini"><b>' + mins + ':' + String(secs).padStart(2, '0') + '</b><small>' + esc(T('time')) + '</small></div><div class="ns-mini"><b>x' + maxCombo + '</b><small>' + esc(T('mcombo')) + '</small></div><div class="ns-mini"><b>' + bossKills + '</b><small>' + esc(T('boss')) + '</small></div></div>' +
                (sbx ? '<div class="ns-reward">' + ic('flask', 26) + '<div><small>' + esc(T('sbNoRew')) + '</small></div></div>' : '<div class="ns-reward">' + ic('coin', 26) + '<div><small>' + esc(T('earned')) + '</small><b>+' + lastRew + '</b><em>' + esc(T('formula')) + '</em></div></div>') +
                '<div class="ns-row"><button class="ns-btn pri" data-act="' + (sbx ? 'sbstart' : 'start') + '">' + ic('redo', 18) + ' ' + esc(T('again')) + '</button><button class="ns-btn" data-act="' + (sbx ? 'sandbox' : 'shop') + '">' + ic(sbx ? 'flask' : 'store', 18) + ' ' + esc(T(sbx ? 'sandbox' : 'shop')) + '</button><button class="ns-btn" data-act="quit">' + ic('home', 18) + ' ' + esc(T('menu')) + '</button></div></div>';
        }
        uiEl.innerHTML = '<div class="ns-scr">' + h + '</div>';
    }
    function note(msg) { const n = uiEl && uiEl.querySelector('#ns-note'); if (!n) return; n.textContent = msg; clearTimeout(noteT); noteT = setTimeout(() => { if (n.isConnected) n.textContent = ''; }, 2200); }
    function startGame() {
        reset(); if (root) root.focus(); state = 'playing'; screen = ''; showUI(); if (hud.root) hud.root.hidden = false; if (hud.evt) hud.evt.hidden = true; if (hud.dash) hud.dash.hidden = !coarse;
        setToast(sbx ? T('t_sb') : T('t_go', { n: diff }), sbx ? 4 : 2); last = performance.now(); updateHUD(); beep(440, .15, 'triangle', .05, 880);
    }
    function pause() {
        if (state === 'playing') { state = 'paused'; screen = 'pause'; keys = {}; joy = null; showUI(); }
        else if (state === 'paused') { if (root) root.focus(); state = 'playing'; screen = ''; last = performance.now(); showUI(); }
    }
    function toMenu() { sbx = null; state = 'menu'; screen = 'menu'; if (hud.root) hud.root.hidden = true; showUI(); }
    function act(a) {
        const p = a.split(':'), k = p[0], v = p[1];
        if (k === 'start') { sbx = null; startGame(); }
        else if (k === 'sandbox') { state = 'menu'; screen = 'sandbox'; showUI(); }
        else if (k === 'sbstart') { sbx = readSandbox(); startGame(); }
        else if (k === 'sbreset') { sv.sb = {}; persist(); showUI(); }
        else if (k === 'shop') { state = 'menu'; screen = 'shop'; showUI(); }
        else if (k === 'menu' || k === 'quit') toMenu();
        else if (k === 'how') { const el = uiEl.querySelector('.ns-how'); if (el) el.hidden = !el.hidden; }
        else if (k === 'ach') { state = 'menu'; screen = 'ach'; showUI(); }
        else if (k === 'claim') { const a = ACH[v]; if (a && !sv.ach[v] && a[0]() >= a[1]) { sv.ach[v] = 1; try { BerkeCoin.add(a[2]); } catch (e) {  } persist(); sfx.pick(); showUI(); } }
        else if (k === 'resume') pause();
        else if (k === 'pause') pause();
        else if (k === 'mute') { sv.mute = !sv.mute; persist(); paintMute(); }
        else if (k === 'dash') dash();
        else if (k === 'pick') pickUpgrade(+v);
        else if (k === 'cls') {
            const c = CLASSES[v]; if (!c) return;
            if (!sv.unlocked[v]) { if (BerkeCoin.spend(c.cost)) { sv.unlocked[v] = 1; sv.cls = v; persist(); sfx.pick(); showUI(); note(T('unlocked')); } else note(T('noCoin')); }
            else { sv.cls = v; persist(); showUI(); }
        } else if (k === 'buy') {
            const l = sv.meta[v]; if (l == null || l >= META_MAX) return;
            if (BerkeCoin.spend(60 * (l + 1))) { sv.meta[v]++; persist(); sfx.pick(); showUI(); } else note(T('noCoin'));
        }
    }
    function paintMute() { if (hud.mute) hud.mute.innerHTML = ic(sv.mute ? 'mute' : 'vol', 18); }
    function resize() {
        if (!root || !cv) return; const w = Math.max(320, root.clientWidth), h = Math.max(240, root.clientHeight);
        W = w; H = h; DPR = Math.min(window.devicePixelRatio || 1, 2); cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); cv.style.width = W + 'px'; cv.style.height = H + 'px'; cx.setTransform(DPR, 0, 0, DPR, 0, 0);
        stars = []; for (let i = 0; i < 110; i++) stars.push({ x: Math.random() * W, y: Math.random() * H, r: rand(.5, 2), a: rand(.15, .7), s: rand(2, 15) });
        if (player) { player.x = clamp(player.x, player.r, W - player.r); player.y = clamp(player.y, player.r, H - player.r); }
    }
    function loop(t) {
        raf = requestAnimationFrame(loop);
        if (!host || !host.isConnected) { cancelAnimationFrame(raf); raf = 0; return; }
        const dt = Math.min((t - last) / 1000 || 0, .033); last = t;
        if (state === 'playing') update(dt); else { elapsed += dt; stars.forEach(s => { s.y += s.s * dt * .3; if (s.y > H) { s.y = 0; s.x = Math.random() * W; } }); }
        draw();
    }
    function onCoin() { const b = uiEl && uiEl.querySelector('[data-bal]'); if (b) b.textContent = coins(); }

    function build(body) {
        coarse = !!(window.matchMedia && matchMedia('(pointer:coarse)').matches);
        body.innerHTML = '';
        root = document.createElement('div'); root.className = 'ns-root'; root.tabIndex = -1;
        root.innerHTML = '<canvas class="ns-cv"></canvas>' +
            '<div class="ns-hud" hidden><div class="ns-top"><div class="ns-card"><div class="ns-lb">' + esc(T('hp')) + '</div><div class="ns-val" data-v="hp"></div><div class="ns-bar"><i data-v="hpbar"></i></div></div>' +
            '<div class="ns-card"><div class="ns-lb">' + esc(T('wave')) + '</div><div class="ns-val" data-v="wave"></div><div class="ns-lb" data-v="foes"></div></div>' +
            '<div class="ns-card"><div class="ns-lb">' + esc(T('score')) + '</div><div class="ns-val" data-v="score"></div><div class="ns-lb" data-v="lvl"></div></div></div>' +
            '<div class="ns-boss" data-v="boss" hidden><span>' + esc(T('boss')) + '</span><div class="ns-bar boss"><i data-v="bossbar"></i></div></div>' +
            '<div class="ns-toast" data-v="toast"></div><div class="ns-evt" data-v="evt" hidden></div><div class="ns-combo" data-v="combo"></div>' +
            '<div class="ns-tools"><button data-act="mute" data-v="mute" title="M"></button><button data-act="pause" title="Esc">' + ic('pause', 18) + '</button></div>' +
            '<button class="ns-dash" data-act="dash" data-v="dash" hidden>' + esc(T('dash')) + '</button><div class="ns-xp"><i data-v="xp"></i></div></div><div class="ns-ui"></div>';
        body.appendChild(root);
        cv = root.querySelector('.ns-cv'); cx = cv.getContext('2d'); uiEl = root.querySelector('.ns-ui'); hud = { root: root.querySelector('.ns-hud') };
        root.querySelectorAll('[data-v]').forEach(el => { hud[el.dataset.v] = el; }); paintMute();
        root.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b && root.contains(b)) { e.preventDefault(); act(b.dataset.act); if (state === 'playing') root.focus(); } });
        root.addEventListener('input', (e) => {
            if (e.target.id === 'ns-diff') { sv.diff = +e.target.value; persist(); const l = uiEl.querySelector('#ns-dl'), m = uiEl.querySelector('#ns-dm'); if (l) l.textContent = sv.diff + ' / 10 • ' + diffName(sv.diff); if (m) m.textContent = T('coinx', { m: diffMult(sv.diff) }); }
        });
        root.addEventListener('keydown', (e) => {
            const k = e.key.toLowerCase();
            if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].indexOf(k) >= 0 && state === 'playing') e.preventDefault();
            keys[k] = true;
            if (k === 'escape' || k === 'p') { if (state === 'playing' || state === 'paused') pause(); }
            else if (k === 'm') { sv.mute = !sv.mute; persist(); paintMute(); }
            else if (k === ' ') dash();
            else if (sbx && state === 'playing' && (k === 'b' || k === 'n' || k === 'k')) sbKey(k);
            else if (state === 'upgrade' && (k === '1' || k === '2' || k === '3')) pickUpgrade(+k - 1);
            else if (k === 'enter' && screen === 'menu' && e.target === root) startGame();
        });
        root.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
        root.addEventListener('focusout', (e) => { keys = {}; if (state === 'playing' && !root.contains(e.relatedTarget)) pause(); });
        cv.addEventListener('pointermove', (e) => {
            const r = cv.getBoundingClientRect(); const x = (e.clientX - r.left) * (W / r.width), y = (e.clientY - r.top) * (H / r.height);
            if (e.pointerType === 'mouse') { mouse.x = x; mouse.y = y; mouse.active = true; } else if (joy && joy.id === e.pointerId) { const vx = (x - joy.ox) / 50, vy = (y - joy.oy) / 50, l = Math.hypot(vx, vy) || 1; joy.vx = vx / Math.max(1, l); joy.vy = vy / Math.max(1, l); }
        });
        cv.addEventListener('pointerdown', (e) => {
            root.focus(); if (e.pointerType === 'mouse' || state !== 'playing') return; mouse.active = false;
            const r = cv.getBoundingClientRect(); joy = { id: e.pointerId, ox: (e.clientX - r.left) * (W / r.width), oy: (e.clientY - r.top) * (H / r.height), vx: 0, vy: 0 }; try { cv.setPointerCapture(e.pointerId); } catch (er) {  }
        });
        const jend = (e) => { if (joy && joy.id === e.pointerId) joy = null; }; cv.addEventListener('pointerup', jend); cv.addEventListener('pointercancel', jend);
        window.addEventListener('berkecoin:change', onCoin);
        ro = (typeof ResizeObserver !== 'undefined') ? new ResizeObserver(resize) : null; if (ro) ro.observe(root);
        resize(); state = 'menu'; screen = 'menu'; showUI(); last = performance.now(); raf = requestAnimationFrame(loop);
    }
    function teardown() {
        if (raf) cancelAnimationFrame(raf); raf = 0; if (ro) { try { ro.disconnect(); } catch (e) {  } ro = null; }
        window.removeEventListener('berkecoin:change', onCoin); clearTimeout(noteT);
        try { if (ac) ac.close(); } catch (e) {  } ac = null; host = null; root = null; cv = null; cx = null; uiEl = null; hud = {}; player = null; keys = {}; joy = null; state = 'menu';
    }
    return {
        render: function (body) { teardown(); sbx = null; host = body; sv = loadSave(); build(body); },
        teardown: teardown,
        _S: S
    };
})();
if (typeof window !== 'undefined') window.NeonStorm = NeonStorm;
if (typeof LiteApps !== 'undefined') {
    LiteApps.register('neonstorm', { setup: (win, body) => { body.style.overflow = 'hidden'; body.style.position = 'relative'; body.style.padding = '0'; NeonStorm.render(body); }, teardown: () => NeonStorm.teardown() });
}
if (typeof module !== 'undefined' && module.exports) module.exports = NeonStorm;
