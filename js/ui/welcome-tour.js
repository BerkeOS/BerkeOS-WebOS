(function () {
    'use strict';
    if (window.BerkeWelcome) return;

    const K_PENDING = 'berkeos_welcome_pending';
    const K_DONE = 'berkeos_welcome_done';
    const LOGO = 'assets/icons/logo-blue.webp';
    const LANGS = ['tr', 'en', 'de', 'fr'];

    const TXT = {
        tr: {
            note: `# 🎉 BerkeOS'a hoş geldin, {name}! 🎉

> 👋 **Kurulum bitti, bu cihaz artık resmen senin.** Bu pencereyi kapatmadan önce bir dakikanı ayır, seni hızlıca tanıştırayım. *Söz, sıkıcı olmayacak!* 😄

---

## 🌟 BerkeOS nedir?

Tarayıcının **içinde** çalışan, kendi masaüstü, pencereleri, dosya sistemi ve uygulamaları olan bir **işletim sistemi**.

- 📦 **Kurulacak program yok.** Sekmeyi aç, kullanmaya başla.
- 💾 **Dosyaların bu tarayıcıda saklanır.** Bulut hesabı ya da kayıt gerekmez.
- 🌍 **4 dil:** Türkçe, İngilizce, Almanca, Fransızca.
- 🪟 **Gerçek masaüstü hissi:** pencereler, görev çubuğu, widget'lar, sağ tık menüleri.

---

## 🧰 İçinde neler var?

### 📁 Dosyalar ve sistem
- **Dosya Gezgini** ve **Terminal**: klasörler, kopyala/kes/yapıştır, hızlı önizleme
- **Görev Yöneticisi**, **Ayarlar**, **Kurtarma menüsü**

### ✍️ Ofis ve yaratıcılık
- **Belge Düzenleyici**, **E-Tablo**, **Sunum**, **PDF Okuyucu**
- **Markdown Editörü** (şu an okuduğun yer!), **Not Defteri**, **Fotoğraf Editörü**, **Beyaz Tahta**
- 📌 **Yapışkan Notlar** ve 📅 **Takvim**

### 🧠 Yapay zekâ
- **BerkeAI**: sor, yazdır, özetlet
- **Berke** sesli asistan: *"Not Defteri'ni aç"*, *"hava nasıl?"*, *"10 dakikalık zamanlayıcı kur"* de, yeter

### 💬 Sosyal ve eğlence
- **BerkeChat**: arkadaşlarınla odalarda, doğrudan (P2P) sohbet et
- **BerkeOyun**: Uno, Satranç, Tavla, Dama, Mafia, Tombala, Wordle, Pinball, **NeonKapan** ve daha fazlası
- 🎵 **Müzik**, 🎬 **Video**, 🌦️ **Hava Durumu**

### 🎨 Kendine göre ayarla
- Duvar kağıdı (Vikipedi fotoğrafları dahil), **canlı duvar kağıdı**
- Alt bar stilleri, **Liquid Glass** görünümü, macOS tarzı pencere düğmeleri

---

## ⌨️ Sihirli kısayollar

| Kısayol | Ne yapar? |
|:--|:--|
| **Ctrl + Space** | ⚡ Komut paleti: her şeyi ara, aç, çalıştır |
| **Alt + A** | 🎙️ Sesli asistan Berke |
| **Ctrl + Shift + Space** | 🧠 BerkeAI sohbeti |
| **Alt + X** | 🔀 Pencereler arasında geç |
| **F3** | 🪟 Mission Control (tüm pencerelere kuşbakışı) |
| **Alt + Enter** | 🖥️ Açık uygulamayı tam ekran yap |
| **Alt + Q** | ⚙️ Hızlı işlemler |
| **Alt + W** | 🧩 Widget panosu |
| **Alt + F2** | ▶️ Çalıştır |
| **Alt + M** | 📊 Görev Yöneticisi |
| **Ctrl + Shift + K** | 🔧 Kurtarma menüsü (bir şey ters giderse) |

**Cihaz açılırken:** **F2** Gelişmiş Kurulum · **F8** Kurtarma · **F12** Önyükleme Seçenekleri

---

## ✅ İlk 5 dakika için mini liste

- [ ] **Ctrl + Space** bas ve "ayarlar" yaz
- [ ] Duvar kağıdını beğendiğin bir tanesiyle değiştir
- [ ] Dosya Gezgini'nde bir klasör aç, bir dosyaya **Space** basıp önizle
- [ ] **Alt + A** ile Berke'ye bir şey sor
- [ ] BerkeOyun'da bir tur Uno oyna 🃏

> 💡 **İpucu:** Bu listedeki kutuları önizlemede tıklayarak işaretleyebilirsin.

---

## 🛟 Bir şey ters giderse?

**Panik yok!** \`Alt + M\` Görev Yöneticisi'ni, \`Ctrl + Shift + K\` Kurtarma menüsünü açar. Aklına takılan olursa komut paletine *"tur"* yazarak turu istediğin an yeniden başlatabilirsin.

---

## 🐞 Hata mı buldun?

Bir şey bozuk görünüyorsa ya da bir fikrin varsa bana yaz: [berkeoshtml@gmail.com](mailto:berkeoshtml@gmail.com)

> 💌 *Her mesajı okuyorum, teşekkürler!*

---

🐾 **Şimdi bu pencereyi kapat.** Küçük bir sürprizim var...

### İyi eğlenceler, {name}! 🚀`,
            ask: `Hey {name}! 👋 Ben BerkeOS Pet! Markdown editörünü kapattığını gördüm. Yardıma ihtiyacın var mı? İstersen sana BerkeOS'u adım adım gezdireyim!`,
            yes: `Evet, göster! ✨`, no: `Hayır, sağ ol`,
            bye: `Pekala! 😊 İhtiyacın olursa Ctrl + Space'e basıp "tur" yaz, hemen gelirim. Keyfini çıkar!`,
            next: `İleri →`, back: `← Geri`, skip: `Turu bitir`, finish: `Bitir 🎉`, tryit: `Şimdi dene`,
            step: `{n} / {m}`,
            skipMsg: `Tamam, turu burada bırakıyoruz! 👋 İstediğin zaman Ctrl + Space → "tur" yazarak beni geri çağırabilirsin.`,
            keep: `Tur bitti, harikaydın! 🎉 Son bir soru: Beni masaüstünde tutayım mı? Sağ altta durup ara sıra sohbet ederim. (Ayarlarını BerkeOS Pet uygulamasından değiştirebilirsin.)`,
            keepYes: `Evet, kal! 🐾`, keepNo: `Hayır, sağ ol`,
            keepYesMsg: `Yaşasın! 🥳 Sağ altta olacağım. Bir şeye ihtiyacın olursa bana tıkla!`,
            keepNoMsg: `Olur! 👋 Yine de ihtiyacın olursa Ctrl + Space → "tur" ya da Başlat menüsünden BerkeOS Pet'i bulabilirsin. Görüşürüz!`,
            cmd: `Tanıtım turu (BerkeOS Pet ile)`, cmdKeys: `tur tanıtım hoş geldin rehber tour welcome guide pet`,
            s: {
                hi: [`Merhaba, ben BerkeOS Pet! 🐾`, `BerkeOS'un en güzel yerlerini sana göstereceğim. Sadece 11 kısa durak var; canlı tutmaya çalışacağım! İstediğin an "Turu bitir" diyebilirsin. Hazırsan başlayalım!`],
                desk: [`Masaüstün 🖥️`, `Altta görev çubuğu var: uygulamalar, arama ve saat orada. Masaüstündeki simgelerle uygulamaları açabilir, sürükleyip istediğin yere koyabilirsin. Sağ tıklayınca da bir sürü menü çıkar!\nİstersen [[Alt + W]] ile widget panosunu aç.`],
                pal: [`Komut paleti: tek tuşla her şey ⚡`, `Uygulama aç, ayar bul, tema değiştir... hepsi için tek kapı: [[Ctrl + Space]]. Yazmaya başla, Enter'a bas, bitti! Kapatmak için Esc.`],
                files: [`Dosya Gezgini 📁`, `Klasörler, kopyala/kes/yapıştır ([[Ctrl + C]] [[Ctrl + X]] [[Ctrl + V]]), [[F2]] ile yeniden adlandırma. Bir dosyayı seçip [[Space]] tuşuna basarsan açmadan önizlersin. Fareyle dikdörtgen çizerek birden çok dosya da seçebilirsin. Terminal de hemen yanında!`],
                office: [`Ofis ve yaratıcılık ✍️`, `Belge Düzenleyici, E-Tablo, Sunum, PDF Okuyucu, Fotoğraf Editörü ve Beyaz Tahta, Not Defteri... Okul ödevi de olsa iş de olsa her şey burada, hem de pencereler halinde yan yana.`],
                ai: [`BerkeAI ve Berke Asistan 🧠`, `[[Ctrl + Shift + Space]] ile BerkeAI sohbeti, [[Alt + A]] ile sesli asistan Berke. Sor, yazdır, özetlet; uygulama açtır, hava durumunu ya da zamanlayıcıyı söyle.\nBaşlamak için Ayarlar → Yapay Zeka bölümüne Groq API anahtarını eklemen yeterli.`],
                chat: [`BerkeChat 💬`, `Oda kur, arkadaşlarını çağır ve doğrudan (P2P) sohbet et. Mesajlaşmak için ayrı bir uygulama ya da hesap gerekmiyor, hepsi BerkeOS'un içinde!`],
                games: [`BerkeOyun 🎮`, `Uno, Satranç, Tavla, Dama, Mafia, Tombala, Wordle, Pinball, neon tahta oyunu NeonKapan ve daha fazlası. Botlara karşı oyna ya da arkadaşlarınla yarış. Sıkılmak yok!`],
                win: [`Pencere sihirbazlığı 🪄`, `[[Alt + X]] pencereler arasında geçer, [[F3]] tüm pencerelere kuşbakışı verir (Mission Control), [[Alt + Enter]] açık uygulamayı tam ekran yapar, [[Alt + Q]] hızlı işlemleri açar. Pencereleri ekranın kenarlarına sürükleyip yan yana da dizebilirsin.`],
                look: [`Kendi tarzın 🎨`, `Ayarlar → Kişiselleştirme'de duvar kağıdını (Vikipedi fotoğrafları ve canlı duvar kağıtları dahil), alt bar stilini, Liquid Glass görünümünü ve macOS tarzı pencere düğmelerini seçebilirsin. Burası senin evin, istediğin gibi döşe!`],
                safe: [`Güvenlik ağın 🛟`, `Bir şey ters giderse panik yok! [[Alt + M]] Görev Yöneticisi'ni, [[Ctrl + Shift + K]] Kurtarma menüsünü açar. Cihaz açılırken [[F2]] Gelişmiş Kurulum, [[F8]] Kurtarma, [[F12]] Önyükleme Seçenekleri'ne götürür.`]
            }
        },
        en: {
            note: `# 🎉 Welcome to BerkeOS, {name}! 🎉

> 👋 **Setup is done and this device is officially yours.** Before you close this window, give me one minute to show you around. *Promise, it won't be boring!* 😄

---

## 🌟 What is BerkeOS?

An **operating system** that runs **inside** your browser, with its own desktop, windows, file system and apps.

- 📦 **Nothing to install.** Open the tab and start using it.
- 💾 **Your files are stored in this browser.** No cloud account or sign-up needed.
- 🌍 **4 languages:** Turkish, English, German, French.
- 🪟 **A real desktop feel:** windows, taskbar, widgets, right-click menus.

---

## 🧰 What's inside?

### 📁 Files and system
- **File Explorer** and **Terminal**: folders, copy/cut/paste, quick preview
- **Task Manager**, **Settings**, **Recovery menu**

### ✍️ Office and creativity
- **Document Editor**, **Spreadsheet**, **Presentation**, **PDF Reader**
- **Markdown Editor** (where you're reading this!), **Notepad**, **Photo Editor**, **Whiteboard**
- 📌 **Sticky Notes** and 📅 **Calendar**

### 🧠 Artificial intelligence
- **BerkeAI**: ask, write, summarize
- **Berke** voice assistant: just say *"open Notepad"*, *"what's the weather?"*, *"set a 10 minute timer"*

### 💬 Social and fun
- **BerkeChat**: chat directly (P2P) with your friends in rooms
- **BerkeOyun**: Uno, Chess, Backgammon, Draughts, Mafia, Tombala, Wordle, Pinball, **NeonKapan** and more
- 🎵 **Music**, 🎬 **Video**, 🌦️ **Weather**

### 🎨 Make it yours
- Wallpapers (including Wikipedia photos), **live wallpapers**
- Taskbar styles, the **Liquid Glass** look, macOS-style window buttons

---

## ⌨️ Magic shortcuts

| Shortcut | What it does |
|:--|:--|
| **Ctrl + Space** | ⚡ Command palette: search, open, run anything |
| **Alt + A** | 🎙️ Berke voice assistant |
| **Ctrl + Shift + Space** | 🧠 BerkeAI chat |
| **Alt + X** | 🔀 Switch between windows |
| **F3** | 🪟 Mission Control (bird's-eye view of all windows) |
| **Alt + Enter** | 🖥️ Make the open app fullscreen |
| **Alt + Q** | ⚙️ Quick actions |
| **Alt + W** | 🧩 Widget board |
| **Alt + F2** | ▶️ Run |
| **Alt + M** | 📊 Task Manager |
| **Ctrl + Shift + K** | 🔧 Recovery menu (if something goes wrong) |

**At startup:** **F2** Advanced Setup · **F8** Recovery · **F12** Boot Options

---

## ✅ A mini checklist for your first 5 minutes

- [ ] Press **Ctrl + Space** and type "settings"
- [ ] Change the wallpaper to one you like
- [ ] Open a folder in File Explorer and press **Space** on a file to preview it
- [ ] Ask Berke something with **Alt + A**
- [ ] Play a round of Uno in BerkeOyun 🃏

> 💡 **Tip:** You can tick the boxes in this list by clicking them in the preview.

---

## 🛟 If something goes wrong?

**Don't panic!** \`Alt + M\` opens the Task Manager, \`Ctrl + Shift + K\` the Recovery menu. If you get stuck, type *"tour"* in the command palette to restart the tour any time.

---

## 🐞 Found a bug?

If something looks broken or you have an idea, write to me: [berkeoshtml@gmail.com](mailto:berkeoshtml@gmail.com)

> 💌 *I read every message, thank you!*

---

🐾 **Now close this window.** I have a little surprise for you...

### Have fun, {name}! 🚀`,
            ask: `Hey {name}! 👋 I'm BerkeOS Pet! I saw you closed the Markdown editor. Do you need any help? I can walk you through BerkeOS step by step!`,
            yes: `Yes, show me! ✨`, no: `No, thanks`,
            bye: `Alright! 😊 If you need me, press Ctrl + Space and type "tour" and I'll be right there. Enjoy!`,
            next: `Next →`, back: `← Back`, skip: `End tour`, finish: `Finish 🎉`, tryit: `Try it now`,
            step: `{n} / {m}`,
            skipMsg: `Okay, we'll stop here! 👋 You can call me back any time with Ctrl + Space → "tour".`,
            keep: `Tour done, you were great! 🎉 One last question: should I stay on your desktop? I'll hang out in the bottom right and chat now and then. (You can change my settings in the BerkeOS Pet app.)`,
            keepYes: `Yes, stay! 🐾`, keepNo: `No, thanks`,
            keepYesMsg: `Yay! 🥳 I'll be in the bottom right. Click me if you need anything!`,
            keepNoMsg: `No problem! 👋 If you need me, use Ctrl + Space → "tour" or find BerkeOS Pet in the Start menu. See you!`,
            cmd: `Welcome tour (with BerkeOS Pet)`, cmdKeys: `tour welcome guide intro help pet tur tanıtım`,
            s: {
                hi: [`Hi, I'm BerkeOS Pet! 🐾`, `I'll show you the best parts of BerkeOS. There are only 11 quick stops, and I'll try to keep it lively! You can hit "End tour" any time. Ready? Let's go!`],
                desk: [`Your desktop 🖥️`, `The taskbar at the bottom holds your apps, search and the clock. Open apps with the desktop icons, or drag them wherever you like. Right-click for lots of menus!\nOpen the widget board with [[Alt + W]] if you like.`],
                pal: [`Command palette: everything in one key ⚡`, `Open apps, find settings, switch themes... one door for it all: [[Ctrl + Space]]. Start typing, press Enter, done! Esc closes it.`],
                files: [`File Explorer 📁`, `Folders, copy/cut/paste ([[Ctrl + C]] [[Ctrl + X]] [[Ctrl + V]]), rename with [[F2]]. Select a file and press [[Space]] to preview it without opening. Drag a rectangle with the mouse to select many files. The Terminal is right next door!`],
                office: [`Office and creativity ✍️`, `Document Editor, Spreadsheet, Presentation, PDF Reader, Photo Editor & Whiteboard, Notepad... homework or work, it all lives here, in windows side by side.`],
                ai: [`BerkeAI and the Berke Assistant 🧠`, `[[Ctrl + Shift + Space]] opens BerkeAI chat, [[Alt + A]] the Berke voice assistant. Ask, write, summarize; open apps, ask for the weather or a timer.\nTo get started, just add your Groq API key under Settings → AI.`],
                chat: [`BerkeChat 💬`, `Create a room, invite your friends and chat directly (P2P). No separate messaging app or account needed, it's all inside BerkeOS!`],
                games: [`BerkeOyun 🎮`, `Uno, Chess, Backgammon, Draughts, Mafia, Tombala, Wordle, Pinball, the neon board game NeonKapan and more. Play against bots or race your friends. No boredom allowed!`],
                win: [`Window wizardry 🪄`, `[[Alt + X]] switches windows, [[F3]] gives a bird's-eye view (Mission Control), [[Alt + Enter]] makes the open app fullscreen, [[Alt + Q]] opens quick actions. You can also drag windows to the screen edges to tile them side by side.`],
                look: [`Your own style 🎨`, `In Settings → Personalization you can pick your wallpaper (including Wikipedia photos and live wallpapers), taskbar style, the Liquid Glass look and macOS-style window buttons. It's your home, decorate it!`],
                safe: [`Your safety net 🛟`, `If something goes wrong, don't panic! [[Alt + M]] opens the Task Manager, [[Ctrl + Shift + K]] the Recovery menu. At startup, [[F2]] opens Advanced Setup, [[F8]] Recovery and [[F12]] Boot Options.`]
            }
        },
        de: {
            note: `# 🎉 Willkommen bei BerkeOS, {name}! 🎉

> 👋 **Die Einrichtung ist fertig und dieses Gerät gehört jetzt offiziell dir.** Bevor du dieses Fenster schließt, nimm dir eine Minute, ich zeige dir kurz alles. *Versprochen, es wird nicht langweilig!* 😄

---

## 🌟 Was ist BerkeOS?

Ein **Betriebssystem**, das **in** deinem Browser läuft, mit eigenem Desktop, Fenstern, Dateisystem und eigenen Apps.

- 📦 **Nichts zu installieren.** Tab öffnen und loslegen.
- 💾 **Deine Dateien werden in diesem Browser gespeichert.** Kein Cloud-Konto, keine Anmeldung nötig.
- 🌍 **4 Sprachen:** Türkisch, Englisch, Deutsch, Französisch.
- 🪟 **Echtes Desktop-Gefühl:** Fenster, Taskleiste, Widgets, Rechtsklick-Menüs.

---

## 🧰 Was steckt drin?

### 📁 Dateien und System
- **Datei-Explorer** und **Terminal**: Ordner, Kopieren/Ausschneiden/Einfügen, Schnellvorschau
- **Task-Manager**, **Einstellungen**, **Wiederherstellungsmenü**

### ✍️ Office und Kreativität
- **Dokumenteditor**, **Tabelle**, **Präsentation**, **PDF-Reader**
- **Markdown-Editor** (hier liest du gerade!), **Editor**, **Fotoeditor**, **Whiteboard**
- 📌 **Haftnotizen** und 📅 **Kalender**

### 🧠 Künstliche Intelligenz
- **BerkeAI**: fragen, schreiben lassen, zusammenfassen
- Sprachassistent **Berke**: sag einfach *"Öffne den Editor"*, *"Wie ist das Wetter?"*, *"Stell einen 10-Minuten-Timer"*

### 💬 Sozial und Spaß
- **BerkeChat**: chatte direkt (P2P) mit Freunden in Räumen
- **BerkeOyun**: Uno, Schach, Backgammon, Dame, Mafia, Tombala, Wordle, Pinball, **NeonKapan** und mehr
- 🎵 **Musik**, 🎬 **Video**, 🌦️ **Wetter**

### 🎨 Mach es zu deinem
- Hintergründe (auch Wikipedia-Fotos), **Live-Hintergründe**
- Taskleisten-Stile, der **Liquid-Glass**-Look, Fensterknöpfe im macOS-Stil

---

## ⌨️ Magische Tastenkombinationen

| Kombination | Was sie tut |
|:--|:--|
| **Strg + Leertaste** | ⚡ Befehlspalette: alles suchen, öffnen, ausführen |
| **Alt + A** | 🎙️ Sprachassistent Berke |
| **Strg + Umschalt + Leertaste** | 🧠 BerkeAI-Chat |
| **Alt + X** | 🔀 Zwischen Fenstern wechseln |
| **F3** | 🪟 Mission Control (Überblick über alle Fenster) |
| **Alt + Enter** | 🖥️ Geöffnete App im Vollbild |
| **Alt + Q** | ⚙️ Schnellaktionen |
| **Alt + W** | 🧩 Widget-Board |
| **Alt + F2** | ▶️ Ausführen |
| **Alt + M** | 📊 Task-Manager |
| **Strg + Umschalt + K** | 🔧 Wiederherstellungsmenü (wenn etwas schiefgeht) |

**Beim Start:** **F2** Erweiterte Einrichtung · **F8** Wiederherstellung · **F12** Startoptionen

---

## ✅ Mini-Checkliste für deine ersten 5 Minuten

- [ ] Drück **Strg + Leertaste** und tippe "Einstellungen"
- [ ] Ändere den Hintergrund in einen, der dir gefällt
- [ ] Öffne im Datei-Explorer einen Ordner und drück **Leertaste** auf einer Datei für die Vorschau
- [ ] Frag Berke etwas mit **Alt + A**
- [ ] Spiel eine Runde Uno in BerkeOyun 🃏

> 💡 **Tipp:** Die Kästchen in dieser Liste kannst du in der Vorschau per Klick abhaken.

---

## 🛟 Wenn etwas schiefgeht?

**Keine Panik!** \`Alt + M\` öffnet den Task-Manager, \`Strg + Umschalt + K\` das Wiederherstellungsmenü. Wenn du nicht weiterweißt, tippe *"Tour"* in die Befehlspalette, um die Tour jederzeit neu zu starten.

---

## 🐞 Fehler gefunden?

Wenn etwas kaputt aussieht oder du eine Idee hast, schreib mir: [berkeoshtml@gmail.com](mailto:berkeoshtml@gmail.com)

> 💌 *Ich lese jede Nachricht, danke!*

---

🐾 **Schließ jetzt dieses Fenster.** Ich habe eine kleine Überraschung...

### Viel Spaß, {name}! 🚀`,
            ask: `Hey {name}! 👋 Ich bin BerkeOS Pet! Ich habe gesehen, dass du den Markdown-Editor geschlossen hast. Brauchst du Hilfe? Ich kann dir BerkeOS Schritt für Schritt zeigen!`,
            yes: `Ja, zeig's mir! ✨`, no: `Nein, danke`,
            bye: `Alles klar! 😊 Wenn du mich brauchst, drück Strg + Leertaste und tippe "Tour", dann bin ich da. Viel Spaß!`,
            next: `Weiter →`, back: `← Zurück`, skip: `Tour beenden`, finish: `Fertig 🎉`, tryit: `Jetzt ausprobieren`,
            step: `{n} / {m}`,
            skipMsg: `Okay, wir hören hier auf! 👋 Du kannst mich jederzeit mit Strg + Leertaste → "Tour" zurückrufen.`,
            keep: `Tour geschafft, du warst super! 🎉 Eine letzte Frage: Soll ich auf deinem Desktop bleiben? Ich bin dann unten rechts und plaudere ab und zu. (Meine Einstellungen findest du in der App BerkeOS Pet.)`,
            keepYes: `Ja, bleib! 🐾`, keepNo: `Nein, danke`,
            keepYesMsg: `Juhu! 🥳 Ich bin unten rechts. Klick mich an, wenn du etwas brauchst!`,
            keepNoMsg: `Kein Problem! 👋 Wenn du mich brauchst: Strg + Leertaste → "Tour" oder BerkeOS Pet im Startmenü suchen. Bis bald!`,
            cmd: `Willkommens-Tour (mit BerkeOS Pet)`, cmdKeys: `tour willkommen hilfe einführung pet tur tanıtım welcome guide`,
            s: {
                hi: [`Hallo, ich bin BerkeOS Pet! 🐾`, `Ich zeige dir die schönsten Ecken von BerkeOS. Es sind nur 11 kurze Stationen, und ich gebe mir Mühe, es lebendig zu halten! Du kannst jederzeit "Tour beenden" wählen. Bereit? Los geht's!`],
                desk: [`Dein Desktop 🖥️`, `Unten ist die Taskleiste mit Apps, Suche und Uhr. Öffne Apps über die Desktop-Symbole oder zieh sie, wohin du willst. Ein Rechtsklick öffnet jede Menge Menüs!\nÖffne das Widget-Board mit [[Alt + W]], wenn du magst.`],
                pal: [`Befehlspalette: alles mit einer Taste ⚡`, `Apps öffnen, Einstellungen finden, Design wechseln... eine Tür für alles: [[Strg + Leertaste]]. Einfach tippen, Enter drücken, fertig! Mit Esc schließt du sie.`],
                files: [`Datei-Explorer 📁`, `Ordner, Kopieren/Ausschneiden/Einfügen ([[Strg + C]] [[Strg + X]] [[Strg + V]]), Umbenennen mit [[F2]]. Datei auswählen und [[Leertaste]] drücken zeigt eine Vorschau ohne Öffnen. Mit einem Rechteck per Maus wählst du mehrere Dateien aus. Das Terminal ist gleich nebenan!`],
                office: [`Office und Kreativität ✍️`, `Dokumenteditor, Tabelle, Präsentation, PDF-Reader, Fotoeditor & Whiteboard, Editor... Hausaufgaben oder Arbeit, alles ist hier, in Fenstern nebeneinander.`],
                ai: [`BerkeAI und Berke-Assistent 🧠`, `[[Strg + Umschalt + Leertaste]] öffnet den BerkeAI-Chat, [[Alt + A]] den Sprachassistenten Berke. Fragen, schreiben lassen, zusammenfassen; Apps öffnen, nach Wetter oder Timer fragen.\nZum Start trägst du nur deinen Groq-API-Schlüssel unter Einstellungen → KI ein.`],
                chat: [`BerkeChat 💬`, `Erstelle einen Raum, lade Freunde ein und chatte direkt (P2P). Keine zusätzliche Messenger-App und kein Konto nötig, alles steckt in BerkeOS!`],
                games: [`BerkeOyun 🎮`, `Uno, Schach, Backgammon, Dame, Mafia, Tombala, Wordle, Pinball, das Neon-Brettspiel NeonKapan und mehr. Spiele gegen Bots oder gegen Freunde. Langeweile ausgeschlossen!`],
                win: [`Fenster-Zauberei 🪄`, `[[Alt + X]] wechselt zwischen Fenstern, [[F3]] gibt den Überblick (Mission Control), [[Alt + Enter]] schaltet die geöffnete App auf Vollbild, [[Alt + Q]] öffnet Schnellaktionen. Du kannst Fenster auch an die Bildschirmränder ziehen und nebeneinander anordnen.`],
                look: [`Dein eigener Stil 🎨`, `Unter Einstellungen → Personalisierung wählst du Hintergrund (auch Wikipedia-Fotos und Live-Hintergründe), Taskleisten-Stil, den Liquid-Glass-Look und Fensterknöpfe im macOS-Stil. Es ist dein Zuhause, richte es ein!`],
                safe: [`Dein Sicherheitsnetz 🛟`, `Wenn etwas schiefgeht, keine Panik! [[Alt + M]] öffnet den Task-Manager, [[Strg + Umschalt + K]] das Wiederherstellungsmenü. Beim Start führt [[F2]] zur Erweiterten Einrichtung, [[F8]] zur Wiederherstellung und [[F12]] zu den Startoptionen.`]
            }
        },
        fr: {
            note: `# 🎉 Bienvenue sur BerkeOS, {name} ! 🎉

> 👋 **L'installation est terminée et cet appareil est officiellement à toi.** Avant de fermer cette fenêtre, prends une minute, je te fais faire un petit tour. *Promis, ce ne sera pas ennuyeux !* 😄

---

## 🌟 Qu'est-ce que BerkeOS ?

Un **système d'exploitation** qui tourne **dans** ton navigateur, avec son propre bureau, ses fenêtres, son système de fichiers et ses applications.

- 📦 **Rien à installer.** Ouvre l'onglet et c'est parti.
- 💾 **Tes fichiers sont enregistrés dans ce navigateur.** Pas de compte cloud ni d'inscription.
- 🌍 **4 langues :** turc, anglais, allemand, français.
- 🪟 **Une vraie sensation de bureau :** fenêtres, barre des tâches, widgets, menus du clic droit.

---

## 🧰 Qu'y a-t-il dedans ?

### 📁 Fichiers et système
- **Explorateur de fichiers** et **Terminal** : dossiers, copier/couper/coller, aperçu rapide
- **Gestionnaire des tâches**, **Paramètres**, **Menu de récupération**

### ✍️ Bureautique et créativité
- **Éditeur de documents**, **Tableur**, **Présentation**, **Lecteur PDF**
- **Éditeur Markdown** (là où tu lis ceci !), **Bloc-notes**, **Éditeur photo**, **Tableau blanc**
- 📌 **Notes autocollantes** et 📅 **Calendrier**

### 🧠 Intelligence artificielle
- **BerkeAI** : pose des questions, fais rédiger, résumer
- Assistant vocal **Berke** : dis simplement *« ouvre le Bloc-notes »*, *« quel temps fait-il ? »*, *« lance un minuteur de 10 minutes »*

### 💬 Social et fun
- **BerkeChat** : discute directement (P2P) avec tes amis dans des salons
- **BerkeOyun** : Uno, Échecs, Backgammon, Dames, Mafia, Tombala, Wordle, Pinball, **NeonKapan** et plus encore
- 🎵 **Musique**, 🎬 **Vidéo**, 🌦️ **Météo**

### 🎨 Personnalise tout
- Fonds d'écran (photos Wikipédia comprises), **fonds animés**
- Styles de barre des tâches, aspect **Liquid Glass**, boutons de fenêtre façon macOS

---

## ⌨️ Raccourcis magiques

| Raccourci | Ce qu'il fait |
|:--|:--|
| **Ctrl + Espace** | ⚡ Palette de commandes : tout chercher, ouvrir, lancer |
| **Alt + A** | 🎙️ Assistant vocal Berke |
| **Ctrl + Maj + Espace** | 🧠 Chat BerkeAI |
| **Alt + X** | 🔀 Passer d'une fenêtre à l'autre |
| **F3** | 🪟 Mission Control (vue d'ensemble des fenêtres) |
| **Alt + Entrée** | 🖥️ Application ouverte en plein écran |
| **Alt + Q** | ⚙️ Actions rapides |
| **Alt + W** | 🧩 Tableau de widgets |
| **Alt + F2** | ▶️ Exécuter |
| **Alt + M** | 📊 Gestionnaire des tâches |
| **Ctrl + Maj + K** | 🔧 Menu de récupération (si quelque chose cloche) |

**Au démarrage :** **F2** Configuration avancée · **F8** Récupération · **F12** Options de démarrage

---

## ✅ Mini-liste pour tes 5 premières minutes

- [ ] Appuie sur **Ctrl + Espace** et tape « paramètres »
- [ ] Change le fond d'écran pour un qui te plaît
- [ ] Ouvre un dossier dans l'Explorateur et appuie sur **Espace** sur un fichier pour l'aperçu
- [ ] Pose une question à Berke avec **Alt + A**
- [ ] Joue une partie de Uno dans BerkeOyun 🃏

> 💡 **Astuce :** tu peux cocher les cases de cette liste en cliquant dessus dans l'aperçu.

---

## 🛟 Si quelque chose cloche ?

**Pas de panique !** \`Alt + M\` ouvre le Gestionnaire des tâches, \`Ctrl + Maj + K\` le menu de récupération. Si tu es perdu, tape *« visite »* dans la palette de commandes pour relancer la visite à tout moment.

---

## 🐞 Un bug ?

Si quelque chose semble cassé ou si tu as une idée, écris-moi : [berkeoshtml@gmail.com](mailto:berkeoshtml@gmail.com)

> 💌 *Je lis chaque message, merci !*

---

🐾 **Ferme maintenant cette fenêtre.** J'ai une petite surprise pour toi...

### Amuse-toi bien, {name} ! 🚀`,
            ask: `Salut {name} ! 👋 Je suis BerkeOS Pet ! J'ai vu que tu as fermé l'éditeur Markdown. As-tu besoin d'aide ? Je peux te faire découvrir BerkeOS pas à pas !`,
            yes: `Oui, montre-moi ! ✨`, no: `Non, merci`,
            bye: `D'accord ! 😊 Si tu as besoin de moi, appuie sur Ctrl + Espace et tape « visite », j'arrive tout de suite. Profite bien !`,
            next: `Suivant →`, back: `← Retour`, skip: `Terminer la visite`, finish: `Terminer 🎉`, tryit: `Essayer maintenant`,
            step: `{n} / {m}`,
            skipMsg: `D'accord, on s'arrête ici ! 👋 Tu peux me rappeler quand tu veux avec Ctrl + Espace → « visite ».`,
            keep: `Visite terminée, tu as été super ! 🎉 Une dernière question : je reste sur ton bureau ? Je serai en bas à droite et je discuterai de temps en temps. (Mes réglages sont dans l'application BerkeOS Pet.)`,
            keepYes: `Oui, reste ! 🐾`, keepNo: `Non, merci`,
            keepYesMsg: `Youpi ! 🥳 Je serai en bas à droite. Clique sur moi si tu as besoin de quelque chose !`,
            keepNoMsg: `Pas de souci ! 👋 Si tu as besoin de moi : Ctrl + Espace → « visite », ou cherche BerkeOS Pet dans le menu Démarrer. À bientôt !`,
            cmd: `Visite guidée (avec BerkeOS Pet)`, cmdKeys: `visite bienvenue guide aide pet tour welcome tur tanıtım`,
            s: {
                hi: [`Salut, je suis BerkeOS Pet ! 🐾`, `Je vais te montrer les plus beaux coins de BerkeOS. Il n'y a que 11 petites étapes, et je ferai de mon mieux pour que ce soit vivant ! Tu peux choisir « Terminer la visite » à tout moment. Prêt ? C'est parti !`],
                desk: [`Ton bureau 🖥️`, `En bas, la barre des tâches regroupe tes applications, la recherche et l'horloge. Ouvre des applications avec les icônes du bureau ou déplace-les où tu veux. Un clic droit ouvre plein de menus !\nOuvre le tableau de widgets avec [[Alt + W]] si tu veux.`],
                pal: [`Palette de commandes : tout en une touche ⚡`, `Ouvrir des applications, trouver un réglage, changer de thème... une seule porte : [[Ctrl + Espace]]. Commence à taper, appuie sur Entrée, c'est fait ! Échap pour fermer.`],
                files: [`Explorateur de fichiers 📁`, `Dossiers, copier/couper/coller ([[Ctrl + C]] [[Ctrl + X]] [[Ctrl + V]]), renommer avec [[F2]]. Sélectionne un fichier et appuie sur [[Espace]] pour un aperçu sans l'ouvrir. Trace un rectangle à la souris pour sélectionner plusieurs fichiers. Le Terminal est juste à côté !`],
                office: [`Bureautique et créativité ✍️`, `Éditeur de documents, Tableur, Présentation, Lecteur PDF, Éditeur photo et Tableau blanc, Bloc-notes... devoirs ou travail, tout est ici, en fenêtres côte à côte.`],
                ai: [`BerkeAI et l'assistant Berke 🧠`, `[[Ctrl + Maj + Espace]] ouvre le chat BerkeAI, [[Alt + A]] l'assistant vocal Berke. Pose des questions, fais rédiger, résumer ; ouvre des applications, demande la météo ou un minuteur.\nPour commencer, ajoute simplement ta clé API Groq dans Paramètres → IA.`],
                chat: [`BerkeChat 💬`, `Crée un salon, invite tes amis et discute directement (P2P). Pas besoin d'une autre messagerie ni d'un compte, tout est dans BerkeOS !`],
                games: [`BerkeOyun 🎮`, `Uno, Échecs, Backgammon, Dames, Mafia, Tombala, Wordle, Pinball, le jeu de plateau néon NeonKapan et plus encore. Joue contre des bots ou défie tes amis. L'ennui n'a pas sa place !`],
                win: [`Magie des fenêtres 🪄`, `[[Alt + X]] change de fenêtre, [[F3]] donne une vue d'ensemble (Mission Control), [[Alt + Entrée]] met l'application ouverte en plein écran, [[Alt + Q]] ouvre les actions rapides. Tu peux aussi glisser les fenêtres vers les bords de l'écran pour les ranger côte à côte.`],
                look: [`Ton propre style 🎨`, `Dans Paramètres → Personnalisation, choisis ton fond d'écran (photos Wikipédia et fonds animés compris), le style de la barre des tâches, l'aspect Liquid Glass et les boutons de fenêtre façon macOS. C'est chez toi, installe-toi comme tu veux !`],
                safe: [`Ton filet de sécurité 🛟`, `Si quelque chose cloche, pas de panique ! [[Alt + M]] ouvre le Gestionnaire des tâches, [[Ctrl + Maj + K]] le menu de récupération. Au démarrage, [[F2]] mène à la Configuration avancée, [[F8]] à la Récupération et [[F12]] aux Options de démarrage.`]
            }
        }
    };

    const STEPS = [
        { id: 'hi', icon: '🐾' },
        { id: 'desk', icon: '🖥️' },
        { id: 'pal', icon: '⚡', act: 'palette' },
        { id: 'files', icon: '📁', act: 'explorer' },
        { id: 'office', icon: '✍️', act: 'documenteditor' },
        { id: 'ai', icon: '🧠', act: 'ai' },
        { id: 'chat', icon: '💬', act: 'berkechat' },
        { id: 'games', icon: '🎮', act: 'berkeoyun' },
        { id: 'win', icon: '🪄' },
        { id: 'look', icon: '🎨', act: 'settings' },
        { id: 'safe', icon: '🛟' }
    ];

    const lang = () => {
        let l = 'en';
        try { l = (typeof getCurrentLang === 'function' && getCurrentLang()) || localStorage.getItem('berkeos_lang') || 'en'; } catch (e) { }
        return LANGS.includes(l) ? l : 'en';
    };
    const T = () => TXT[lang()];
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const rich = (s) => esc(s).replace(/\[\[(.+?)\]\]/g, '<kbd>$1</kbd>').replace(/\n/g, '<br>');
    const userName = () => {
        try {
            const a = (typeof SystemUsers !== 'undefined' && SystemUsers.activeUser) ? SystemUsers.activeUser() : null;
            const n = (a && (a.displayName || a.name)) || (typeof BerkeOS !== 'undefined' && BerkeOS.store && BerkeOS.store.user) || 'Berke';
            return String(n).replace(/[<>]/g, '');
        } catch (e) { return 'Berke'; }
    };
    const fill = (s, name) => String(s).replace(/\{name\}/g, name);
    const safe = (fn) => { try { fn(); } catch (e) { console.warn('[BerkeWelcome]', e); } };

    let root = null, card = null, petImg = null, running = false, stepIdx = 0, hiddenPet = false, hideT = null;

    function css() {
        if (document.getElementById('bw-css')) return;
        const st = document.createElement('style'); st.id = 'bw-css';
        st.textContent = `
#bw-root{position:fixed;right:14px;bottom:70px;z-index:99990;display:flex;flex-direction:column;align-items:flex-end;gap:8px;pointer-events:none;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
#bw-card{pointer-events:auto;width:min(340px,calc(100vw - 28px));box-sizing:border-box;padding:14px 15px 13px;border-radius:18px 18px 6px 18px;background:rgba(14,22,40,.94);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(90,150,255,.55);box-shadow:0 10px 36px rgba(0,0,0,.5),0 0 0 1px rgba(255,255,255,.04) inset;color:#eaf2ff;font-size:13.5px;line-height:1.5;animation:bw-in .28s cubic-bezier(.2,.9,.3,1.2)}
#bw-card.out{animation:bw-out .25s ease forwards}
#bw-card h3{margin:0 0 6px;font-size:15.5px;font-weight:700;display:flex;gap:8px;align-items:center;color:#fff}
#bw-card p{margin:0}
#bw-card kbd{display:inline-block;padding:1px 6px;margin:0 1px;border-radius:6px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.22);border-bottom-width:2px;font:600 11.5px/1.5 ui-monospace,Consolas,monospace;color:#cfe4ff;white-space:nowrap}
#bw-card .bw-row{display:flex;gap:7px;margin-top:12px;flex-wrap:wrap;align-items:center}
#bw-card .bw-sp{flex:1}
#bw-card button{font:inherit;font-size:12.5px;font-weight:600;border:none;border-radius:10px;padding:7px 13px;cursor:pointer;transition:transform .12s,filter .12s,background .12s;color:#eaf2ff}
#bw-card button:hover{transform:translateY(-1px);filter:brightness(1.12)}
#bw-card button:active{transform:none}
#bw-card .bw-p{background:linear-gradient(135deg,#2e7bff,#35b6ff);color:#fff;box-shadow:0 3px 10px rgba(40,130,255,.4)}
#bw-card .bw-g{background:rgba(255,255,255,.1)}
#bw-card .bw-t{background:rgba(120,255,200,.16);color:#bff5de}
#bw-card .bw-l{background:none;padding:7px 4px;color:#9fb6d8;font-weight:500;text-decoration:underline;text-underline-offset:2px}
#bw-card .bw-dots{display:flex;gap:4px;margin-top:11px;align-items:center}
#bw-card .bw-dots i{display:block;height:5px;flex:1;max-width:22px;border-radius:3px;background:rgba(255,255,255,.16)}
#bw-card .bw-dots i.on{background:#35b6ff}
#bw-card .bw-dots i.done{background:rgba(53,182,255,.45)}
#bw-card .bw-cnt{font-size:11px;color:#9fb6d8;margin-left:auto;padding-left:6px}
#bw-pet{pointer-events:auto;width:120px;height:120px;object-fit:contain;cursor:pointer;user-select:none;-webkit-user-drag:none;filter:drop-shadow(0 0 14px rgba(30,110,255,.6));animation:bw-pet-in .6s cubic-bezier(.2,1.3,.4,1),bw-bob 3.2s ease-in-out .6s infinite}
#bw-pet.hop{animation:bw-hop .45s ease,bw-bob 3.2s ease-in-out .45s infinite}
#bw-root.bye #bw-pet{animation:bw-pet-out .5s ease forwards}
@keyframes bw-in{from{opacity:0;transform:translateY(10px) scale(.94)}to{opacity:1;transform:none}}
@keyframes bw-out{to{opacity:0;transform:translateY(6px) scale(.96)}}
@keyframes bw-pet-in{from{opacity:0;transform:translateX(90px) rotate(12deg)}to{opacity:1;transform:none}}
@keyframes bw-pet-out{to{opacity:0;transform:translateX(90px) rotate(10deg)}}
@keyframes bw-bob{0%,100%{transform:scale(1)}50%{transform:scale(1.04)}}
@keyframes bw-hop{0%{transform:translateY(0)}35%{transform:translateY(-14px) rotate(-4deg)}70%{transform:translateY(0) rotate(3deg)}100%{transform:none}}
@media (prefers-reduced-motion:reduce){#bw-card,#bw-pet,#bw-card.out{animation:none!important}}
@media (max-width:520px){#bw-root{right:8px}#bw-pet{width:62px;height:62px}}`;
        document.head.appendChild(st);
    }

    function place() {
        if (!root) return;
        let bottom = 14;
        ['#taskbar', '#apple-dock', '.apple-dock', '.win11-taskbar'].forEach(sel => {
            const el = document.querySelector(sel); if (!el) return;
            const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return;
            const b = el.getBoundingClientRect();
            if (b.height > 0 && b.top > window.innerHeight / 2) bottom = Math.max(bottom, window.innerHeight - b.top + 8);
        });
        root.style.bottom = bottom + 'px';
    }

    function ensureRoot() {
        css();
        if (root && document.body.contains(root)) return;
        root = document.createElement('div'); root.id = 'bw-root';
        root.setAttribute('role', 'dialog'); root.setAttribute('aria-live', 'polite');
        card = document.createElement('div'); card.id = 'bw-card';
        petImg = document.createElement('img'); petImg.id = 'bw-pet'; petImg.src = LOGO; petImg.alt = 'BerkeOS Pet'; petImg.draggable = false;
        petImg.addEventListener('click', () => { petImg.classList.remove('hop'); void petImg.offsetWidth; petImg.classList.add('hop'); });
        root.appendChild(card); root.appendChild(petImg);
        document.body.appendChild(root);
        window.addEventListener('resize', place);
        safe(() => { const p = window.BerkePet; if (p && p.root && p.root.style.visibility !== 'hidden') { p.root.style.visibility = 'hidden'; hiddenPet = true; } });
        place();
    }

    function setCard(html, hop) {
        ensureRoot();
        clearTimeout(hideT);
        card.classList.remove('out');
        card.style.animation = 'none'; void card.offsetWidth; card.style.animation = '';
        card.innerHTML = html;
        if (hop && petImg) { petImg.classList.remove('hop'); void petImg.offsetWidth; petImg.classList.add('hop'); }
        place();
    }

    function closeAll(delay) {
        clearTimeout(hideT);
        hideT = setTimeout(() => {
            if (card) card.classList.add('out');
            if (root) root.classList.add('bye');
            setTimeout(() => {
                if (root && root.parentNode) root.parentNode.removeChild(root);
                root = card = petImg = null; running = false;
                window.removeEventListener('resize', place);
                safe(() => { const p = window.BerkePet; if (hiddenPet && p && p.root) p.root.style.visibility = ''; hiddenPet = false; });
            }, 520);
        }, delay || 0);
    }

    function say(msg, after) {
        setCard('<p>' + rich(msg) + '</p>', true);
        closeAll(after || 6500);
    }

    function ask() {
        const t = T();
        setCard(
            '<p>' + rich(fill(t.ask, userName())) + '</p>' +
            '<div class="bw-row"><button class="bw-p" data-a="yes">' + esc(t.yes) + '</button><button class="bw-g" data-a="no">' + esc(t.no) + '</button></div>', true);
        card.querySelector('[data-a="yes"]').onclick = () => tour();
        card.querySelector('[data-a="no"]').onclick = () => say(t.bye, 5500);
    }

    function runAct(act) {
        safe(() => {
            if (act === 'palette') { if (window.CommandPalette) CommandPalette.toggle(); }
            else if (act === 'ai') { if (typeof toggleAI === 'function') toggleAI(); else openApp('berkeai'); }
            else if (typeof openApp === 'function') openApp(act);
        });
    }

    function renderStep() {
        const t = T(), st = STEPS[stepIdx], txt = t.s[st.id], last = stepIdx === STEPS.length - 1;
        let dots = '';
        for (let i = 0; i < STEPS.length; i++) dots += '<i class="' + (i < stepIdx ? 'done' : (i === stepIdx ? 'on' : '')) + '"></i>';
        const html =
            '<h3><span>' + st.icon + '</span><span>' + esc(txt[0]) + '</span></h3>' +
            '<p>' + rich(txt[1]) + '</p>' +
            '<div class="bw-dots">' + dots + '<span class="bw-cnt">' + esc(t.step.replace('{n}', stepIdx + 1).replace('{m}', STEPS.length)) + '</span></div>' +
            '<div class="bw-row">' +
            (stepIdx > 0 ? '<button class="bw-g" data-a="back">' + esc(t.back) + '</button>' : '') +
            (st.act ? '<button class="bw-t" data-a="try">' + esc(t.tryit) + '</button>' : '') +
            '<span class="bw-sp"></span>' +
            '<button class="bw-p" data-a="next">' + esc(last ? t.finish : t.next) + '</button>' +
            '</div>' +
            (last ? '' : '<div class="bw-row" style="margin-top:4px"><button class="bw-l" data-a="skip">' + esc(t.skip) + '</button></div>');
        setCard(html, true);
        const q = (a) => card.querySelector('[data-a="' + a + '"]');
        if (q('back')) q('back').onclick = () => { stepIdx--; renderStep(); };
        if (q('try')) q('try').onclick = () => runAct(st.act);
        q('next').onclick = () => { if (last) keepAsk(); else { stepIdx++; renderStep(); } };
        if (q('skip')) q('skip').onclick = () => say(t.skipMsg, 6500);
    }

    function tour() {
        running = true; stepIdx = 0;
        renderStep();
    }

    function enablePet() {
        safe(() => {
            if (window.BerkePet && BerkePet.cfg) { BerkePet.cfg.on = true; BerkePet.save(); BerkePet.apply(); return; }
            const k = (typeof SystemUsers !== 'undefined' && SystemUsers.key) ? SystemUsers.key('berkepet_cfg') : 'berkepet_cfg';
            let c = {}; try { c = JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { }
            c.on = true; localStorage.setItem(k, JSON.stringify(c));
            if (typeof BERKEPET_DEF !== 'undefined' && window.LazyLoader) LazyLoader.load(BERKEPET_DEF);
        });
    }

    function keepAsk() {
        const t = T();
        setCard(
            '<p>' + rich(t.keep) + '</p>' +
            '<div class="bw-row"><button class="bw-p" data-a="yes">' + esc(t.keepYes) + '</button><button class="bw-g" data-a="no">' + esc(t.keepNo) + '</button></div>', true);
        card.querySelector('[data-a="yes"]').onclick = () => { say(t.keepYesMsg, 4200); setTimeout(enablePet, 5200); };
        card.querySelector('[data-a="no"]').onclick = () => say(t.keepNoMsg, 6500);
    }

    const NOTE_APP = 'markdown';
    const noteName = () => tl('l.welcome_tour.note_file_name');

    function openNote(cb) {
        const text = fill(T().note, userName());
        try { openApp(NOTE_APP); } catch (e) { cb(false); return; }
        let tries = 0;
        const iv = setInterval(() => {
            tries++;
            const win = document.querySelector('.window[data-app="' + NOTE_APP + '"]');
            const MA = window.MarkdownApp;
            if (win && MA && MA.ed) {
                clearInterval(iv);
                safe(() => {
                    MA.load(noteName(), null, text);
                    MA.setMode('view');
                });
                cb(true);
            } else if (tries > 60) { clearInterval(iv); cb(false); }
        }, 150);
    }

    function watchNoteClose(cb) {
        let seen = false, n = 0;
        const iv = setInterval(() => {
            const open = !!document.querySelector('.window[data-app="' + NOTE_APP + '"]');
            if (open) seen = true;
            else if (seen || ++n > 20) { clearInterval(iv); setTimeout(cb, 700); }
        }, 500);
    }

    function start() {
        if (running) return;
        running = true;
        try { localStorage.removeItem(K_PENDING); localStorage.setItem(K_DONE, '1'); } catch (e) { }
        openNote((ok) => {
            if (!ok) { setTimeout(ask, 800); return; }
            watchNoteClose(() => ask());
        });
    }

    window.BerkeWelcome = {
        start, tour: () => { if (!running) tour(); }, ask,
        command: () => ({ title: T().cmd, keys: T().cmdKeys }),
        _TXT: TXT
    };
})();
