
(function () {
  'use strict';
  const BC = window.BC = window.BC || {};

  const LANGS = ['tr', 'en', 'de', 'fr'];
  const NAMES = { tr: 'Türkçe', en: 'English', de: 'Deutsch', fr: 'Français' };

  const S = {
    'menu.play': ['Tek Kişilik', 'Singleplayer', 'Einzelspieler', 'Solo'],
    'menu.settings': ['Ayarlar', 'Options', 'Optionen', 'Options'],
    'menu.controls': ['Nasıl Oynanır?', 'How to Play', 'Spielanleitung', 'Comment jouer'],
    'menu.quit': ['Çıkış', 'Quit Game', 'Spiel beenden', 'Quitter'],
    'menu.language': ['Dil', 'Language', 'Sprache', 'Langue'],
    'menu.credit': ['BerkeOS için yapıldı', 'Made for BerkeOS', 'Für BerkeOS gemacht', 'Fait pour BerkeOS'],
    'menu.tagline': ['Sonsuz dünya • Gece & gündüz • Hayatta kalma & yaratıcı mod', 'Infinite world • Day & night • Survival & creative', 'Unendliche Welt • Tag & Nacht • Überleben & Kreativ', 'Monde infini • Jour & nuit • Survie & créatif'],
    'back': ['Geri', 'Back', 'Zurück', 'Retour'],
    'done': ['Bitti', 'Done', 'Fertig', 'Terminé'],
    'cancel': ['Vazgeç', 'Cancel', 'Abbrechen', 'Annuler'],
    'on': ['AÇIK', 'ON', 'AN', 'OUI'],
    'off': ['KAPALI', 'OFF', 'AUS', 'NON'],


    'menu.mp': ['Çok Oyunculu', 'Multiplayer', 'Mehrspieler', 'Multijoueur'],
    'mp.title': ['P2P Çok Oyunculu', 'P2P Multiplayer', 'P2P-Mehrspieler', 'Multijoueur P2P'],
    'mp.server': ['Sunucu', 'Server', 'Server', 'Serveur'],
    'mp.hostTitle': ['Oda oluştur', 'Create a room', 'Raum erstellen', 'Créer une salle'],
    'mp.hostWorld': ['Dünya seç', 'Select world', 'Welt wählen', 'Choisir un monde'],
    'mp.newWorldOpt': ['+ Yeni dünya (Yaratıcı)', '+ New world (Creative)', '+ Neue Welt (Kreativ)', '+ Nouveau monde (Créatif)'],
    'mp.newWorldName': ['Online Dünya', 'Online World', 'Online-Welt', 'Monde en ligne'],
    'mp.host': ['Oda Oluştur', 'Create Room', 'Raum erstellen', 'Créer la salle'],
    'mp.hostOpen': ['Sunucuyu Aç', 'Open Server', 'Server öffnen', 'Ouvrir le serveur'],
    'mp.joinTitle': ['Odaya katıl', 'Join a room', 'Raum beitreten', 'Rejoindre une salle'],
    'mp.code': ['Oda kodu', 'Room code', 'Raumcode', 'Code de la salle'],
    'mp.join': ['Katıl', 'Join', 'Beitreten', 'Rejoindre'],
    'mp.share': ['Bu kodu arkadaşlarınla paylaş.', 'Share this code with your friends.', 'Teile diesen Code mit deinen Freunden.', 'Partage ce code avec tes amis.'],
    'mp.badge': ['Oda: {c}', 'Room: {c}', 'Raum: {c}', 'Salle : {c}'],
    'mp.connecting': ['Bağlanıyor…', 'Connecting…', 'Verbinde…', 'Connexion…'],
    'mp.open': ['Oda açık! Kod: {c}', 'Room is open! Code: {c}', 'Raum ist offen! Code: {c}', 'Salle ouverte ! Code : {c}'],
    'mp.openToast': ['Oda açıldı — kod: {c}', 'Room open — code: {c}', 'Raum geöffnet — Code: {c}', 'Salle ouverte — code : {c}'],
    'mp.invalid': ['Geçersiz kod', 'Invalid code', 'Ungültiger Code', 'Code invalide'],
    'mp.timeout': ['Zaman aşımı', 'Timed out', 'Zeitüberschreitung', 'Délai dépassé'],
    'mp.notfound': ['Oda bulunamadı', 'Room not found', 'Raum nicht gefunden', 'Salle introuvable'],
    'mp.error': ['Hata: {e}', 'Error: {e}', 'Fehler: {e}', 'Erreur : {e}'],
    'mp.peerfail': ['PeerJS yüklenemedi (internet?)', 'Could not load PeerJS (internet?)', 'PeerJS konnte nicht geladen werden (Internet?)', 'Impossible de charger PeerJS (internet ?)'],
    'mp.waiting': ['Dünya bekleniyor…', 'Waiting for world…', 'Warte auf Welt…', 'Attente du monde…'],
    'mp.full': ['Sunucu dolu', 'Server full', 'Server voll', 'Serveur plein'],
    'mp.closed': ['Sunucu kapandı', 'Server closed', 'Server geschlossen', 'Serveur fermé'],
    'mp.joined': ['Bir oyuncu katıldı', 'A player joined', 'Ein Spieler ist beigetreten', 'Un joueur a rejoint'],
    'mp.left': ['Bir oyuncu ayrıldı', 'A player left', 'Ein Spieler ist gegangen', 'Un joueur est parti'],

    'worlds.title': ['Dünyanı Seç', 'Select World', 'Welt wählen', 'Choisir un monde'],
    'worlds.new': ['Yeni Dünya Oluştur', 'Create New World', 'Neue Welt erstellen', 'Créer un monde'],
    'worlds.play': ['Oyna', 'Play', 'Spielen', 'Jouer'],
    'worlds.delete': ['Sil', 'Delete', 'Löschen', 'Supprimer'],
    'worlds.empty': ['Henüz dünya yok. İlk dünyanı oluştur!', 'No worlds yet. Create your first one!', 'Noch keine Welten. Erstelle deine erste!', 'Aucun monde. Crée le premier !'],
    'worlds.confirmDelete': ['"{name}" kalıcı olarak silinsin mi?', 'Delete "{name}" forever?', '"{name}" endgültig löschen?', 'Supprimer « {name} » définitivement ?'],
    'worlds.played': ['Son oynama: {d}', 'Last played: {d}', 'Zuletzt gespielt: {d}', 'Dernière partie : {d}'],
    'worlds.never': ['hiç', 'never', 'nie', 'jamais'],
    'mode.survival': ['Hayatta Kalma', 'Survival', 'Überleben', 'Survie'],
    'mode.creative': ['Yaratıcı', 'Creative', 'Kreativ', 'Créatif'],
    'mode.survival.desc': ['Kaynak topla, eşya üret, hayatta kal.', 'Gather resources, craft, stay alive.', 'Sammle Ressourcen, baue, überlebe.', 'Récolte, fabrique, survis.'],
    'mode.creative.desc': ['Sınırsız blok, uçma, anında kırma.', 'Unlimited blocks, flying, instant breaking.', 'Unbegrenzte Blöcke, Fliegen, sofortiges Abbauen.', 'Blocs illimités, vol, casse instantanée.'],

    'create.title': ['Yeni Dünya', 'New World', 'Neue Welt', 'Nouveau monde'],
    'create.name': ['Dünya adı', 'World name', 'Weltname', 'Nom du monde'],
    'create.defaultName': ['Yeni Dünya', 'New World', 'Neue Welt', 'Nouveau monde'],
    'create.mode': ['Oyun modu', 'Game mode', 'Spielmodus', 'Mode de jeu'],
    'create.seed': ['Tohum (boş = rastgele)', 'Seed (blank = random)', 'Seed (leer = zufällig)', 'Graine (vide = aléatoire)'],
    'create.type': ['Dünya türü', 'World type', 'Welttyp', 'Type de monde'],
    'type.normal': ['Normal', 'Normal', 'Normal', 'Normal'],
    'type.mountain': ['Dağlık', 'Mountainous', 'Bergig', 'Montagneux'],
    'type.flat': ['Düz', 'Superflat', 'Flach', 'Plat'],
    'create.start': ['Dünyayı Oluştur', 'Create World', 'Welt erstellen', 'Créer le monde'],

    'settings.title': ['Ayarlar', 'Options', 'Optionen', 'Options'],
    'settings.language': ['Dil', 'Language', 'Sprache', 'Langue'],
    'settings.renderDist': ['Görüş mesafesi: {n} parça', 'Render distance: {n} chunks', 'Sichtweite: {n} Chunks', 'Distance d’affichage : {n} chunks'],
    'settings.fov': ['Görüş açısı: {n}°', 'FOV: {n}°', 'Sichtfeld: {n}°', 'Champ de vision : {n}°'],
    'settings.sens': ['Fare hassasiyeti: {n}%', 'Mouse sensitivity: {n}%', 'Mausempfindlichkeit: {n} %', 'Sensibilité souris : {n} %'],
    'settings.brightness': ['Parlaklık: {n}%', 'Brightness: {n}%', 'Helligkeit: {n} %', 'Luminosité : {n} %'],
    'settings.volume': ['Ses: {n}%', 'Volume: {n}%', 'Lautstärke: {n} %', 'Volume : {n} %'],
    'settings.clouds': ['Bulutlar: {v}', 'Clouds: {v}', 'Wolken: {v}', 'Nuages : {v}'],
    'settings.dayLength': ['Gün uzunluğu: {n} dk', 'Day length: {n} min', 'Tageslänge: {n} Min.', 'Durée du jour : {n} min'],
    'settings.bob': ['Yürüme sallantısı: {v}', 'View bobbing: {v}', 'Kamerawackeln: {v}', 'Balancement : {v}'],
    'settings.fps': ['FPS sayacı: {v}', 'FPS counter: {v}', 'FPS-Anzeige: {v}', 'Compteur FPS : {v}'],

    'pause.title': ['Oyun Duraklatıldı', 'Game Paused', 'Spiel pausiert', 'Jeu en pause'],
    'pause.resume': ['Oyuna Dön', 'Back to Game', 'Zurück zum Spiel', 'Reprendre'],
    'pause.settings': ['Ayarlar', 'Options', 'Optionen', 'Options'],
    'pause.controls': ['Kontroller', 'Controls', 'Steuerung', 'Commandes'],
    'pause.save': ['Kaydet', 'Save', 'Speichern', 'Sauvegarder'],
    'pause.quit': ['Kaydet ve Menüye Dön', 'Save & Quit to Title', 'Speichern & zum Titel', 'Sauver & retour au titre'],
    'pause.time': ['Günün saati', 'Time of day', 'Tageszeit', 'Heure du jour'],
    'time.dawn': ['Şafak', 'Dawn', 'Morgen', 'Aube'],
    'time.noon': ['Öğle', 'Noon', 'Mittag', 'Midi'],
    'time.dusk': ['Akşam', 'Dusk', 'Abend', 'Crépuscule'],
    'time.midnight': ['Gece yarısı', 'Midnight', 'Mitternacht', 'Minuit'],
    'pause.saved': ['Dünya kaydedildi', 'World saved', 'Welt gespeichert', 'Monde sauvegardé'],
    'pause.saveFail': ['Kaydedilemedi (depolama dolu?)', 'Could not save (storage full?)', 'Speichern fehlgeschlagen (Speicher voll?)', 'Échec de la sauvegarde (stockage plein ?)'],

    'err.webgl': ['WebGL başlatılamadı', 'WebGL failed to start', 'WebGL konnte nicht gestartet werden', 'Impossible de démarrer WebGL'],
    'key.mouse': ['FARE', 'MOUSE', 'MAUS', 'SOURIS'],
    'key.space': ['BOŞLUK', 'SPACE', 'LEERTASTE', 'ESPACE'],
    'key.ctrl': ['CTRL', 'CTRL', 'STRG', 'CTRL'],
    'key.shift': ['SHIFT', 'SHIFT', 'UMSCHALT', 'MAJ'],
    'key.lmb': ['SOL TIK', 'LMB', 'LINKSKLICK', 'CLIC G'],
    'key.rmb': ['SAĞ TIK', 'RMB', 'RECHTSKLICK', 'CLIC D'],
    'key.mmb': ['ORTA TIK', 'MMB', 'MITTELKLICK', 'CLIC M'],
    'ctl.camera': ['Üçüncü şahıs kamera', 'Third-person camera', 'Verfolgerperspektive', 'Caméra à la troisième personne'],
    'dbg.chunk': ['Parça', 'Chunk', 'Chunk', 'Chunk'],
    'dbg.loaded': ['yüklü', 'loaded', 'geladen', 'chargés'],
    'dbg.visible': ['görünür', 'visible', 'sichtbar', 'visibles'],
    'dbg.facing': ['Yön', 'Facing', 'Blickrichtung', 'Orientation'],
    'dbg.biome': ['Biyom', 'Biome', 'Biom', 'Biome'],
    'dbg.time': ['Saat', 'Time', 'Zeit', 'Heure'],
    'dbg.light': ['Işık', 'Light', 'Licht', 'Lumière'],
    'dbg.mode': ['Mod', 'Mode', 'Modus', 'Mode'],
    'dbg.seed': ['Tohum', 'Seed', 'Seed', 'Graine'],
    'dbg.entities': ['Varlık', 'Entities', 'Objekte', 'Entités'],
    'dbg.particles': ['Parçacık', 'Particles', 'Partikel', 'Particules'],
    'dbg.target': ['Hedef', 'Target', 'Ziel', 'Cible'],
    'dir.n': ['K', 'N', 'N', 'N'],
    'dir.s': ['G', 'S', 'S', 'S'],
    'dir.e': ['D', 'E', 'O', 'E'],
    'dir.w': ['B', 'W', 'W', 'O'],
    'biome.plains': ['ova', 'plains', 'Ebene', 'plaines'],
    'biome.desert': ['çöl', 'desert', 'Wüste', 'désert'],
    'biome.snowy': ['karlı', 'snowy', 'verschneit', 'neigeux'],
    'biome.forest': ['orman', 'forest', 'Wald', 'forêt'],
    'biome.mountain': ['dağ', 'mountain', 'Gebirge', 'montagne'],

    'controls.title': ['Nasıl Oynanır?', 'How to Play', 'Spielanleitung', 'Comment jouer'],
    'ctl.move': ['Hareket', 'Move', 'Bewegen', 'Se déplacer'],
    'ctl.look': ['Etrafa bak', 'Look around', 'Umsehen', 'Regarder'],
    'ctl.jump': ['Zıpla / yüz / uç', 'Jump / swim / fly up', 'Springen / schwimmen / hoch', 'Sauter / nager / monter'],
    'ctl.sprint': ['Koş', 'Sprint', 'Sprinten', 'Sprinter'],
    'ctl.sneak': ['Çömel / aşağı in', 'Sneak / fly down', 'Schleichen / runter', 'S’accroupir / descendre'],
    'ctl.break': ['Bloğu kır (basılı tut)', 'Break block (hold)', 'Block abbauen (halten)', 'Casser un bloc (maintenir)'],
    'ctl.place': ['Blok koy / ye', 'Place block / eat', 'Block setzen / essen', 'Poser un bloc / manger'],
    'ctl.pick': ['Bloğu seç (yaratıcı)', 'Pick block (creative)', 'Block auswählen (Kreativ)', 'Choisir le bloc (créatif)'],
    'ctl.hotbar': ['Hızlı çubuk', 'Hotbar slot', 'Schnellleiste', 'Barre rapide'],
    'ctl.scroll': ['Fare tekerleği', 'Mouse wheel', 'Mausrad', 'Molette'],
    'ctl.inv': ['Envanter', 'Inventory', 'Inventar', 'Inventaire'],
    'ctl.drop': ['Eşyayı at', 'Drop item', 'Item fallen lassen', 'Jeter l’objet'],
    'ctl.fly': ['Uçmayı aç/kapat (yaratıcı)', 'Toggle flight (creative)', 'Flug umschalten (Kreativ)', 'Activer le vol (créatif)'],
    'ctl.fly2': ['Boşluğa çift bas', 'Double-tap Space', 'Doppeltippe Leertaste', 'Double appui Espace'],
    'ctl.debug': ['Hata ayıklama bilgisi', 'Debug info', 'Debug-Info', 'Infos de debug'],
    'ctl.pause': ['Duraklat', 'Pause', 'Pause', 'Pause'],
    'ctl.touch': ['Dokunmatik: sol joystick = hareket, ekranı sürükle = bak.', 'Touch: left stick = move, drag the screen = look.', 'Touch: linker Stick = bewegen, Bildschirm ziehen = umsehen.', 'Tactile : stick gauche = bouger, glisser = regarder.'],

    'loading.title': ['Dünya hazırlanıyor…', 'Generating world…', 'Welt wird erzeugt…', 'Génération du monde…'],
    'loading.saving': ['Dünya kaydediliyor…', 'Saving world…', 'Welt wird gespeichert…', 'Sauvegarde du monde…'],
    'death.title': ['Öldün!', 'You died!', 'Du bist gestorben!', 'Vous êtes mort !'],
    'death.respawn': ['Yeniden Doğ', 'Respawn', 'Wiederbeleben', 'Réapparaître'],
    'death.title2': ['Ana Menü', 'Title Screen', 'Titelbildschirm', 'Écran titre'],
    'death.mob': ['Bir canavar seni yendi.', 'A monster got you.', 'Ein Monster hat dich erwischt.', 'Un monstre vous a eu.'],
    'death.fall': ['Çok yüksekten düştün.', 'You fell from a high place.', 'Du bist zu tief gefallen.', 'Vous êtes tombé de trop haut.'],
    'death.drown': ['Boğuldun.', 'You drowned.', 'Du bist ertrunken.', 'Vous vous êtes noyé.'],
    'death.cactus': ['Kaktüs seni dikenledi.', 'You were pricked by a cactus.', 'Ein Kaktus hat dich gestochen.', 'Un cactus vous a piqué.'],
    'death.hunger': ['Açlıktan öldün.', 'You starved to death.', 'Du bist verhungert.', 'Vous êtes mort de faim.'],
    'death.void': ['Boşluğa düştün.', 'You fell into the void.', 'Du bist in die Leere gefallen.', 'Vous êtes tombé dans le vide.'],

    'inv.title': ['Envanter', 'Inventory', 'Inventar', 'Inventaire'],
    'inv.crafting': ['Üretim', 'Crafting', 'Handwerk', 'Fabrication'],
    'inv.creative': ['Yaratıcı Envanter', 'Creative Inventory', 'Kreativ-Inventar', 'Inventaire créatif'],
    'inv.search': ['Ara…', 'Search…', 'Suchen…', 'Rechercher…'],
    'inv.trash': ['Çöp', 'Trash', 'Müll', 'Corbeille'],
    'inv.noRecipe': ['Üretilebilir tarif yok.', 'Nothing to craft yet.', 'Noch nichts herstellbar.', 'Rien à fabriquer.'],
    'inv.craftable': ['Üretilebilir', 'Craftable', 'Herstellbar', 'Fabricable'],
    'inv.allRecipes': ['Tüm tarifler', 'All recipes', 'Alle Rezepte', 'Toutes les recettes'],
    'inv.click': ['Tıkla: üret', 'Click to craft', 'Klicken zum Herstellen', 'Clique pour fabriquer'],
    'inv.hotbar': ['Hızlı Çubuk', 'Hotbar', 'Schnellleiste', 'Barre rapide'],
    'cat.all': ['Hepsi', 'All', 'Alle', 'Tout'],
    'cat.building': ['İnşaat', 'Building', 'Bauen', 'Construction'],
    'cat.nature': ['Doğa', 'Nature', 'Natur', 'Nature'],
    'cat.ores': ['Madenler', 'Ores', 'Erze', 'Minerais'],
    'cat.tools': ['Aletler', 'Tools', 'Werkzeuge', 'Outils'],
    'cat.food': ['Yiyecek & Malzeme', 'Food & Materials', 'Essen & Material', 'Nourriture & matériaux'],

    'toast.flyOn': ['Uçma: AÇIK', 'Flying: ON', 'Fliegen: AN', 'Vol : OUI'],
    'toast.flyOff': ['Uçma: KAPALI', 'Flying: OFF', 'Fliegen: AUS', 'Vol : NON'],
    'toast.full': ['Envanter dolu!', 'Inventory full!', 'Inventar voll!', 'Inventaire plein !'],
    'toast.noHarvest': ['Bu blok için daha iyi bir alet gerek.', 'You need a better tool for that.', 'Dafür brauchst du ein besseres Werkzeug.', 'Il faut un meilleur outil.'],
    'toast.bedrock': ['Anakaya kırılamaz.', 'Bedrock can’t be broken.', 'Grundgestein ist unzerstörbar.', 'Le bedrock est incassable.'],
    'toast.crafted': ['Üretildi: {name}', 'Crafted: {name}', 'Hergestellt: {name}', 'Fabriqué : {name}'],
    'toast.ate': ['Afiyet olsun!', 'Yum!', 'Lecker!', 'Miam !'],
    'toast.mode': ['Mod: {m}', 'Mode: {m}', 'Modus: {m}', 'Mode : {m}'],
    'toast.touchHelp': ['Sürükle: bak • Joystick: yürü', 'Drag: look • Stick: walk', 'Ziehen: umsehen • Stick: laufen', 'Glisser : regarder • Stick : marcher'],
    'toast.lockFail': ['Fare kilitlenemedi — tıklayarak devam et.', 'Could not lock the mouse — click to continue.', 'Maus nicht gesperrt — zum Fortfahren klicken.', 'Souris non verrouillée — clique pour continuer.'],
    'click.to.play': ['Oynamak için tıkla', 'Click to play', 'Zum Spielen klicken', 'Cliquez pour jouer'],
    'hud.day': ['Gün {n}', 'Day {n}', 'Tag {n}', 'Jour {n}'],
    'btn.jump': ['ZIPLA', 'JUMP', 'SPRING', 'SAUT'],
    'btn.break': ['KIR', 'BREAK', 'ABBAU', 'CASSER'],
    'btn.place': ['KOY', 'PLACE', 'SETZEN', 'POSER'],
    'btn.fly': ['UÇ', 'FLY', 'FLIEG', 'VOL'],
    'btn.inv': ['ENV', 'INV', 'INV', 'INV'],

    'b.grass': ['Çimen', 'Grass Block', 'Grasblock', 'Bloc d’herbe'],
    'b.dirt': ['Toprak', 'Dirt', 'Erde', 'Terre'],
    'b.stone': ['Taş', 'Stone', 'Stein', 'Pierre'],
    'b.cobble': ['Kırıktaş', 'Cobblestone', 'Bruchstein', 'Pierre taillée'],
    'b.log': ['Odun', 'Wood Log', 'Holzstamm', 'Bûche'],
    'b.leaves': ['Yaprak', 'Leaves', 'Laub', 'Feuilles'],
    'b.sand': ['Kum', 'Sand', 'Sand', 'Sable'],
    'b.planks': ['Tahta', 'Planks', 'Holzbretter', 'Planches'],
    'b.bedrock': ['Anakaya', 'Bedrock', 'Grundgestein', 'Bedrock'],
    'b.water': ['Su', 'Water', 'Wasser', 'Eau'],
    'b.snow': ['Kar', 'Snow', 'Schnee', 'Neige'],
    'b.cactus': ['Kaktüs', 'Cactus', 'Kaktus', 'Cactus'],
    'b.glass': ['Cam', 'Glass', 'Glas', 'Verre'],
    'b.coal_ore': ['Kömür Madeni', 'Coal Ore', 'Kohleerz', 'Minerai de charbon'],
    'b.iron_ore': ['Demir Madeni', 'Iron Ore', 'Eisenerz', 'Minerai de fer'],
    'b.gold_ore': ['Altın Madeni', 'Gold Ore', 'Golderz', 'Minerai d’or'],
    'b.diamond_ore': ['Elmas Madeni', 'Diamond Ore', 'Diamanterz', 'Minerai de diamant'],
    'b.gravel': ['Çakıl', 'Gravel', 'Kies', 'Gravier'],
    'b.sandstone': ['Kumtaşı', 'Sandstone', 'Sandstein', 'Grès'],
    'b.bricks': ['Tuğla', 'Bricks', 'Ziegel', 'Briques'],
    'b.tallgrass': ['Uzun Ot', 'Tall Grass', 'Hohes Gras', 'Hautes herbes'],
    'b.rose': ['Gül', 'Rose', 'Rose', 'Rose'],
    'b.dandelion': ['Karahindiba', 'Dandelion', 'Löwenzahn', 'Pissenlit'],
    'b.lamp': ['Lamba', 'Lamp', 'Lampe', 'Lampe'],
    'b.wool_white': ['Beyaz Yün', 'White Wool', 'Weiße Wolle', 'Laine blanche'],
    'b.wool_red': ['Kırmızı Yün', 'Red Wool', 'Rote Wolle', 'Laine rouge'],
    'b.wool_blue': ['Mavi Yün', 'Blue Wool', 'Blaue Wolle', 'Laine bleue'],
    'b.wool_green': ['Yeşil Yün', 'Green Wool', 'Grüne Wolle', 'Laine verte'],
    'b.wool_yellow': ['Sarı Yün', 'Yellow Wool', 'Gelbe Wolle', 'Laine jaune'],
    'b.wool_black': ['Siyah Yün', 'Black Wool', 'Schwarze Wolle', 'Laine noire'],

    'i.stick': ['Çubuk', 'Stick', 'Stock', 'Bâton'],
    'i.apple': ['Elma', 'Apple', 'Apfel', 'Pomme'],
    'i.coal': ['Kömür', 'Coal', 'Kohle', 'Charbon'],
    'i.iron': ['Demir Külçe', 'Iron Ingot', 'Eisenbarren', 'Lingot de fer'],
    'i.gold': ['Altın Külçe', 'Gold Ingot', 'Goldbarren', 'Lingot d’or'],
    'i.diamond': ['Elmas', 'Diamond', 'Diamant', 'Diamant'],
    'i.pick_wood': ['Tahta Kazma', 'Wooden Pickaxe', 'Holzspitzhacke', 'Pioche en bois'],
    'i.pick_stone': ['Taş Kazma', 'Stone Pickaxe', 'Steinspitzhacke', 'Pioche en pierre'],
    'i.pick_iron': ['Demir Kazma', 'Iron Pickaxe', 'Eisenspitzhacke', 'Pioche en fer'],
    'i.pick_diamond': ['Elmas Kazma', 'Diamond Pickaxe', 'Diamantspitzhacke', 'Pioche en diamant'],
    'i.axe_wood': ['Tahta Balta', 'Wooden Axe', 'Holzaxt', 'Hache en bois'],
    'i.axe_stone': ['Taş Balta', 'Stone Axe', 'Steinaxt', 'Hache en pierre'],
    'i.axe_iron': ['Demir Balta', 'Iron Axe', 'Eisenaxt', 'Hache en fer'],
    'i.axe_diamond': ['Elmas Balta', 'Diamond Axe', 'Diamantaxt', 'Hache en diamant'],
    'i.shovel_wood': ['Tahta Kürek', 'Wooden Shovel', 'Holzschaufel', 'Pelle en bois'],
    'i.shovel_stone': ['Taş Kürek', 'Stone Shovel', 'Steinschaufel', 'Pelle en pierre'],
    'i.shovel_iron': ['Demir Kürek', 'Iron Shovel', 'Eisenschaufel', 'Pelle en fer'],
    'i.shovel_diamond': ['Elmas Kürek', 'Diamond Shovel', 'Diamantschaufel', 'Pelle en diamant']
  };

  const SPLASH = {
    tr: ['Berke yaptı!', 'Sonsuz dünya!', 'Gündüz de var, gece de!', 'Güneş doğuyor!', 'Blok blok inşa et!', 'Yaratıcı mod: uç!', 'Kazma sallamaya hazır mısın?', '%100 çevrimdışı!', 'BerkeOS’ta çalışır!', 'Elmas arıyorum…', 'Gece zombi yok, söz!', 'Kare kare güzel!'],
    en: ['Made by Berke!', 'Infinite world!', 'Day AND night!', 'The sun is rising!', 'Build block by block!', 'Creative mode: fly!', 'Ready to swing a pickaxe?', '100% offline!', 'Runs on BerkeOS!', 'Looking for diamonds…', 'No zombies at night, promise!', 'Pixel-perfect!'],
    de: ['Von Berke gemacht!', 'Unendliche Welt!', 'Tag UND Nacht!', 'Die Sonne geht auf!', 'Block für Block bauen!', 'Kreativmodus: fliegen!', 'Bereit zum Schürfen?', '100 % offline!', 'Läuft auf BerkeOS!', 'Suche Diamanten…', 'Nachts keine Zombies, versprochen!', 'Pixelgenau!'],
    fr: ['Fait par Berke !', 'Monde infini !', 'Jour ET nuit !', 'Le soleil se lève !', 'Construis bloc par bloc !', 'Mode créatif : vole !', 'Prêt à piocher ?', '100 % hors ligne !', 'Tourne sur BerkeOS !', 'À la recherche de diamants…', 'Pas de zombies la nuit, promis !', 'Au pixel près !']
  };
  const TIPS = {
    tr: ['İpucu: Odun kırıp tahta üret, sonra kazma yap.', 'İpucu: Yaratıcı modda Boşluğa çift basarak uçabilirsin.', 'İpucu: Geceleri lamba koyarak etrafı aydınlat.', 'İpucu: Kaktüs dikenlidir, uzak dur!', 'İpucu: Yüksekten düşmek can götürür.', 'İpucu: Elmas ancak demir kazmayla çıkar.'],
    en: ['Tip: Break logs, craft planks, then make a pickaxe.', 'Tip: In creative, double-tap Space to fly.', 'Tip: Place lamps to light up the night.', 'Tip: Cacti hurt — keep your distance!', 'Tip: Falling from high places costs health.', 'Tip: Diamonds need an iron pickaxe.'],
    de: ['Tipp: Baumstämme abbauen, Bretter herstellen, dann eine Spitzhacke bauen.', 'Tipp: Im Kreativmodus Leertaste doppelt drücken zum Fliegen.', 'Tipp: Stelle Lampen auf, um die Nacht zu erhellen.', 'Tipp: Kakteen stechen — Abstand halten!', 'Tipp: Tiefe Stürze kosten Leben.', 'Tipp: Diamanten brauchen eine Eisenspitzhacke.'],
    fr: ['Astuce : casse des bûches, fabrique des planches puis une pioche.', 'Astuce : en créatif, double-appui sur Espace pour voler.', 'Astuce : pose des lampes pour éclairer la nuit.', 'Astuce : les cactus piquent, garde tes distances !', 'Astuce : une chute de haut fait perdre de la vie.', 'Astuce : les diamants demandent une pioche en fer.']
  };

  let lang = 'tr';
  const listeners = [];

  function t(key, params) {
    const e = S[key];
    let s = e ? (e[LANGS.indexOf(lang)] || e[1] || key) : key;
    if (params) for (const k in params) s = s.split('{' + k + '}').join(params[k]);
    return s;
  }
  function setLang(l) {
    if (LANGS.indexOf(l) < 0) l = 'en';
    lang = l;
    try { document.documentElement.lang = l; } catch (e) {}
    applyDom(document);
    listeners.forEach(fn => { try { fn(l); } catch (e) { console.error(e); } });
  }
  function applyDom(root) {
    root.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.getAttribute('data-i18n')); });
    root.querySelectorAll('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.getAttribute('data-i18n-ph')); });
    root.querySelectorAll('[data-i18n-title]').forEach(el => { el.title = t(el.getAttribute('data-i18n-title')); });
  }
  function pick(arr) { return arr[(Math.random() * arr.length) | 0]; }

  BC.LANGS = LANGS;
  BC.LANG_NAMES = NAMES;
  BC.STR = S;
  BC.t = t;
  BC.setLang = setLang;
  BC.getLang = () => lang;
  BC.onLang = fn => listeners.push(fn);
  BC.applyDom = applyDom;
  BC.randomSplash = () => pick(SPLASH[lang] || SPLASH.en);
  BC.randomTip = () => pick(TIPS[lang] || TIPS.en);
})();
