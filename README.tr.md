<div align="center">

<img src="assets/icons/logo.webp" alt="BerkeOS logosu" width="140">

# BerkeOS

### 🇹🇷 Türk WebOS · Tarayıcında yaşayan, Türkiye'de yapılmış bir masaüstü işletim sistemi

*BIOS'u başlat, 84 uygulamayı keşfet, 28 oyun oyna ve kendi yapay zekanı kullan — hepsi tarayıcıda. Geleneksel bir kurulum gerektirmez; 7 adımlı sihirbaz ilk açılışta sana rehberlik eder.*

<br>

[![Lisans: MIT](https://img.shields.io/badge/Lisans-MIT-blue.svg?style=for-the-badge)](LICENSE)
![Vanilla JS](https://img.shields.io/badge/Vanilla-JavaScript-f7df1e?style=for-the-badge&logo=javascript&logoColor=black)
![PWA](https://img.shields.io/badge/PWA-Y%C3%BCklenebilir-5a0fc8?style=for-the-badge&logo=pwa&logoColor=white)
![Made in Türkiye](https://img.shields.io/badge/Made%20in-T%C3%BCrkiye-e30a17?style=for-the-badge)

![Uygulama](https://img.shields.io/badge/uygulama-84-8a2be2)
![Oyun](https://img.shields.io/badge/oyun-28-ff5470)
![Diller](https://img.shields.io/badge/diller-TR%20%C2%B7%20EN%20%C2%B7%20DE%20%C2%B7%20FR-2ea44f)
![Bağımlılık](https://img.shields.io/badge/sunucu%20ba%C4%9F%C4%B1ml%C4%B1l%C4%B1%C4%9F%C4%B1-0-brightgreen)

<br>

**[🌐 Canlı demo](https://berkeos.github.io/BerkeOS-WebOS/)** · [🚀 Hızlı başlangıç](#-hızlı-başlangıç) · [🪄 Kurulum sihirbazı](#-kurulum-sihirbazı) · [⚡ Kısayollar](#-klavye-kısayolları) · [✨ Öne çıkanlar](#-öne-çıkanlar) · [🧩 Uygulamalar](#-uygulamalar) · [🎮 Oyunlar](#-oyunlar) · [🇬🇧 English](README.md)

<br>

![BerkeAI açıkken BerkeOS masaüstü](docs/img/hero-berkeai.webp)

[**BerkeOS'u canlı dene →**](https://berkeos.github.io/BerkeOS-WebOS/)

</div>

---

## 👋 BerkeOS nedir?

BerkeOS, sade HTML, CSS ve JavaScript ile yazılmış eksiksiz bir masaüstü ortamıdır. Pencere yöneticisi, sanal dosya sistemi, görev çubuğu/dock, widget'lar, UEFI BIOS, kurtarma ortamı ve kendi açılış zinciri vardır. Her şey istemci tarafında çalışır; dosyaların ve ayarların tarayıcında kalır.

İki fikir üzerine kurulu:

| 🤖 **Önce yapay zeka** | 🎨 **Senin olsun** |
|---|---|
| BerkeAI kabuğun parçasıdır: sohbet, ses, dosya eylemleri, komut paleti ajanı, fotoğraf arama ve **kendi yerel modellerin**. | Temalar, Liquid Glass, canlı duvar kâğıtları, birçok görev çubuğu stili, widget'lar, simge ve imleç paketleri, sıcak köşeler ve yüzlerce ayar. |

```mermaid
flowchart LR
    A[🔌 UEFI BIOS] --> B[⚙️ Gelişmiş Kurulum]
    B --> C[✨ Açılış animasyonu]
    C --> D[🖥️ Masaüstü]
    D --> E[🤖 BerkeAI]
    D --> F[🧩 84 uygulama]
    D --> G[🎮 28 oyun]
    D -.hata.-> H[🛟 BerkeRE kurtarma]
```

## 🖼️ Ekran görüntüleri

BerkeOS'tan birkaç görüntü. Görseller `docs/img/` klasöründe bulunur.

| BerkeAI | Temalı masaüstü |
|---|---|
| ![BerkeAI asistanı](docs/img/hero-berkeai.webp) | ![Dosya Gezgini ve Terminal açık Halloween masaüstü](docs/img/desktop-halloween.webp) |

| Sakura sürümü ve uygulamalar | BIOS |
|---|---|
| ![Uygulama menüsü ve hesap makinesi açık Sakura masaüstü](docs/img/sakura-apps.webp) | ![BerkeOS BIOS kontrol paneli](docs/img/bios.webp) |

| Sürüm seçimi | Oyun |
|---|---|
| ![BerkeOS sürüm seçimi](docs/img/edition-picker.webp) | ![BerkeOS oyun içi görüntüsü](docs/img/gameplay.webp) |

| Komut paleti | Kilit ekranı |
|---|---|
| ![BerkeOS komut paleti](docs/img/command-palette.webp) | ![BerkeOS kilit ekranı](docs/img/lock-screen-mountain.webp) |

## ✨ Öne çıkanlar

### 🤖 Yapay zeka
- **BerkeAI** penceresi: akış (streaming), akıl yürütme seviyeleri, ek dosyalar, token/bağlam bütçe yöneticisi ve birden çok sağlayıcı (Groq, Gemini, OpenRouter, BerkeAI ve yerel modeller)
- **Kendi modelini getir (BYOM):** Ollama / LM Studio / llama.cpp / vLLM uç noktaları, tarayıcıda **WebLLM** (WebGPU) ve **wllama** (WASM ile GGUF). Pakete model dahil değildir. BYOM **yerel görsel üretimini** de kapsar
- **Berke Asistan:** Siri tarzı sesli panel (`Alt+A`), sesli komut ve metin okuma
- **Berke Operator:** hedefi yaz ("hesap makinesini aç, 25*4 yaz"), masaüstünü görünür bir imleçle senin yerine kullanır; yalnızca beyaz listedeki eylemleri yapar Kısayol: `Ctrl+Alt+O`. Cam arayüz, adım adım ✓/✕ günlük, Esc ile iptal; silme/format gibi riskli eylemler engellenir.
- **Berke Recall:** dosyalarında ve panonda doğal cümleyle arama ("geçen hafta yazdığım bütçe notu"). Tamamen cihazda hesaplanır, ağ kullanmaz Kısayol: `Ctrl+Alt+M`. Cam arayüz, örnek aramalar, ↑↓/Enter ile gezinme.
- **Komut paleti ajanı:** "dünkü PDF'i aç", "indirilenleri düzenle". Yıkıcı eylemler önizleme ve onay ister, geri alınabilir
- Fotoğraf arama (Gemini), web arama, OCR, yapay zeka dosya eylemleri (ad önerisi, akıllı etiket, sekme gruplama), **Berke Agent / Berke CLI**
- Token tasarrufu seçenekleri (sade istem, geçmiş kırpma)

### 🎨 Kişileştirme
- Tema Oluşturucu, duvar kâğıdından vurgu rengi, pencere başına renk/bulanıklık/saydamlık, **Liquid Glass** arayüz
- **Temalı sürümler** (Christmas, Forest, Sakura, Halloween, Ember): uyumlu vurgu rengi, imleç paketi ve hareketli duvar kâğıdı (kar, ateş böcekleri, sakura yaprakları, yarasalar, kor)
- **Emojisiz arayüz:** renkli emojiler arayüz genelinde sade çizgi ikonlarla değiştirilir (kapatılabilir)
- **Duvar kâğıtları:** fotoğraf, video, **24 canlı mod** (aurora, synthwave, lav, okyanus, warp, ...), 3D galaksi, Hexells, **Shader Stüdyosu** (GLSL) ve çevrimiçi kaynaklar: NASA APOD, The Met / Art Institute of Chicago, Unsplash, Vikipedi, yapay zeka ile üretilen ya da kendi görselin
- Windows 11, Apple dock, Aurora çubuğu ve klasik görev çubukları, görev çubuğu konumu, tepsi simge setleri, simge paketleri, imleç paketleri, başlat menüsü klasörleri, özel kilit ekranı
- Sürükle-bırak ve editörlü widget panosu (saat, hava durumu, müzik, fotoğraf, haber, eklenti widget'ları)
- Ekran koruyucu, spotlight imleç efekti, parallax, açma/kapama efektleri
- 4 dil: Türkçe, İngilizce, Almanca, Fransızca

### 🖥️ Masaüstü deneyimi
- **Komut paleti** (`Ctrl+Space`): uygulama, dosya, ayar, komut ve yapay zeka tek kutuda. `>` ile yalnızca komutlar, `?` ile BerkeAI'ya sor, `Shift+Enter` ile Hızlı Önizleme
- **Mission Control** (`F3`), sanal masaüstleri, çalışma alanları ve pencere grupları, yerleşim yakalama, pencere sekmeleri, "yeni pencerede aç"
- **Canlı Etkinlikler** (Dynamic Island tarzı), Rahatsız Etmeyin'li bildirim merkezi ve süreli **Odak Modu**
- **Screenshot Studio** (ekran/pencere/sekme yakalama, gecikme, kırpma, kalem, ok, metin, bulanıklaştırma) ve **Oyun Çubuğu** (FPS, ekran görüntüsü, kayıt)
- Pano geçmişi, sistem geneli geri al/yinele, sıcak köşeler, hızlı işlemler, genel arama
- Erişilebilirlik: büyüteç, ekran klavyesi (TR/EN/DE/FR), dikte, gece ışığı, yapışkan tuşlar, ekran okuyucu, renk filtreleri
- **Müzik Çalar:** kenar çubuklu modern arayüz, arama, canlı parlayan dalga formu, favoriler, kitaplık görünümü, "Şimdi Çalınanlar" paneli ve alt çubuk

### 🔐 Güvenlik ve gizlilik
- Gerçek **AES-256-GCM** dosya/klasör şifreleme
- **Passkey ile giriş** (WebAuthn, yerel), çoklu kullanıcı hesabı, kilit ekranı, boşta otomatik kilit
- Uygulama başına izinli **Gizlilik Merkezi**, güvenlik duvarı arayüzü, API anahtarları için güvenli depolama, XSS temizleme
- Kritik dosya koruması (silinirse kernel panic / BSOD simülasyonu) ve Sistem Onarım asistanı

### 📁 Dosyalar ve veri
- IndexedDB üzerinde sanal dosya sistemi ve **gerçek yerel klasör bağlama** seçeneği
- Diff görüntüleyicili **Git benzeri dosya sürümleme**, yedekler ve geri yükleme noktaları, **Time Machine**, çöp kutusu otomatik temizleme, akıllı dosya etiketleri, "Birlikte aç"
- Tüm ayarları tek JSON dosyası olarak dışa/içe aktarma, oturum geri yükleme, sekmeler arası anlık senkron
- **BerkeCloud** (simülasyon): tarayıcılar arası anlık görüntü dışa/içe aktarma, gerçek sunucu yok
- Dosya sağ tık menüsünde **Dışa Aktar** (cihazına kaydeder); Dosya Gezgini'ndeki Masaüstü klasörü masaüstü uygulamalarını listeler (aç, gizle, sil)

### ⚙️ Sistem katmanı
- Gerçek tarayıcı API'leriyle çalışan **UEFI BIOS** (MSI Click BIOS tarzı tema). Tarayıcıdan okunamayan değerler `SIM`, gerçekler `REAL` etiketiyle işaretlidir
- **Gelişmiş Kurulum:** açılış seçenekleri, açılış animasyonları ve geniş bir ayar kaydı
- **BerkeRE:** Windows RE tarzı kurtarma ortamı
- Kalıcı sürüm/derleme durumlu **güncelleme yöneticisi** (simüle edilmiş güncelleme yol haritası, gerçek güncelleme sunucusu yok)
- **Otomasyon Merkezi** (görev zamanlayıcı / cron), başlangıç programları, gerçek pil durumlu güç modları, NTP saat senkronu, başarımlar

### 💻 BerkeOS içinde başka sistemler çalıştır
- **BerkeLinux:** [v86](https://github.com/copy/v86) ile tarayıcıda Linux
- **BerkeDOS:** DOS programları ve oyunları (js-dos); küçük bir başlangıç kataloğu (DOOM shareware, Digger) ve kendi `.jsdos` paketlerin için destek
- **Berke Flash:** [Ruffle](https://github.com/ruffle-rs/ruffle) ile `.swf` oynatma
- **BerkeRetro:** kayıt noktalı retro konsol oynatıcı (EmulatorJS) ve deneysel **Retro Rewind**

- **WebOS Studio:** AgaOS'un kendi kaynağını canlı önizlemeyle kodla ve BerkeOS'a uygulama olarak geri kur (lazy load)

> Motorlar, BIOS dosyaları ve ROM/disk imajları **pakete dahil değildir**. Motorlar istendiğinde indirilir (ya da *Çevrimdışı Paketler* ile önceden indirilir), oyun dosyalarını sen getirirsin.

### 🌐 Bağlantı
- **BerkeDrop** (AirDrop tarzı dosya aktarımı), **Telefon Köprüsü**, **BerkeRemote** (ekran paylaşımı), **BerkePublish** (siteyi eşler arası yayınla). Hepsi WebRTC kullanır, dosyalar sunucuya yüklenmez
- **BerkeProxy:** iframe'e izin vermeyen siteleri OS içindeki tarayıcıda açabilmek için bağımlılıksız yerel web proxy

## 🚀 Hızlı başlangıç

**Gereksinimler:** Chromium tabanlı modern bir tarayıcı (Chrome, Edge, Brave). Yerel sunucu için Node.js 18+.

```bash
git clone https://github.com/BerkeOS/BerkeOS-WebOS.git
cd BerkeOS-WebOS

# Linux / macOS
./BASLAT.sh

# Windows
BASLAT.bat
```

Bu komut OS'u **http://localhost:8080** adresinde, proxy'yi 3000 portunda başlatır. Değiştirmek için `OS_PORT` / `PORT` ayarla.

Herhangi bir statik sunucu da çalışır (`python3 -m http.server`), ama `localhost` ya da HTTPS kullan: service worker, WebRTC ve OPFS güvenli bağlam ister. Proxy özellikleri için Node gerekir.

### Uygulama olarak yükle (PWA)
BerkeOS'u Chrome/Edge'de aç ve adres çubuğundaki **Yükle** düğmesine tıkla.

### Masaüstü sürümü (Electron)
```bash
cd desktop
npm install
npm start            # çalıştır
npm run dist:win     # veya dist:mac / dist:linux, o platformda derle
```

### BerkeAI kurulumu
**BerkeAI → Ayarlar → Model ve API** yolundan bir sağlayıcı seç ve anahtarını yapıştır; tamamen çevrimdışı çalışmak için **Yerel Model (BYOM)** seç. Anahtarlar tarayıcında kalır.

## 🪄 Kurulum sihirbazı

İlk çalıştırmada BerkeOS BIOS'tan geçip bir **kurulum sihirbazına** (OOBE) açılır: karşılama ekranı, **7 adım**, ardından bitiş ekranı.

| # | Adım | Ne seçersin |
|---|---|---|
| 1 | **Dil** | Dil (bölgene göre önerilir, olmazsa tarayıcı dili), saat ve para birimi biçimi |
| 2 | **Sürüm** | Home ya da temalı sürümler: Christmas, Forest, Sakura, Halloween veya Ember. Her biri kendi vurgu rengi, imleç paketi, hareketli canlı duvar kâğıdı efekti ve duvar kâğıdıyla gelir |
| 3 | **Hesap** | Kullanıcı adı, avatar (emoji ya da kendi fotoğrafın), parola |
| 4 | **Alt bar** | BerkeOS Alt Bar 2, Apple tarzı dock, Windows 11 tarzı, BerkeOS klasik |
| 5 | **Asistan ve tema** | Tema kartları ve BerkeAI sesli asistanını kullanma şekli (`Alt+A`) |
| 6 | **Çevrimdışı paketler** | İnternetsiz kullanmak istediğin motor ve kütüphaneleri seçip şimdi indir (isteğe bağlı, atlayabilirsin) |
| 7 | **Widget panosu** | Masaüstünde saat, tarih ve müzik widget'larını göster ya da gösterme |

Duvar kâğıdı, güç modu ve geri kalan her şey sonradan **Ayarlar**'dan değiştirilebilir. Sihirbaz klavyeyle de kullanılır (`Enter` ileri, `Esc` geri).

## ⚡ Klavye kısayolları

| Kısayol | Eylem |
|---|---|
| `Ctrl+Space` | Komut paleti (`>` komutlar, `?` yapay zekaya sor) |
| `Ctrl+Shift+Space` | BerkeAI |
| `Alt+A` | Berke Asistan (sesli) |
| `Alt+Q` | Hızlı İşlemler |
| `Alt+W` | Widget panosu |
| `F3` | Mission Control |
| `Alt+X` (`Alt` basılı) | Pencere geçişi, `Shift` ile geri. Tarayıcılar `Alt+Tab`'ı iletmediği için onun yerine kullanılır |
| `Alt+F2` | Çalıştır penceresi |
| `Alt+G` | Oyun Çubuğu |
| `Alt+N` | Hızlı Not |
| `Alt+M` | Görev Yöneticisi |
| `Alt+B` / `Alt+H` / `Alt+D` | Beyaz Tahta / Hava Durumu / DevTools |
| `Alt+K` veya `Ctrl+Alt+K` | Ekran klavyesi |
| `Ctrl+Alt+D` | Dikte |
| `Ctrl+Alt+S` | Metin paylaş |
| `Ctrl+Shift+K` | Kurtarma menüsü (BerkeRE) |
| `Alt+Enter` | Tam ekran |
| `Alt+PageUp` / `Alt+PageDown` | Parlaklık artır / azalt |
| `Alt+Shift+T` | Pencere teması |
| `Ctrl+Z` / `Ctrl+Y` | Dosya işlemlerini geri al / yinele (masaüstünde) |

Tüm kısayollar **Ayarlar → Kısayollar**'dan değiştirilebilir, ayrıca istediğin uygulamayı ya da adresi açan kendi kısayollarını ekleyebilirsin. Kısayollar açılış, kurulum, kilit ekranı ve ekran koruyucuda devre dışıdır. Tarayıcı ya da işletim sisteminin ayırdığı kombinasyonlar çalışmayabilir. Bir de Konami kodu easter egg'i var. 🎮

## 🧩 Uygulamalar

<details open>
<summary><b>Sistem ve dosyalar</b></summary>

| Uygulama | Ne yapar |
|---|---|
| Dosya Gezgini | Sekmeler, cam tema, kutuyla seçim, önizleme, dosya ilişkilendirme |
| Ayarlar / Kişiselleştirme | Yüzlerce seçenek, Gelişmiş Ayarlar, Geliştirici Modu |
| Görev Yöneticisi, Aygıt Merkezi, Çevre Birimleri | İşlemler, donanım/WebGL bilgisi, bağlı aygıtlar |
| Ağ Tanılama | Bağlantı testleri ve bilgileri |
| Disk Temizleme, Arşiv Yöneticisi | Yer açma; ZIP/arşiv işleme |
| Time Machine | Anlık görüntü tabanlı dosya sistemi geçmişi |
| Gizlilik Merkezi, Parola Yöneticisi | İzin özeti, yerel parola kasası |
| Ekran Süresi, Saat/Odak, Takvim, Hava Saati | Kullanım istatistiği, Pomodoro, takvim, saat/hava |
| BerkeDW Market | Yerleşik ve `.bko` uygulamalar için uygulama mağazası |
| Geliştirici Merkezi, DevTools, Sandbox | `.bko` paketleri, araçlar, yalıtılmış uygulama çalıştırıcı |
| Berke Flow, Otomasyon Merkezi | Görsel otomasyon editörü; görev zamanlayıcı / cron |
| Yedekleme ve Geri Yükleme, Sistem Onarımı | Geri yükleme noktaları ve silinen sistem dosyalarını onarma |
| Başarımlar, BerkeCoin cüzdanı | Açılabilir başarımlar; Frutiger'de kazanılan coin bakiyesi |
| Berke Pet (+ hafıza ve mola hatırlatıcı) | Konuşabilen, dinlenmeni hatırlatan masaüstü arkadaşı |

</details>

<details open>
<summary><b>Üretkenlik ve ofis</b></summary>

| Uygulama | Ne yapar |
|---|---|
| Belge Editörü | İçe/dışa aktarmalı zengin belgeler |
| Tablo (+ XLSX içe/dışa aktarma) | Formüller, tablolar, `.xlsx` desteği |
| Sunum | Slayt editörü (`.bslide`), PDF/HTML/PNG dışa aktarma |
| Markdown Editörü, Not Defteri, Kod Editörü | CodeMirror 6 tabanlı düzenleme |
| PDF Okuyucu, Fotoğraf Görüntüleyici, Yazı Tipi Görüntüleyici | Görüntüleyiciler |
| Beyaz Tahta, Yapışkan Notlar, Hızlı Not | Not alma ve çizim |
| Hesap Makinesi, Takvim | Yardımcı araçlar |
| Canlı Önizleme | Anlık HTML önizleme |

</details>

<details open>
<summary><b>Medya ve yaratıcılık</b></summary>

| Uygulama | Ne yapar |
|---|---|
| BerkeStudio | Sessizlik kesme aracı olan video editörü |
| BerkeBeat | Beat yapıcı |
| Paint, Duvar Kâğıdı Editörü, Shader Stüdyosu | Çizim, duvar kâğıtları, GLSL shader'lar |
| Müzik (+ Webamp), Video Oynatıcı | Oynatma |
| Kamera, Ekran Kaydedici, Ekran Alıntısı | Yakalama |
| YouTube paketi | Oynatıcı, stüdyo, izlenme araçları |
| BerkeSky | AT Protocol (Bluesky ağı) sosyal medya istemcisi |
| Web Uygulamaları | Sabitlenmiş siteler (YouTube, Spotify, GitHub, Hacker News, Vikipedi, OpenStreetMap, Reddit, Twitch, ...) |

</details>

<details open>
<summary><b>Terminaller ve hacking</b></summary>

| Uygulama | Ne yapar |
|---|---|
| Terminal / Terminal+ | Tema ve eklentili kabuk |
| Python Terminal | Tarayıcıda Python (Pyodide) |
| ASCII Terminal, Terminal Şakaları | Eğlenceli ekstralar |
| Hacker Academy | Bayraklı (`BERKE{...}`) CTF tarzı öğrenme oyunu |

</details>

<details>
<summary><b>3D ve deneysel</b></summary>

3D masaüstü, XR masaüstü, çevrimiçi 3D masaüstü, Berke3D Stüdyo, Retro Rewind (deneysel).

</details>

## 🎮 Oyunlar

Tüm oyunlar BerkeOS için yazılmış özgün oyunlardır ve aksi belirtilmedikçe çevrimdışı çalışır. Çoğu **botları** ve **P2P çok oyunculu odaları** destekler.

| Kategori | Oyunlar |
|---|---|
| **3D / aksiyon** | **BerkeCraft** (blok inşa et ve hayatta kal), **Shardfall** (3D arena nişancı, bot + P2P), **NeonStorm** (neon hayatta kalma arcade), **Frutiger** (coin toplama oyunu, coin'ler BerkeCoin cüzdanına gider), **Pinball** |
| **Tahta ve strateji** | Satranç, Reversi, Dama, Tavla, Amiral Battı, Connect 4, **NeonKapan** (bariyer arenası, 2-4 kişi), XOX |
| **Kart ve parti** | Uno, Solitaire, Mafya (4-12 kişi, P2P), Tombala, Taş Kâğıt Makas |
| **Bulmaca ve kelime** | Tetris, 2048, Sudoku, Mayın Tarlası, Wordle, Adam Asmaca, Hafıza, Yılan |
| **Idle** | Tycoon (tıkla-büyüt bilgisayar imparatorluğu) |

**Oynamanın başka yolları:**
- **BerkeOyun:** vitrin, kütüphane ve tür sayfaları olan oyun mağazası
- **Oyun Arşivi:** açık kaynak web oyunlarına göz at (MIT/BSD/Apache/CC0/ISC lisanslı; copyleft olanlar elle incelemeye ayrılır). Her kartta yazar ve lisans görünür, her oyun kendi üretilmiş kapak görselini alır
- **Oyun Yükleyici:** kendi HTML oyunlarını ekle
- **Oyun Çubuğu** (`Alt+G`): FPS, ekran görüntüsü ve kayıt katmanı
- **BerkeDOS / BerkeFlash / BerkeRetro:** kendi DOS oyunlarını, `.swf` dosyalarını ve ROM'larını getir

## 🗂️ Proje yapısı

```
index.html            Giriş noktası (masaüstü kabuğu)
service-worker.js     Çevrimdışı önbellek
bios/                 UEFI BIOS
boot/advanced-setup/  Gelişmiş Kurulum + açılış animasyonları
js/
  core/  ui/  vfs/    Pencere yöneticisi, kabuk, sanal dosya sistemi
  apps/               Uygulamalar (oyunlar apps/games/ altında)
  ai/                 BerkeAI, ajan, yerel LLM, ses, arama
  security/  recovery/ İzinler, passkey, BerkeRE, güncellemeler
  i18n/  utils/  vendor/
css/                  Stiller (modüler)
games/                Büyük bağımsız oyunlar (BerkeCraft, Shardfall, ...)
proxy/                Bağımlılıksız yerel proxy + statik sunucu
p2p-gateway/          BerkePublish ziyaretçi sayfası (ayrı barındır)
desktop/              Electron kabuğu
tools/                Derleme ve bakım betikleri
```

## ⚠️ Bilinen sınırlar

- Veriler tarayıcı depolamasındadır ve **adres + port'a bağlıdır**. Farklı port, farklı veri demektir.
- BerkeProxy WebSocket, service worker ve giriş/bot korumalı sitelerle çalışmaz.
- P2P özellikleri herkese açık PeerJS/TURN sunucularına bağlıdır, garanti yoktur. Yayıncının sekmesi açık kalmalıdır.
- Temalı sürümler duvar kâğıtlarını harici görsel sunucularından yükler. Ulaşılamazsa pakette gelen yerel duvar kâğıdı gösterilir.
- BerkeCloud bir simülasyondur (dışa/içe aktardığın yerel anlık görüntüler), gerçek bir bulut servisi değildir.
- Kurulum sihirbazının dil önerisi IP tabanlı bölge sorgusu kullanır, başarısız olursa sessizce tarayıcı diline döner.
- `SIM` etiketli BIOS donanım değerleri simülasyondur; tarayıcı gerçek anakart/CPU bilgisini okuyamaz.
- Chromium için optimize edilmiştir. Bazı özellikler (WebGPU, ekran yakalama, OPFS) tarayıcıya göre değişir.

## 🤝 Katkı

Issue ve pull request'ler memnuniyetle karşılanır. Yeni uygulamaları tembel yükle (lazy-load), dört dil için metin ekle (`node tools/check-i18n.js`) ve yeni dosyaları `service-worker.js` içine kaydet.

## 📄 Lisans

[MIT](LICENSE) © Berke

Üçüncü taraf bileşenler kendi lisanslarını korur: [three.js](https://threejs.org/) (MIT), [CodeMirror 6](https://codemirror.net/) (MIT), [v86](https://github.com/copy/v86) (BSD-2-Clause), [Ruffle](https://github.com/ruffle-rs/ruffle) (MIT/Apache-2.0), [EmulatorJS](https://emulatorjs.org/), [Pyodide](https://pyodide.org/), [PeerJS](https://peerjs.com/), [Webamp](https://github.com/captbaritone/webamp), JSZip, DOMPurify, Tesseract.js. 

<div align="center">

**Türkiye'de ❤️ ile yapıldı 🇹🇷**

BerkeOS'u beğendiysen bir ⭐ çok işe yarar!

</div>


## 🆕 Yeni eklenenler

Önceki sürüme göre yeni eklenenler:

### Yeni uygulamalar ve oyunlar

- **Yapboz:** resmi parçalardan tamamla (görseller Wikimedia'dan gelir); tek başına, botlarla ya da arkadaşlarınla bir odada oyna. BerkeOyun'da listelenir.
- **Rehber:** gruplu kişi rehberi; vCard (`.vcf`) içe/dışa aktarma. BerkeChat'in kişiler paneli bunu kullanır.
- **Berke Wrapped:** BerkeOS kullanımının yıllık özeti; seriler ve uygulama başına süreler.
- **Paket Mağazası (BerkePack):** tema/paket galerisi. Paketler link olarak paylaşılır, başkaları içe aktarabilir.
- **WebOS Studio:** AgaOS'un kendi kaynağını canlı önizlemeyle kodla ve BerkeOS'a uygulama olarak geri kur (ZIP dışa aktarma dahil).
- **Sınıf Modu:** öğretmen sınıf açar, öğrenciler 6 haneli kodla katılır. Ödev dağıt, mesaj gönder, uygulamaları kısıtla, teslimleri topla. Sunucu gerekmez.
- **Berke Maker:** Arduino/ESP32 ve benzeri kartları tarayıcıdan bağla (Web Serial veya Bluetooth UART); seri monitör, canlı grafik ve CSV kaydı.
- **Berke Mesh:** cihazlarını sunucusuz birbirine bağla: dosyalara göz at, klasör senkronla, dosya gönder.
- **Ekran Ajanı ve Makro:** yaptığın işi kaydedip makro olarak tekrar oynat, ya da hedefi yaz, BerkeAI pencereleri senin yerine kullansın.
- **OS Dalları:** masaüstü ayarlarını ve dosyalarını dal olarak sakla, dallar arasında geç, farkları gör, birleştir, dosyayla paylaş.
- **AI ile Değiştir:** sistem kaynağına AI yamaları; bir şey bozulursa otomatik geri alınır.

### Kilit ekranı ve giriş ekranı saati

- Tamamen özelleştirilebilir saat: 6 yazı tipi (Kule, Kalın, İnce, Yuvarlak, Klasik, Geometrik), 8 görünüm (Dolu, Cam, Kontur, Neon, Gölge çizgi, Noktalı, Şeritli, 3B), yan yana veya alt alta düzen, hazır ayarlar, renk, boyut, aralık, opaklık ve arka plan bulanıklığı.
- Aynı saat kilit ekranında, giriş ekranında ve görev çubuğundaki kilit katmanında görünür. Kilit ekranı düzenleyicisinden veya Ayarlar'dan düzenlenir.

### Müzik

- **Müzik Çalar** yeniden tasarlandı: Ana Sayfa, Kitaplık, Favoriler, Son Eklenenler, çalma listeleri, arama, karıştır/tekrarla ve "Şimdi Çalınanlar" kuyruğu.
- **Müzik+:** Audius ile internetten şarkı arama ve keşfet, arşiv; kapak stili, görselleştirici, otomatik geçiş ve çalma hızı ayarları.

### BerkeChat

- **Ortak masaüstü:** odadaki herkesin canlı gördüğü notlar, defter ve beyaz tahta.
- **Şarkı paylaşımı ve birlikte dinleme** (oynat, duraklat, ileri sar).
- **Mesaj eşitleme:** kaçırılan mesajlar eşitlenir, bekleyen mesajlar yeniden bağlanınca gönderilir.
- Kayıtlı grup ve kişilerin olduğu Kişiler ve Gruplar paneli, gruplanmış mesaj balonları ve "en alta git" düğmesi.

### Sistem ve arayüz

- **Dosya Gezgini:** dosya menüsündeki **Dışa Aktar** dosyayı cihazına kaydeder; Masaüstü klasörü masaüstü uygulamalarını listeler (aç, gizle, sil).
- Berke Operator (`Ctrl+Alt+O`) ve Berke Recall (`Ctrl+Alt+M`) yenilenmiş cam arayüze sahip.
- **Pencere arayüzü yenilendi:** yeni pencere gövdesi boşlukları, düzenlenmiş boyutlandırma tutamağı ve yeniden yazılıp sadeleştirilmiş Liquid Glass çizimi.
- **`eval` açığı giderildi:** Terminal hesap makinesi artık girdiyi `Function(...)` (eval benzeri) ile çalıştırmıyor; sadece sayı, işlem ve kısa bir matematik fonksiyonu listesine izin veren güvenli bir ayrıştırıcı kullanıyor.
- BerkeAI: JavaScript kontrolü artık parantez dengesi kontrolü (tam sözdizimi doğrulaması değil).
- Ek STUN/TURN sunucularıyla daha iyi WebRTC bağlantısı.
- Service worker önbelleği `v339`'a güncellendi; yeni dosyalar `tools/gen-sw-lists.js` ile otomatik kaydedilir.
