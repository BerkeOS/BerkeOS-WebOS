const LANG=(/[?&]lang=(tr|en|de|fr)\b/.exec(location.search)||[0,'tr'])[1];
const TX={
tr:{
title:'Anka: İstanbul’u Uyandır',intro:'İstanbul’un ışığı söndü. Küllerinden doğup şehri uyandır.',go:'Hikâyeyi başlat',skip:'Girişi atla',
places:['Galata Kulesi','Ayasofya','Süleymaniye','Kız Kulesi','Boğaz Köprüsü','Çamlıca Kulesi'],
tasks:['çevresindeki 5 kıvılcımı topla','yakınında F ile alev saç','etrafında tam tur at','yüksekten hızla dalıp dokun','altından uçarak geç','tepesine tırman'],
wins:['Galata Kulesi gözlerini açtı. Sokak lambaları yanıyor.','Alevin kubbeye değdi. Tarihi yarımada ısınıyor.','Kanatlarının rüzgârı Süleymaniye’nin sisini dağıttı.','Dalışın denizi aydınlattı. Kız Kulesi seni selamlıyor.','İki yaka yeniden kavuştu.','Çamlıca’dan bakınca Kara Sis geri çekiliyor.'],
finale:'Kara Sis dağıldı. İstanbul uyandı; artık gökyüzü senin, Anka.',
reborn:'Küllerinden yeniden yükseliyorsun!',edge:'Şehrin sınırı, geri dönüyorsun.',
help:'W/↑ yüksel, S/↓ dal, A/D dön, Boşluk kanat çırp, Shift dalış, F alev, E hedef değiştir, R kurtul. Dokunmatik: sürükle, 2 parmak kanat, 3 parmak alev. H: bu yardım.',
speed:'Hız',kmh:'km/sa',alt:'İrtifa',power:'Güç',
story:['Bir zamanlar İstanbul, geceleri bile ışıl ışıl bir şehirdi.','Sonra bir akşam, Boğaz’dan Kara Sis yükseldi.','Altı semtin közü söndü. Şehir renklerini unuttu.','Ama Kız Kulesi’nde, küllerin altında bir kor hâlâ yanıyordu.','O kor, Anka’ydı.','Uyan, Anka. İstanbul seni bekliyor.'],
start:'Altı semtin ışığını geri getir. Altın halkaları takip et.'
},
en:{
title:'Anka: Wake Istanbul',intro:'Istanbul’s light has gone out. Rise from your ashes and wake the city.',go:'Start the story',skip:'Skip intro',
places:['Galata Tower','Hagia Sophia','Süleymaniye','Maiden’s Tower','Bosphorus Bridge','Çamlıca Tower'],
tasks:['collect the 5 sparks around it','breathe fire nearby with F','fly a full circle around it','dive fast from high up and touch it','fly underneath it','climb to its top'],
wins:['The Galata Tower has opened its eyes. The street lamps are lighting up.','Your flame touched the dome. The historic peninsula is warming up.','The wind of your wings swept the fog away from Süleymaniye.','Your dive lit up the sea. The Maiden’s Tower salutes you.','The two shores are reunited.','Seen from Çamlıca, the Black Fog is retreating.'],
finale:'The Black Fog has scattered. Istanbul is awake; the sky is yours now, Anka.',
reborn:'You rise again from your ashes!',edge:'Edge of the city, turning you back.',
help:'W/↑ climb, S/↓ descend, A/D turn, Space flap, Shift dive, F fire, E switch target, R recover. Touch: drag, 2 fingers flap, 3 fingers fire. H: this help.',
speed:'Speed',kmh:'km/h',alt:'Altitude',power:'Power',
story:['Once, Istanbul was a city that glittered even at night.','Then one evening, the Black Fog rose from the Bosphorus.','The embers of six districts went out. The city forgot its colours.','But at the Maiden’s Tower, under the ashes, one ember was still burning.','That ember was Anka.','Wake up, Anka. Istanbul is waiting for you.'],
start:'Bring back the light of the six districts. Follow the golden rings.'
},
de:{
title:'Anka: Wecke Istanbul',intro:'Istanbuls Licht ist erloschen. Erhebe dich aus deiner Asche und wecke die Stadt.',go:'Geschichte starten',skip:'Intro überspringen',
places:['Galataturm','Hagia Sophia','Süleymaniye','Leanderturm','Bosporus-Brücke','Çamlıca-Turm'],
tasks:['sammle die 5 Funken ringsum','speie in der Nähe mit F Feuer','fliege eine ganze Runde darum','stürze schnell von hoch oben darauf','fliege darunter hindurch','steige bis zur Spitze'],
wins:['Der Galataturm hat die Augen geöffnet. Die Straßenlaternen gehen an.','Deine Flamme hat die Kuppel berührt. Die historische Halbinsel erwärmt sich.','Der Wind deiner Flügel hat den Nebel über der Süleymaniye vertrieben.','Dein Sturzflug hat das Meer erleuchtet. Der Leanderturm grüßt dich.','Die beiden Ufer sind wieder vereint.','Von Çamlıca aus sieht man den Schwarzen Nebel weichen.'],
finale:'Der Schwarze Nebel hat sich aufgelöst. Istanbul ist erwacht; der Himmel gehört jetzt dir, Anka.',
reborn:'Du erhebst dich neu aus deiner Asche!',edge:'Stadtgrenze, du kehrst um.',
help:'W/↑ steigen, S/↓ sinken, A/D drehen, Leertaste flattern, Shift Sturzflug, F Feuer, E Ziel wechseln, R retten. Touch: ziehen, 2 Finger flattern, 3 Finger Feuer. H: diese Hilfe.',
speed:'Tempo',kmh:'km/h',alt:'Höhe',power:'Kraft',
story:['Einst war Istanbul eine Stadt, die selbst nachts funkelte.','Dann stieg eines Abends der Schwarze Nebel aus dem Bosporus auf.','Die Glut von sechs Vierteln erlosch. Die Stadt vergaß ihre Farben.','Doch am Leanderturm glomm unter der Asche noch ein Funke.','Dieser Funke war Anka.','Wach auf, Anka. Istanbul wartet auf dich.'],
start:'Bring das Licht der sechs Viertel zurück. Folge den goldenen Ringen.'
},
fr:{
title:'Anka : réveille Istanbul',intro:'La lumière d’Istanbul s’est éteinte. Renais de tes cendres et réveille la ville.',go:'Commencer l’histoire',skip:'Passer l’intro',
places:['Tour de Galata','Sainte-Sophie','Süleymaniye','Tour de Léandre','Pont du Bosphore','Tour de Çamlıca'],
tasks:['ramasse les 5 étincelles autour','crache du feu à proximité avec F','fais un tour complet autour','plonge vite de très haut pour la toucher','passe en volant dessous','monte jusqu’au sommet'],
wins:['La tour de Galata a ouvert les yeux. Les réverbères s’allument.','Ta flamme a touché la coupole. La péninsule historique se réchauffe.','Le vent de tes ailes a dissipé le brouillard de la Süleymaniye.','Ton plongeon a illuminé la mer. La tour de Léandre te salue.','Les deux rives sont de nouveau réunies.','Vu de Çamlıca, le Brouillard Noir recule.'],
finale:'Le Brouillard Noir s’est dissipé. Istanbul s’est réveillée ; le ciel est à toi désormais, Anka.',
reborn:'Tu renais de tes cendres !',edge:'Limite de la ville, demi-tour.',
help:'W/↑ monter, S/↓ descendre, A/D tourner, Espace battre des ailes, Shift piquer, F feu, E changer de cible, R te dégager. Tactile : glisser, 2 doigts battre des ailes, 3 doigts feu. H : cette aide.',
speed:'Vitesse',kmh:'km/h',alt:'Altitude',power:'Énergie',
story:['Autrefois, Istanbul scintillait même la nuit.','Puis un soir, le Brouillard Noir s’est levé du Bosphore.','Les braises de six quartiers se sont éteintes. La ville a oublié ses couleurs.','Mais à la tour de Léandre, sous les cendres, une braise brûlait encore.','Cette braise, c’était Anka.','Réveille-toi, Anka. Istanbul t’attend.'],
start:'Rends leur lumière aux six quartiers. Suis les anneaux dorés.'
}
}[LANG];
document.documentElement.lang=LANG;
document.title=TX.title;
document.querySelector('#menu p').textContent=TX.intro;
document.getElementById('go').textContent=TX.go;
document.getElementById('fast').textContent=document.getElementById('skip').textContent=TX.skip;
