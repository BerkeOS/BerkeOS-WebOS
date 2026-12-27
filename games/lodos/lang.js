const LANG=(/[?&]lang=(tr|en|de|fr)\b/.exec(location.search)||[0,'tr'])[1];
const TX={
tr:{
help:['Işıklı postaları topla.','WASD: yürü, fare sürükle: bak','Boşluk: zıpla, basılı tut: süzül','E veya sağ tık basılı: halatla sallan','Duvara yürü + Boşluk: tırman','B: güç seç, Q: kullan','M: görev değiştir, P: duraklat','Telefonda: sol taraf yürü, sağ taraf bak'],
go:'Uçuşa başla',music:'Müzik',pause:'Duraklat',resume:'Devam et',powerWord:'Güç',powerIs:'Güç: ',jump:'Zıpla',rope:'Halat',
powers:['Atılım','Fırlayış','Ağır çekim'],modes:['Serbest posta','Acele posta','Halka rotası'],
score:'Puan',best:'Rekor',height:'Yükseklik',left:'Kalan',sec:'sn',energy:'Enerji',miss:'Tutunacak bina yok'
},
en:{
help:['Collect the glowing mail.','WASD: walk, drag the mouse: look','Space: jump, hold it: glide','Hold E or right click: swing on the rope','Walk into a wall + Space: climb','B: choose a power, Q: use it','M: change mission, P: pause','On a phone: left side walks, right side looks'],
go:'Take off',music:'Music',pause:'Pause',resume:'Resume',powerWord:'Power',powerIs:'Power: ',jump:'Jump',rope:'Rope',
powers:['Dash','Launch','Slow motion'],modes:['Free delivery','Rush delivery','Ring route'],
score:'Score',best:'Best',height:'Height',left:'Time left',sec:'s',energy:'Energy',miss:'No building to grab'
},
de:{
help:['Sammle die leuchtende Post.','WASD: laufen, Maus ziehen: umsehen','Leertaste: springen, halten: gleiten','E oder Rechtsklick halten: am Seil schwingen','Gegen die Wand laufen + Leertaste: klettern','B: Kraft wählen, Q: einsetzen','M: Mission wechseln, P: Pause','Am Handy: links laufen, rechts umsehen'],
go:'Abheben',music:'Musik',pause:'Pause',resume:'Weiter',powerWord:'Kraft',powerIs:'Kraft: ',jump:'Sprung',rope:'Seil',
powers:['Schub','Katapult','Zeitlupe'],modes:['Freie Post','Eilpost','Ringroute'],
score:'Punkte',best:'Rekord',height:'Höhe',left:'Noch',sec:'s',energy:'Energie',miss:'Kein Gebäude zum Festhalten'
},
fr:{
help:['Ramasse le courrier lumineux.','WASD : marcher, glisser la souris : regarder','Espace : sauter, maintenir : planer','Maintenir E ou clic droit : se balancer à la corde','Marcher contre un mur + Espace : grimper','B : choisir un pouvoir, Q : l’utiliser','M : changer de mission, P : pause','Sur téléphone : à gauche pour marcher, à droite pour regarder'],
go:'Décoller',music:'Musique',pause:'Pause',resume:'Reprendre',powerWord:'Pouvoir',powerIs:'Pouvoir : ',jump:'Saut',rope:'Corde',
powers:['Élan','Envol','Ralenti'],modes:['Courrier libre','Courrier express','Parcours d’anneaux'],
score:'Score',best:'Record',height:'Hauteur',left:'Reste',sec:'s',energy:'Énergie',miss:'Aucun bâtiment à agripper'
}
}[LANG];
document.documentElement.lang=LANG;
{const set=(id,text)=>{document.getElementById(id).textContent=text};
set('bp','B  '+TX.powerIs+TX.powers[0]);set('bm','M  '+TX.modes[0]);set('mz',TX.music);set('pz',TX.pause);
set('bq',TX.powerWord);set('bj',TX.jump);set('br',TX.rope);
document.getElementById('help').innerHTML='<b>Lodos Postası</b><br>'+TX.help.join('<br>')+'<br><button id="go">'+TX.go+'</button>';}
