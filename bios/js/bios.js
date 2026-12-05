'use strict';

const BIOS_LANGS = ['tr', 'en', 'de', 'fr'];
const BIOS_LANG_KEY = 'berkeos_lang';

const BIOS = {
    version: 'v7.00', build: '2026.09.18', mode: 'EZ', lang: 'tr', data: {},
    settings: { fTPM: true, csm: true, fastBoot: false, erp: true, ahci: true, rgb: '#e10600', favorites: ['system', 'power'], biosVer: '', biosDate: '' },
    bootPriority: [
        { id: 'hdd', label: 'BerkeOS Virtual HDD', icon: '💾' },
        { id: 'usb', label: 'Virtual USB Drive', icon: '🔌' },
        { id: 'iso', label: 'WebOS ISO', icon: '💿' }
    ],
    live: {
        cpuTemp: 37, mbTemp: 32, fanRPM: 1350, cpuSpeed: 4.70, vcore: 1.130,
        history: { cpuTemp: [], mbTemp: [], fanRPM: [], cpuSpeed: [] }
    },
    activeCategory: 'system', bootLogLines: [], bootProgress: 0, bootComplete: false,
    liveTimer: null, sensorLive: {},
    fmPath: [], fmSelected: {}, fmLoaded: false
};

const SIM = {
    mbModel: 'BerkeOS B650M PROJECT ZERO V7', mbShort: 'B650M PROJECT ZERO (MS-7E09)',
    cpuLabel: 'BerkeOS Virtual Engine @ 4.70 GHz', cpuShort: 'BerkeOS Virtual Engine 8-Core',
    diskModel: 'BerkeOS NVMe Gen4 1TB Virtual SSD', biosVer: 'v7.00 (Build 2026.09.18)',
    biosDate: '18/09/2026', ddrSpeed: 4800, ddrType: 'DDR5-4800', ddrTotalMB: 32768
};

const T = {
    tr: {
    'fav.toggle': 'Favorilere ekle / çıkar',
    'fav.empty': 'Henüz favori yok. Her sayfanın başlığındaki yıldıza basarak favori ekleyebilirsin.',
    'pow.sec_erp': 'ErP / Bekleme Gücü',
    'pow.erp_state': 'ErP Ready',
    'pow.erp_s5': 'S5 bekleme gücü',
    'pow.root_copy': 'Parolayı kopyala',
    'pow.root_copied': 'Kopyalandı.',
    'sto.sata_mode': 'SATA Modu',
    'sys.tpm': 'TPM',
    'sys.fastboot': 'Fast Boot',
    'pow.sec_root': '🔑 Terminal Root Erişimi',
    'pow.root_desc': 'Bu parola BerkeOS kurulumunda bir kere rastgele üretildi ve sadece burada, BIOS ekranında görülebilir. Terminal\'de "root [parola]" veya BerkeAI\'de root moda geçmek için kullan.',
    'pow.root_password': 'Root Parolası',
    'pow.root_reset': '🔄 Yeni Parola Üret',
    'pow.root_reset_confirm': 'Yeni bir root parolası üretilsin mi? Eski parola artık çalışmayacak.',
        'cat.system': 'System Status', 'cat.cpu': 'CPU', 'cat.memory': 'Memory', 'cat.storage': 'Storage',
        'cat.graphics': 'Graphics', 'cat.display': 'Display', 'cat.sensors': 'Sensors', 'cat.network': 'Network',
        'cat.power': 'Power', 'cat.identity': 'Browser Identity', 'cat.fan': 'Fan Info',
        'cat.filemgr': 'Dosya Yönetimi (Root)', 'cat.reset': 'Fabrika Ayarları', 'cat.help': 'Yardım',

        'mode.ez': 'EZ Mode', 'mode.advanced': 'Advanced Mode',
        'mode.advanced_f7': 'Advanced (F7)', 'mode.ez_f7': 'EZ Mode (F7)',
        'topbar.f12_title': 'F12 - Ekran görüntüsü / durum raporu',
        'topbar.search_title': 'Ara',
        'topbar.lang_title': 'Dil',
        'topbar.close_title': 'X / F10 - Kaydet ve BerkeOS\'a boot',
        'topbar.mode_toggle_title': 'F7 - Advanced / EZ Mode geçişi',
        'boot.hint': 'F10 / X → BerkeOS\'a boot &nbsp;•&nbsp; F7 → Advanced/EZ',
        'boot.priority_label': 'Boot Priority',
        'boot.priority_hint': '(sürükle / tıkla)',

        'common.yes': 'VAR', 'common.no': 'YOK', 'common.unknown': 'Bilinmiyor',
        'common.on': 'Açık', 'common.off': 'Kapalı', 'common.active': 'Aktif',
        'common.label_hidden': '(isim gizli — izin gerekli)',
        'common.detected': 'TESPİT EDİLDİ', 'common.clean': 'Temiz',

        'sys.subtitle': 'Genel bakış — gerçek tarayıcı ortamı ve BerkeOS sanal donanımı',
        'sys.sec_os': 'İşletim Sistemi / Tarayıcı',
        'sys.os_detected': 'Tespit edilen OS', 'sys.browser': 'Tarayıcı', 'sys.platform': 'Platform',
        'sys.langs': 'Dil(ler)', 'sys.timezone': 'Saat Dilimi', 'sys.online': 'Çevrimiçi',
        'sys.online_yes': 'Bağlı', 'sys.online_no': 'Çevrimdışı',
        'sys.bot_detect': 'Bot Tespiti (webdriver)',
        'sys.sec_mb': 'BerkeOS Sanal Anakart',
        'sys.mb_model': 'Anakart Modeli', 'sys.cpu_label': 'CPU Etiketi', 'sys.disk': 'Disk',
        'sys.bios_ver': 'BIOS Sürümü', 'sys.bios_mode': 'BIOS Modu',
        'sys.sec_api': 'Desteklenen Web API\'leri',
        'sys.webgpu': 'WebGPU', 'sys.wasm': 'WebAssembly', 'sys.sw': 'Service Worker (PWA)',
        'sys.clipboard': 'Clipboard API', 'sys.bt_usb_serial': 'Bluetooth / USB / Serial',
        'sys.hid_midi': 'HID / MIDI', 'sys.fsaccess': 'File System Access',
        'sys.notif_perm': 'Bildirim İzni', 'sys.fullscreen_pointer': 'Fullscreen / Pointer Lock',

        'cpu.sec_params': 'İşlemci Parametreleri', 'cpu.cores': 'Mantıksal Çekirdek Sayısı',
        'cpu.label2': 'CPU Etiketi', 'cpu.vcore': 'CPU Core Voltage',
        'cpu.spark_live': 'CPU Speed (GHz) — canlı',

        'mem.subtitle': 'Bellek yapılandırması', 'mem.sec_browser': 'Tarayıcı Tahmini',
        'mem.devmem_supported': '~{n} GB (yaklaşık, üst sınır)', 'mem.devmem_unsupported': 'Bu tarayıcıda desteklenmiyor',
        'mem.sec_virtual': 'BerkeOS Sanal Bellek', 'mem.total': 'Toplam Bellek', 'mem.type': 'Bellek Tipi',
        'mem.speed': 'Hız', 'mem.channel': 'Kanal Modu', 'mem.channel_dual': 'Dual Channel',
        'mem.timings': 'Zamanlamalar (CL-tRCD-tRP-tRAS)', 'mem.sec_usage': 'Kullanım (simüle)',
        'mem.in_use': '%{n} kullanımda',

        'sto.subtitle': 'Depolama aygıtları', 'sto.sec_quota': 'Tarayıcı Depolama Alanı (Storage API)',
        'sto.used': 'Kullanılan (bu site)', 'sto.quota': 'Tahmini Kota',
        'sto.used_pct': '%{n} kullanılıyor (IndexedDB + localStorage dahil)',
        'sto.unsupported': 'navigator.storage.estimate() bu ortamda desteklenmiyor',
        'sto.status': 'Durum', 'sto.sec_disk': 'BerkeOS Sanal Disk', 'sto.model': 'Model',
        'sto.interface': 'Arayüz', 'sto.capacity': 'Kapasite', 'sto.partition': 'Sistem Bölümü',

        'gpu.subtitle': 'Ekran kartı — WebGL/WebGPU üzerinden gerçek okuma',
        'gpu.sec_webgl': 'GPU Bilgisi (WebGL)', 'gpu.renderer': 'Renderer', 'gpu.vendor': 'Vendor',
        'gpu.webglver': 'WebGL Sürümü', 'gpu.shaderver': 'Shader Dil Sürümü',
        'gpu.maxtex': 'Maks. Doku Boyutu', 'gpu.maxvp': 'Maks. Viewport', 'gpu.extcount': 'Desteklenen Uzantı Sayısı',
        'gpu.sec_webgpu': 'WebGPU', 'gpu.arch': 'Architecture', 'gpu.device': 'Device',
        'gpu.unsupported': 'Desteklenmiyor / kapalı',

        'disp.subtitle': 'Ekran ve pencere geometrisi', 'disp.sec': 'Ekran',
        'disp.res': 'Çözünürlük', 'disp.avail': 'Kullanılabilir Alan', 'disp.innersize': 'Pencere İçi Boyut',
        'disp.dpr': 'Piksel Oranı (DPR)', 'disp.colordepth': 'Renk Derinliği', 'disp.colorgamut': 'Renk Gamı',
        'disp.calc': 'Hesaplanıyor...', 'disp.orientation': 'Yön (orientation)',
        'disp.multi': 'Çoklu Monitör (isExtended)', 'disp.yes2': 'Evet', 'disp.no_unknown': 'Hayır / Bilinmiyor',

        'sen.subtitle': 'Hareket, ışık ve konum sensörleri (izin gerektirebilir)',
        'sen.sec_support': 'Sensör Desteği', 'sen.orient': 'DeviceOrientation (jiroskop)',
        'sen.motion': 'DeviceMotion (ivmeölçer)', 'sen.ambient': 'Ambient Light Sensor',
        'sen.mag': 'Magnetometer', 'sen.gyro': 'Gyroscope API', 'sen.accel': 'Accelerometer API',
        'sen.orientlock': 'Ekran Yönü Kilidi', 'sen.vibrate': 'Titreşim (vibrate)',
        'sen.sec_live': 'Canlı Sensör Verisi', 'sen.btn_perm': '🔓 Sensör İznini İste / Başlat',
        'sen.btn_vibrate': '📳 Titreşimi Test Et',
        'sen.alpha': 'alpha (pusula)', 'sen.beta': 'beta (ön-arka eğim)', 'sen.gamma': 'gamma (yan eğim)',
        'sen.acc': 'ivme X/Y/Z', 'sen.sec_media': 'Medya Cihazları (MediaDevices)',
        'sen.btn_media': '🎥 Cihaz İsimlerini Görmek İçin İzin Ver', 'sen.no_media': 'Hiç medya aygıtı bulunamadı.',

        'net.subtitle': 'Ağ arayüzü — Network Information API', 'net.sec_conn': 'Bağlantı',
        'net.efftype': 'Bağlantı Tipi (effectiveType)', 'net.downlink': 'İndirme Hızı (downlink)',
        'net.rtt': 'Gecikme (rtt)', 'net.savedata': 'Veri Tasarrufu Modu', 'net.type': 'Tip',
        'net.unsupported': 'Network Information API bu tarayıcıda desteklenmiyor (Safari/Firefox\'ta yaygın)',
        'net.sec_general': 'Genel Durum', 'net.online_status': 'Çevrimiçi Durumu',
        'net.onboard': 'Onboard Network Card',

        'pow.subtitle': 'Güç yönetimi — Battery Status API', 'pow.sec_battery': 'Pil / UPS',
        'pow.charge_level': 'Şarj Seviyesi', 'pow.charge_status': 'Şarj Durumu',
        'pow.charging': 'Şarj Oluyor', 'pow.not_charging': 'Şarj Olmuyor',
        'pow.charge_time': 'Şarj Süresi (tahmini)', 'pow.discharge_time': 'Boşalma Süresi (tahmini)', 'pow.min': 'dk',
        'pow.unsupported': 'Bu cihaz/tarayıcı Battery Status API sunmuyor (masaüstü Chrome\'da genelde kısıtlı)',
        'pow.sec_mode': 'Güç Modu (BerkeOS ayarı)', 'pow.btn_wakelock': '🔆 Wake Lock Testi (ekranı uyanık tut)',
        'pow.wakelock_label': 'Wake Lock API:', 'pow.supported': 'DESTEKLENİYOR', 'pow.unsupported2': 'DESTEKLENMİYOR',

        'id.subtitle': 'Tarayıcı parmak izi — gerçek zamanlı hesaplanmış hash\'ler',
        'id.sec_hash': 'Parmak İzi Hash\'leri', 'id.canvas': 'Canvas Fingerprint', 'id.webgl': 'WebGL Fingerprint',
        'id.audio': 'Audio Fingerprint', 'id.math': 'Matematik Hassasiyeti', 'id.clockskew': 'Saat Kayması (clock skew)',
        'id.sec_other': 'Diğer Kimlik İzleri', 'id.fontcount': 'Yüklü Font Sayısı (ölçümle)',
        'id.tested': '{n} / 14 test edildi', 'id.fontsfound': 'Tespit Edilen Fontlar',
        'id.kbguess': 'Klavye Düzeni Tahmini', 'id.colorgamut': 'Ekran Renk Gamı', 'id.cookies': 'Çerezler',
        'id.dnt': 'Do Not Track', 'id.requested': 'İstendi', 'id.notspecified': 'Belirtilmedi',
        'id.webdriver': 'WebDriver (otomasyon)', 'id.pdfviewer': 'PDF Görüntüleyici',
        'id.has': 'Var', 'id.none': 'Yok', 'id.kb_tr': 'QWERTY (TR-Q olası)', 'id.kb_us': 'QWERTY (US/UK olası)',

        'fan.subtitle': 'Sanal soğutma sistemi', 'fan.label': 'Sistem Fanı', 'fan.sec_temps': 'Sıcaklıklar',
        'fan.cputemp': 'CPU Sıcaklığı', 'fan.mbtemp': 'Anakart Sıcaklığı',
        'fan.spark_rpm': 'Fan RPM — canlı', 'fan.spark_temp': 'CPU Temp (°C) — canlı',

        'fm.status': 'Durum', 'fm.unavailable': 'Dosya sistemi bu tarayıcı oturumunda yüklenemedi (IndexedDB engellenmiş olabilir).',
        'fm.header_desc': 'BerkeOS sanal dosya sistemine BIOS/root seviyesinde doğrudan erişim — OS izinlerinden bağımsız.',
        'fm.root': '💾 Kök', 'fm.up': '⬆️ Yukarı', 'fm.newfolder': '📁+ Yeni Klasör', 'fm.newfile': '📄+ Yeni Dosya',
        'fm.delete_selected': '🗑️ Seçilenleri Kalıcı Sil ({n})', 'fm.empty': 'Bu klasör boş.', 'fm.items': '{n} öğe',
        'fm.sec_location': 'Konum ve İşlemler', 'fm.sec_content': 'İçerik ({n})',
        'fm.modal_newfolder': '📁 Yeni Klasör', 'fm.modal_newfile': '📄 Yeni Dosya',
        'fm.placeholder_folder': 'Klasör adı...', 'fm.placeholder_filename': 'dosya-adi.txt',
        'fm.placeholder_content': 'Dosya içeriği (opsiyonel)...', 'fm.create': '✅ Oluştur',
        'fm.modal_delete': '🗑️ Kalıcı Silme Onayı',
        'fm.delete_confirm_html': '<b>{n}</b> öğe <b style="color:var(--red-bright);">KALICI OLARAK</b> silinecek (Çöp Kutusu\'na taşınmaz — BIOS seviyesinde silme geri alınamaz).',
        'fm.cancel': 'Vazgeç', 'fm.delete_permanent': '🗑️ Kalıcı Sil',
        'fm.binary_notice': 'Bu dosya ikili (binary) bir formatta — BIOS içinde metin olarak düzenlenemez.',
        'fm.save': '💾 Kaydet',

        'rst.subtitle': 'BIOS seviyesinde TAM fabrika sıfırlama — sadece dosyalar değil, her şey.',
        'rst.what_title': '⚠️ Bu İşlem Ne Yapar?',
        'rst.li1': 'Tüm dosyalar, klasörler ve Çöp Kutusu <b style="color:var(--text);">kalıcı olarak</b> silinir',
        'rst.li2': 'Tüm kullanıcılar, temalar, duvar kağıtları, pencere konumları silinir',
        'rst.li3': 'Tüm sistem ayarları (dil, güç modu, API anahtarları, alarmlar, BIOS ayarları dahil) silinir',
        'rst.li4': '"BerkeOS kurulu" kaydı silinir → bir sonraki açılışta <b style="color:var(--red-bright);">ilk kurulum sihirbazı</b> sıfırdan başlar',
        'rst.warn': 'Bu işlem GERİ ALINAMAZ. Devam etmeden önce önemli dosyalarını yedeklediğinden emin ol.',
        'rst.confirm_title': 'Onay',
        'rst.ack_label': 'Bu işlemin BerkeOS\'u sıfırdan kurulacakmış gibi tamamen sıfırlayacağını ve GERİ ALINAMAYACAĞINI anladım.',
        'rst.reset_now': '💥 Şimdi Tamamen Sıfırla', 'rst.final_title': '💥 Son Onay',
        'rst.final_p': 'Devam etmek için aşağıya <b style="color:var(--red-bright);">{word}</b> yaz.',
        'rst.confirm_word': 'SIFIRLA',
        'rst.reset_and_reinstall': '💥 Sıfırla ve Yeniden Kur', 'rst.resetting': '💥 Sıfırlanıyor, lütfen bekleyin...',

        'help.subtitle': 'Kısayollar ve bilgi', 'help.sec_shortcuts': 'Klavye Kısayolları',
        'help.f7': 'EZ Mode / Advanced Mode geçişi', 'help.f10': 'Ayarları kaydet ve BerkeOS masaüstüne boot et',
        'help.f12': 'Durum raporu (özet) görüntüle', 'help.esc': 'Açık pencereyi kapat',
        'help.sec_tags': 'REAL / SIM Etiketleri Ne Anlama Gelir?',
        'help.tags_desc': '{real} etiketli her değer, bu tarayıcının gerçek API\'lerinden o an okunmuş GERÇEK veridir. {sim} etiketli değerler ise HTML/JS\'in fiziksel anakart/CPU/disk bilgisine erişimi olmadığı için BerkeOS tarafından gerçekçi görünmesi için üretilmiş SİMÜLASYON değerleridir (ör. anakart modeli, VCore, fan RPM).',
        'help.sec_about': 'Hakkında', 'help.theme': 'MSI Click BIOS 5 (uyarlama)',

        'search.title': '🔍 Ara', 'search.placeholder': 'Kategori ara... (ör: CPU, pil, ekran)',
        'search.no_results': 'Sonuç yok.',

        'status.title': '📷 Durum Raporu (F12)', 'status.datetime': 'Tarih/Saat', 'status.core': 'Çekirdek',
        'status.cputemp': 'CPU Sıcaklığı', 'status.fan': 'Fan', 'status.browser': 'Tarayıcı', 'status.os': 'OS',
        'status.screen': 'Ekran', 'status.mode': 'Mod', 'status.biosver': 'BIOS Sürümü',

        'notice.title': 'BerkeOS BIOS',
        'notice.sensor_denied': 'Sensör izni reddedildi.',
        'notice.sensor_started': 'Sensör dinleyicileri başlatıldı. Cihazı hareket ettir.',
        'notice.sensor_error': 'Sensör izni alınamadı: {msg}',
        'notice.vibrate_triggered': 'Titreşim tetiklendi (destekleniyorsa hissedersin).',
        'notice.vibrate_unsupported': 'Bu cihaz/tarayıcı titreşimi desteklemiyor.',
        'notice.media_granted': 'İzin verildi — cihaz isimleri güncellendi.',
        'notice.media_denied': 'İzin reddedildi: {msg}',
        'notice.wakelock_unsupported': 'Wake Lock API desteklenmiyor.',
        'notice.wakelock_released': 'Wake Lock serbest bırakıldı.',
        'notice.wakelock_active': 'AKTİF — ekran uyanık tutuluyor',
        'notice.wakelock_error': 'Wake Lock alınamadı: {msg}',

        'boot.firmware_init': 'BerkeOS UEFI Firmware {ver} başlatılıyor...',
        'boot.microcode': 'CPU mikrokodu yüklendi.', 'boot.mb': 'Anakart: {mb}',
        'boot.browser_reading': 'Tarayıcı / işletim sistemi bilgisi okunuyor...',
        'boot.browser_ok': 'Tarayıcı: {b} {v} — OS: {os}',
        'boot.screen_ok': 'Ekran: {w}x{h} @ {dpr}x DPR',
        'boot.hw_query': 'CPU / GPU / bellek donanımı sorgulanıyor (WebGL, WebGPU, Storage API)...',
        'boot.hw_ok': 'Mantıksal çekirdek: {cores} — GPU: {gpu}',
        'boot.battery_scan': 'Pil ünitesi taranıyor (Battery Status API)...',
        'boot.battery_found': 'Pil algılandı — %{pct}', 'boot.battery_unsupported': 'Pil API bu tarayıcıda desteklenmiyor',
        'boot.net_ok': 'Ağ arayüzü: {net} — Saat dilimi: {tz}', 'boot.net_standard': 'Standart',
        'boot.sensors_checked': 'Sensör denetleyicileri kontrol edildi (jiroskop / ivmeölçer / ışık).',
        'boot.media_listing': 'Medya cihazları listeleniyor (MediaDevices API)...',
        'boot.media_found': '{n} medya aygıtı bulundu.',
        'boot.fingerprint_calc': 'Donanım parmak izi hesaplanıyor (Canvas/WebGL/Audio hash)...',
        'boot.fingerprint_done': 'Parmak izi hesaplandı.', 'boot.ready': 'BerkeOS UEFI önyükleyicisi hazır.',
        'boot.vfs_load_error': 'BIOS: VirtualFS yüklenemedi',
    },

    en: {
    'fav.toggle': 'Add / remove favorite',
    'fav.empty': 'No favorites yet. Click the star in any page header to add one.',
    'pow.sec_erp': 'ErP / Standby Power',
    'pow.erp_state': 'ErP Ready',
    'pow.erp_s5': 'S5 standby power',
    'pow.root_copy': 'Copy password',
    'pow.root_copied': 'Copied.',
    'sto.sata_mode': 'SATA Mode',
    'sys.tpm': 'TPM',
    'sys.fastboot': 'Fast Boot',
    'pow.sec_root': '🔑 Terminal Root Access',
    'pow.root_desc': 'This password was randomly generated once during BerkeOS setup and can only be seen here, in the BIOS screen. Use it with "root [password]" in the Terminal or to switch BerkeAI into root mode.',
    'pow.root_password': 'Root Password',
    'pow.root_reset': '🔄 Generate New Password',
    'pow.root_reset_confirm': 'Generate a new root password? The old one will stop working.',
        'cat.system': 'System Status', 'cat.cpu': 'CPU', 'cat.memory': 'Memory', 'cat.storage': 'Storage',
        'cat.graphics': 'Graphics', 'cat.display': 'Display', 'cat.sensors': 'Sensors', 'cat.network': 'Network',
        'cat.power': 'Power', 'cat.identity': 'Browser Identity', 'cat.fan': 'Fan Info',
        'cat.filemgr': 'File Manager (Root)', 'cat.reset': 'Factory Reset', 'cat.help': 'Help',

        'mode.ez': 'EZ Mode', 'mode.advanced': 'Advanced Mode',
        'mode.advanced_f7': 'Advanced (F7)', 'mode.ez_f7': 'EZ Mode (F7)',
        'topbar.f12_title': 'F12 - Screenshot / status report',
        'topbar.search_title': 'Search',
        'topbar.lang_title': 'Language',
        'topbar.close_title': 'X / F10 - Save and boot to BerkeOS',
        'topbar.mode_toggle_title': 'F7 - Switch Advanced / EZ Mode',
        'boot.hint': 'F10 / X → boot to BerkeOS &nbsp;•&nbsp; F7 → Advanced/EZ',
        'boot.priority_label': 'Boot Priority',
        'boot.priority_hint': '(drag / click)',

        'common.yes': 'YES', 'common.no': 'NO', 'common.unknown': 'Unknown',
        'common.on': 'On', 'common.off': 'Off', 'common.active': 'Active',
        'common.label_hidden': '(name hidden — permission required)',
        'common.detected': 'DETECTED', 'common.clean': 'Clean',

        'sys.subtitle': 'Overview — real browser environment and BerkeOS virtual hardware',
        'sys.sec_os': 'Operating System / Browser',
        'sys.os_detected': 'Detected OS', 'sys.browser': 'Browser', 'sys.platform': 'Platform',
        'sys.langs': 'Language(s)', 'sys.timezone': 'Time Zone', 'sys.online': 'Online',
        'sys.online_yes': 'Connected', 'sys.online_no': 'Offline',
        'sys.bot_detect': 'Bot Detection (webdriver)',
        'sys.sec_mb': 'BerkeOS Virtual Motherboard',
        'sys.mb_model': 'Motherboard Model', 'sys.cpu_label': 'CPU Label', 'sys.disk': 'Disk',
        'sys.bios_ver': 'BIOS Version', 'sys.bios_mode': 'BIOS Mode',
        'sys.sec_api': 'Supported Web APIs',
        'sys.webgpu': 'WebGPU', 'sys.wasm': 'WebAssembly', 'sys.sw': 'Service Worker (PWA)',
        'sys.clipboard': 'Clipboard API', 'sys.bt_usb_serial': 'Bluetooth / USB / Serial',
        'sys.hid_midi': 'HID / MIDI', 'sys.fsaccess': 'File System Access',
        'sys.notif_perm': 'Notification Permission', 'sys.fullscreen_pointer': 'Fullscreen / Pointer Lock',

        'cpu.sec_params': 'Processor Parameters', 'cpu.cores': 'Logical Core Count',
        'cpu.label2': 'CPU Label', 'cpu.vcore': 'CPU Core Voltage',
        'cpu.spark_live': 'CPU Speed (GHz) — live',

        'mem.subtitle': 'Memory configuration', 'mem.sec_browser': 'Browser Estimate',
        'mem.devmem_supported': '~{n} GB (approximate, upper bound)', 'mem.devmem_unsupported': 'Not supported in this browser',
        'mem.sec_virtual': 'BerkeOS Virtual Memory', 'mem.total': 'Total Memory', 'mem.type': 'Memory Type',
        'mem.speed': 'Speed', 'mem.channel': 'Channel Mode', 'mem.channel_dual': 'Dual Channel',
        'mem.timings': 'Timings (CL-tRCD-tRP-tRAS)', 'mem.sec_usage': 'Usage (simulated)',
        'mem.in_use': '{n}% in use',

        'sto.subtitle': 'Storage devices', 'sto.sec_quota': 'Browser Storage Space (Storage API)',
        'sto.used': 'Used (this site)', 'sto.quota': 'Estimated Quota',
        'sto.used_pct': '{n}% in use (includes IndexedDB + localStorage)',
        'sto.unsupported': 'navigator.storage.estimate() is not supported in this environment',
        'sto.status': 'Status', 'sto.sec_disk': 'BerkeOS Virtual Disk', 'sto.model': 'Model',
        'sto.interface': 'Interface', 'sto.capacity': 'Capacity', 'sto.partition': 'System Partition',

        'gpu.subtitle': 'Graphics card — real reading via WebGL/WebGPU',
        'gpu.sec_webgl': 'GPU Info (WebGL)', 'gpu.renderer': 'Renderer', 'gpu.vendor': 'Vendor',
        'gpu.webglver': 'WebGL Version', 'gpu.shaderver': 'Shading Language Version',
        'gpu.maxtex': 'Max. Texture Size', 'gpu.maxvp': 'Max. Viewport', 'gpu.extcount': 'Supported Extension Count',
        'gpu.sec_webgpu': 'WebGPU', 'gpu.arch': 'Architecture', 'gpu.device': 'Device',
        'gpu.unsupported': 'Not supported / disabled',

        'disp.subtitle': 'Screen and window geometry', 'disp.sec': 'Screen',
        'disp.res': 'Resolution', 'disp.avail': 'Available Area', 'disp.innersize': 'Inner Window Size',
        'disp.dpr': 'Pixel Ratio (DPR)', 'disp.colordepth': 'Color Depth', 'disp.colorgamut': 'Color Gamut',
        'disp.calc': 'Calculating...', 'disp.orientation': 'Orientation',
        'disp.multi': 'Multi-Monitor (isExtended)', 'disp.yes2': 'Yes', 'disp.no_unknown': 'No / Unknown',

        'sen.subtitle': 'Motion, light and location sensors (permission may be required)',
        'sen.sec_support': 'Sensor Support', 'sen.orient': 'DeviceOrientation (gyroscope)',
        'sen.motion': 'DeviceMotion (accelerometer)', 'sen.ambient': 'Ambient Light Sensor',
        'sen.mag': 'Magnetometer', 'sen.gyro': 'Gyroscope API', 'sen.accel': 'Accelerometer API',
        'sen.orientlock': 'Screen Orientation Lock', 'sen.vibrate': 'Vibration (vibrate)',
        'sen.sec_live': 'Live Sensor Data', 'sen.btn_perm': '🔓 Request / Start Sensor Permission',
        'sen.btn_vibrate': '📳 Test Vibration',
        'sen.alpha': 'alpha (compass)', 'sen.beta': 'beta (front-back tilt)', 'sen.gamma': 'gamma (side tilt)',
        'sen.acc': 'acceleration X/Y/Z', 'sen.sec_media': 'Media Devices (MediaDevices)',
        'sen.btn_media': '🎥 Grant Permission to See Device Names', 'sen.no_media': 'No media devices found.',

        'net.subtitle': 'Network interface — Network Information API', 'net.sec_conn': 'Connection',
        'net.efftype': 'Connection Type (effectiveType)', 'net.downlink': 'Download Speed (downlink)',
        'net.rtt': 'Latency (rtt)', 'net.savedata': 'Data Saver Mode', 'net.type': 'Type',
        'net.unsupported': 'Network Information API is not supported in this browser (common in Safari/Firefox)',
        'net.sec_general': 'General Status', 'net.online_status': 'Online Status',
        'net.onboard': 'Onboard Network Card',

        'pow.subtitle': 'Power management — Battery Status API', 'pow.sec_battery': 'Battery / UPS',
        'pow.charge_level': 'Charge Level', 'pow.charge_status': 'Charging Status',
        'pow.charging': 'Charging', 'pow.not_charging': 'Not Charging',
        'pow.charge_time': 'Charge Time (estimated)', 'pow.discharge_time': 'Discharge Time (estimated)', 'pow.min': 'min',
        'pow.unsupported': 'This device/browser does not provide the Battery Status API (usually restricted on desktop Chrome)',
        'pow.sec_mode': 'Power Mode (BerkeOS setting)', 'pow.btn_wakelock': '🔆 Wake Lock Test (keep screen awake)',
        'pow.wakelock_label': 'Wake Lock API:', 'pow.supported': 'SUPPORTED', 'pow.unsupported2': 'NOT SUPPORTED',

        'id.subtitle': 'Browser fingerprint — hashes computed in real time',
        'id.sec_hash': 'Fingerprint Hashes', 'id.canvas': 'Canvas Fingerprint', 'id.webgl': 'WebGL Fingerprint',
        'id.audio': 'Audio Fingerprint', 'id.math': 'Math Precision', 'id.clockskew': 'Clock Skew',
        'id.sec_other': 'Other Identity Traces', 'id.fontcount': 'Installed Font Count (measured)',
        'id.tested': '{n} / 14 tested', 'id.fontsfound': 'Detected Fonts',
        'id.kbguess': 'Keyboard Layout Guess', 'id.colorgamut': 'Screen Color Gamut', 'id.cookies': 'Cookies',
        'id.dnt': 'Do Not Track', 'id.requested': 'Requested', 'id.notspecified': 'Not specified',
        'id.webdriver': 'WebDriver (automation)', 'id.pdfviewer': 'PDF Viewer',
        'id.has': 'Yes', 'id.none': 'No', 'id.kb_tr': 'QWERTY (TR-Q likely)', 'id.kb_us': 'QWERTY (US/UK likely)',

        'fan.subtitle': 'Virtual cooling system', 'fan.label': 'System Fan', 'fan.sec_temps': 'Temperatures',
        'fan.cputemp': 'CPU Temperature', 'fan.mbtemp': 'Motherboard Temperature',
        'fan.spark_rpm': 'Fan RPM — live', 'fan.spark_temp': 'CPU Temp (°C) — live',

        'fm.status': 'Status', 'fm.unavailable': 'The file system could not be loaded in this browser session (IndexedDB may be blocked).',
        'fm.header_desc': 'Direct BIOS/root-level access to the BerkeOS virtual file system — independent of OS permissions.',
        'fm.root': '💾 Root', 'fm.up': '⬆️ Up', 'fm.newfolder': '📁+ New Folder', 'fm.newfile': '📄+ New File',
        'fm.delete_selected': '🗑️ Permanently Delete Selected ({n})', 'fm.empty': 'This folder is empty.', 'fm.items': '{n} items',
        'fm.sec_location': 'Location and Actions', 'fm.sec_content': 'Content ({n})',
        'fm.modal_newfolder': '📁 New Folder', 'fm.modal_newfile': '📄 New File',
        'fm.placeholder_folder': 'Folder name...', 'fm.placeholder_filename': 'file-name.txt',
        'fm.placeholder_content': 'File content (optional)...', 'fm.create': '✅ Create',
        'fm.modal_delete': '🗑️ Permanent Delete Confirmation',
        'fm.delete_confirm_html': '<b>{n}</b> item(s) will be <b style="color:var(--red-bright);">PERMANENTLY</b> deleted (not moved to Recycle Bin — BIOS-level deletion cannot be undone).',
        'fm.cancel': 'Cancel', 'fm.delete_permanent': '🗑️ Delete Permanently',
        'fm.binary_notice': 'This file is in a binary format — it cannot be edited as text inside the BIOS.',
        'fm.save': '💾 Save',

        'rst.subtitle': 'FULL BIOS-level factory reset — not just files, everything.',
        'rst.what_title': '⚠️ What Does This Do?',
        'rst.li1': 'All files, folders and the Recycle Bin are <b style="color:var(--text);">permanently</b> deleted',
        'rst.li2': 'All users, themes, wallpapers and window positions are deleted',
        'rst.li3': 'All system settings (including language, power mode, API keys, alarms, BIOS settings) are deleted',
        'rst.li4': 'The "BerkeOS installed" record is deleted → the <b style="color:var(--red-bright);">first-time setup wizard</b> starts fresh on next boot',
        'rst.warn': 'This action CANNOT BE UNDONE. Make sure you have backed up any important files before continuing.',
        'rst.confirm_title': 'Confirmation',
        'rst.ack_label': 'I understand this will completely reset BerkeOS as if reinstalled from scratch, and that this CANNOT BE UNDONE.',
        'rst.reset_now': '💥 Reset Everything Now', 'rst.final_title': '💥 Final Confirmation',
        'rst.final_p': 'Type <b style="color:var(--red-bright);">{word}</b> below to continue.',
        'rst.confirm_word': 'RESET',
        'rst.reset_and_reinstall': '💥 Reset and Reinstall', 'rst.resetting': '💥 Resetting, please wait...',

        'help.subtitle': 'Shortcuts and information', 'help.sec_shortcuts': 'Keyboard Shortcuts',
        'help.f7': 'Switch EZ Mode / Advanced Mode', 'help.f10': 'Save settings and boot to the BerkeOS desktop',
        'help.f12': 'Show status report (summary)', 'help.esc': 'Close open window',
        'help.sec_tags': 'What Do the REAL / SIM Tags Mean?',
        'help.tags_desc': 'Every value tagged {real} is REAL data read right now from this browser\'s actual APIs. Values tagged {sim} are SIMULATION values generated by BerkeOS to look realistic, because HTML/JS has no access to physical motherboard/CPU/disk information (e.g. motherboard model, VCore, fan RPM).',
        'help.sec_about': 'About', 'help.theme': 'MSI Click BIOS 5 (adapted)',

        'search.title': '🔍 Search', 'search.placeholder': 'Search categories... (e.g. CPU, battery, screen)',
        'search.no_results': 'No results.',

        'status.title': '📷 Status Report (F12)', 'status.datetime': 'Date/Time', 'status.core': 'Core',
        'status.cputemp': 'CPU Temperature', 'status.fan': 'Fan', 'status.browser': 'Browser', 'status.os': 'OS',
        'status.screen': 'Screen', 'status.mode': 'Mode', 'status.biosver': 'BIOS Version',

        'notice.title': 'BerkeOS BIOS',
        'notice.sensor_denied': 'Sensor permission denied.',
        'notice.sensor_started': 'Sensor listeners started. Move the device.',
        'notice.sensor_error': 'Could not get sensor permission: {msg}',
        'notice.vibrate_triggered': 'Vibration triggered (you\'ll feel it if supported).',
        'notice.vibrate_unsupported': 'This device/browser does not support vibration.',
        'notice.media_granted': 'Permission granted — device names updated.',
        'notice.media_denied': 'Permission denied: {msg}',
        'notice.wakelock_unsupported': 'Wake Lock API is not supported.',
        'notice.wakelock_released': 'Wake Lock released.',
        'notice.wakelock_active': 'ACTIVE — screen is being kept awake',
        'notice.wakelock_error': 'Could not acquire Wake Lock: {msg}',

        'boot.firmware_init': 'Starting BerkeOS UEFI Firmware {ver}...',
        'boot.microcode': 'CPU microcode loaded.', 'boot.mb': 'Motherboard: {mb}',
        'boot.browser_reading': 'Reading browser / operating system info...',
        'boot.browser_ok': 'Browser: {b} {v} — OS: {os}',
        'boot.screen_ok': 'Screen: {w}x{h} @ {dpr}x DPR',
        'boot.hw_query': 'Querying CPU / GPU / memory hardware (WebGL, WebGPU, Storage API)...',
        'boot.hw_ok': 'Logical cores: {cores} — GPU: {gpu}',
        'boot.battery_scan': 'Scanning battery unit (Battery Status API)...',
        'boot.battery_found': 'Battery detected — {pct}%', 'boot.battery_unsupported': 'Battery API is not supported in this browser',
        'boot.net_ok': 'Network interface: {net} — Time zone: {tz}', 'boot.net_standard': 'Standard',
        'boot.sensors_checked': 'Sensor controllers checked (gyroscope / accelerometer / light).',
        'boot.media_listing': 'Listing media devices (MediaDevices API)...',
        'boot.media_found': '{n} media device(s) found.',
        'boot.fingerprint_calc': 'Computing hardware fingerprint (Canvas/WebGL/Audio hash)...',
        'boot.fingerprint_done': 'Fingerprint computed.', 'boot.ready': 'BerkeOS UEFI bootloader ready.',
        'boot.vfs_load_error': 'BIOS: VirtualFS could not be loaded',
    },

    de: {
    'fav.toggle': 'Favorit hinzufügen / entfernen',
    'fav.empty': 'Noch keine Favoriten. Klicke auf den Stern im Seitenkopf.',
    'pow.sec_erp': 'ErP / Standby-Leistung',
    'pow.erp_state': 'ErP Ready',
    'pow.erp_s5': 'S5-Standby-Leistung',
    'pow.root_copy': 'Passwort kopieren',
    'pow.root_copied': 'Kopiert.',
    'sto.sata_mode': 'SATA-Modus',
    'sys.tpm': 'TPM',
    'sys.fastboot': 'Fast Boot',
    'pow.sec_root': '🔑 Terminal-Root-Zugriff',
    'pow.root_desc': 'Dieses Passwort wurde einmalig bei der BerkeOS-Einrichtung zufällig erzeugt und ist nur hier im BIOS-Bildschirm sichtbar. Verwende es mit "root [Passwort]" im Terminal oder um BerkeAI in den Root-Modus zu versetzen.',
    'pow.root_password': 'Root-Passwort',
    'pow.root_reset': '🔄 Neues Passwort erzeugen',
    'pow.root_reset_confirm': 'Neues Root-Passwort erzeugen? Das alte funktioniert dann nicht mehr.',
        'cat.system': 'Systemstatus', 'cat.cpu': 'CPU', 'cat.memory': 'Speicher', 'cat.storage': 'Speicherlaufwerk',
        'cat.graphics': 'Grafik', 'cat.display': 'Anzeige', 'cat.sensors': 'Sensoren', 'cat.network': 'Netzwerk',
        'cat.power': 'Energie', 'cat.identity': 'Browser-Identität', 'cat.fan': 'Lüfterinfo',
        'cat.filemgr': 'Dateiverwaltung (Root)', 'cat.reset': 'Werksreset', 'cat.help': 'Hilfe',

        'mode.ez': 'EZ-Modus', 'mode.advanced': 'Advanced-Modus',
        'mode.advanced_f7': 'Advanced (F7)', 'mode.ez_f7': 'EZ-Modus (F7)',
        'topbar.f12_title': 'F12 - Screenshot / Statusbericht',
        'topbar.search_title': 'Suchen',
        'topbar.lang_title': 'Sprache',
        'topbar.close_title': 'X / F10 - Speichern und zu BerkeOS starten',
        'topbar.mode_toggle_title': 'F7 - Wechsel Advanced / EZ-Modus',
        'boot.hint': 'F10 / X → zu BerkeOS starten &nbsp;•&nbsp; F7 → Advanced/EZ',
        'boot.priority_label': 'Boot-Priorität',
        'boot.priority_hint': '(ziehen / klicken)',

        'common.yes': 'JA', 'common.no': 'NEIN', 'common.unknown': 'Unbekannt',
        'common.on': 'Ein', 'common.off': 'Aus', 'common.active': 'Aktiv',
        'common.label_hidden': '(Name verborgen — Berechtigung erforderlich)',
        'common.detected': 'ERKANNT', 'common.clean': 'Sauber',

        'sys.subtitle': 'Überblick — echte Browserumgebung und virtuelle BerkeOS-Hardware',
        'sys.sec_os': 'Betriebssystem / Browser',
        'sys.os_detected': 'Erkanntes OS', 'sys.browser': 'Browser', 'sys.platform': 'Plattform',
        'sys.langs': 'Sprache(n)', 'sys.timezone': 'Zeitzone', 'sys.online': 'Online',
        'sys.online_yes': 'Verbunden', 'sys.online_no': 'Offline',
        'sys.bot_detect': 'Bot-Erkennung (webdriver)',
        'sys.sec_mb': 'Virtuelles BerkeOS-Mainboard',
        'sys.mb_model': 'Mainboard-Modell', 'sys.cpu_label': 'CPU-Bezeichnung', 'sys.disk': 'Datenträger',
        'sys.bios_ver': 'BIOS-Version', 'sys.bios_mode': 'BIOS-Modus',
        'sys.sec_api': 'Unterstützte Web-APIs',
        'sys.webgpu': 'WebGPU', 'sys.wasm': 'WebAssembly', 'sys.sw': 'Service Worker (PWA)',
        'sys.clipboard': 'Clipboard API', 'sys.bt_usb_serial': 'Bluetooth / USB / Seriell',
        'sys.hid_midi': 'HID / MIDI', 'sys.fsaccess': 'File System Access',
        'sys.notif_perm': 'Benachrichtigungsberechtigung', 'sys.fullscreen_pointer': 'Vollbild / Pointer Lock',

        'cpu.sec_params': 'Prozessorparameter', 'cpu.cores': 'Anzahl logischer Kerne',
        'cpu.label2': 'CPU-Bezeichnung', 'cpu.vcore': 'CPU Core Voltage',
        'cpu.spark_live': 'CPU-Takt (GHz) — live',

        'mem.subtitle': 'Speicherkonfiguration', 'mem.sec_browser': 'Browser-Schätzung',
        'mem.devmem_supported': '~{n} GB (ungefähr, Obergrenze)', 'mem.devmem_unsupported': 'In diesem Browser nicht unterstützt',
        'mem.sec_virtual': 'Virtueller BerkeOS-Speicher', 'mem.total': 'Gesamtspeicher', 'mem.type': 'Speichertyp',
        'mem.speed': 'Geschwindigkeit', 'mem.channel': 'Kanalmodus', 'mem.channel_dual': 'Dual Channel',
        'mem.timings': 'Timings (CL-tRCD-tRP-tRAS)', 'mem.sec_usage': 'Auslastung (simuliert)',
        'mem.in_use': '{n}% belegt',

        'sto.subtitle': 'Speichergeräte', 'sto.sec_quota': 'Browser-Speicherplatz (Storage API)',
        'sto.used': 'Belegt (diese Seite)', 'sto.quota': 'Geschätztes Kontingent',
        'sto.used_pct': '{n}% belegt (inkl. IndexedDB + localStorage)',
        'sto.unsupported': 'navigator.storage.estimate() wird in dieser Umgebung nicht unterstützt',
        'sto.status': 'Status', 'sto.sec_disk': 'Virtuelles BerkeOS-Laufwerk', 'sto.model': 'Modell',
        'sto.interface': 'Schnittstelle', 'sto.capacity': 'Kapazität', 'sto.partition': 'Systempartition',

        'gpu.subtitle': 'Grafikkarte — echtes Auslesen über WebGL/WebGPU',
        'gpu.sec_webgl': 'GPU-Info (WebGL)', 'gpu.renderer': 'Renderer', 'gpu.vendor': 'Hersteller',
        'gpu.webglver': 'WebGL-Version', 'gpu.shaderver': 'Shading-Language-Version',
        'gpu.maxtex': 'Max. Texturgröße', 'gpu.maxvp': 'Max. Viewport', 'gpu.extcount': 'Anzahl unterstützter Erweiterungen',
        'gpu.sec_webgpu': 'WebGPU', 'gpu.arch': 'Architektur', 'gpu.device': 'Gerät',
        'gpu.unsupported': 'Nicht unterstützt / deaktiviert',

        'disp.subtitle': 'Bildschirm- und Fenstergeometrie', 'disp.sec': 'Bildschirm',
        'disp.res': 'Auflösung', 'disp.avail': 'Verfügbarer Bereich', 'disp.innersize': 'Innere Fenstergröße',
        'disp.dpr': 'Pixelverhältnis (DPR)', 'disp.colordepth': 'Farbtiefe', 'disp.colorgamut': 'Farbraum',
        'disp.calc': 'Wird berechnet...', 'disp.orientation': 'Ausrichtung',
        'disp.multi': 'Mehrere Monitore (isExtended)', 'disp.yes2': 'Ja', 'disp.no_unknown': 'Nein / Unbekannt',

        'sen.subtitle': 'Bewegungs-, Licht- und Standortsensoren (Berechtigung ggf. erforderlich)',
        'sen.sec_support': 'Sensorunterstützung', 'sen.orient': 'DeviceOrientation (Gyroskop)',
        'sen.motion': 'DeviceMotion (Beschleunigungssensor)', 'sen.ambient': 'Umgebungslichtsensor',
        'sen.mag': 'Magnetometer', 'sen.gyro': 'Gyroscope API', 'sen.accel': 'Accelerometer API',
        'sen.orientlock': 'Bildschirmausrichtungssperre', 'sen.vibrate': 'Vibration (vibrate)',
        'sen.sec_live': 'Live-Sensordaten', 'sen.btn_perm': '🔓 Sensorberechtigung anfordern / starten',
        'sen.btn_vibrate': '📳 Vibration testen',
        'sen.alpha': 'alpha (Kompass)', 'sen.beta': 'beta (Vor-/Rückneigung)', 'sen.gamma': 'gamma (Seitenneigung)',
        'sen.acc': 'Beschleunigung X/Y/Z', 'sen.sec_media': 'Mediengeräte (MediaDevices)',
        'sen.btn_media': '🎥 Berechtigung für Gerätenamen erteilen', 'sen.no_media': 'Keine Mediengeräte gefunden.',

        'net.subtitle': 'Netzwerkschnittstelle — Network Information API', 'net.sec_conn': 'Verbindung',
        'net.efftype': 'Verbindungstyp (effectiveType)', 'net.downlink': 'Downloadgeschwindigkeit (downlink)',
        'net.rtt': 'Latenz (rtt)', 'net.savedata': 'Datensparmodus', 'net.type': 'Typ',
        'net.unsupported': 'Die Network Information API wird in diesem Browser nicht unterstützt (häufig bei Safari/Firefox)',
        'net.sec_general': 'Allgemeiner Status', 'net.online_status': 'Online-Status',
        'net.onboard': 'Onboard-Netzwerkkarte',

        'pow.subtitle': 'Energieverwaltung — Battery Status API', 'pow.sec_battery': 'Akku / USV',
        'pow.charge_level': 'Ladestand', 'pow.charge_status': 'Ladestatus',
        'pow.charging': 'Wird geladen', 'pow.not_charging': 'Wird nicht geladen',
        'pow.charge_time': 'Ladezeit (geschätzt)', 'pow.discharge_time': 'Entladezeit (geschätzt)', 'pow.min': 'Min',
        'pow.unsupported': 'Dieses Gerät/dieser Browser bietet die Battery Status API nicht (auf Desktop-Chrome meist eingeschränkt)',
        'pow.sec_mode': 'Energiemodus (BerkeOS-Einstellung)', 'pow.btn_wakelock': '🔆 Wake-Lock-Test (Bildschirm wach halten)',
        'pow.wakelock_label': 'Wake Lock API:', 'pow.supported': 'UNTERSTÜTZT', 'pow.unsupported2': 'NICHT UNTERSTÜTZT',

        'id.subtitle': 'Browser-Fingerabdruck — in Echtzeit berechnete Hashes',
        'id.sec_hash': 'Fingerabdruck-Hashes', 'id.canvas': 'Canvas Fingerprint', 'id.webgl': 'WebGL Fingerprint',
        'id.audio': 'Audio Fingerprint', 'id.math': 'Mathematische Präzision', 'id.clockskew': 'Uhrabweichung (Clock Skew)',
        'id.sec_other': 'Weitere Identitätsspuren', 'id.fontcount': 'Anzahl installierter Schriftarten (gemessen)',
        'id.tested': '{n} / 14 getestet', 'id.fontsfound': 'Erkannte Schriftarten',
        'id.kbguess': 'Vermutetes Tastaturlayout', 'id.colorgamut': 'Bildschirm-Farbraum', 'id.cookies': 'Cookies',
        'id.dnt': 'Do Not Track', 'id.requested': 'Angefordert', 'id.notspecified': 'Nicht angegeben',
        'id.webdriver': 'WebDriver (Automatisierung)', 'id.pdfviewer': 'PDF-Betrachter',
        'id.has': 'Ja', 'id.none': 'Nein', 'id.kb_tr': 'QWERTY (vermutlich TR-Q)', 'id.kb_us': 'QWERTY (vermutlich US/UK)',

        'fan.subtitle': 'Virtuelles Kühlsystem', 'fan.label': 'Systemlüfter', 'fan.sec_temps': 'Temperaturen',
        'fan.cputemp': 'CPU-Temperatur', 'fan.mbtemp': 'Mainboard-Temperatur',
        'fan.spark_rpm': 'Lüfter-RPM — live', 'fan.spark_temp': 'CPU-Temp. (°C) — live',

        'fm.status': 'Status', 'fm.unavailable': 'Das Dateisystem konnte in dieser Browsersitzung nicht geladen werden (IndexedDB evtl. blockiert).',
        'fm.header_desc': 'Direkter Zugriff auf das virtuelle BerkeOS-Dateisystem auf BIOS-/Root-Ebene — unabhängig von OS-Berechtigungen.',
        'fm.root': '💾 Stammverzeichnis', 'fm.up': '⬆️ Nach oben', 'fm.newfolder': '📁+ Neuer Ordner', 'fm.newfile': '📄+ Neue Datei',
        'fm.delete_selected': '🗑️ Auswahl endgültig löschen ({n})', 'fm.empty': 'Dieser Ordner ist leer.', 'fm.items': '{n} Objekte',
        'fm.sec_location': 'Ort und Aktionen', 'fm.sec_content': 'Inhalt ({n})',
        'fm.modal_newfolder': '📁 Neuer Ordner', 'fm.modal_newfile': '📄 Neue Datei',
        'fm.placeholder_folder': 'Ordnername...', 'fm.placeholder_filename': 'dateiname.txt',
        'fm.placeholder_content': 'Dateiinhalt (optional)...', 'fm.create': '✅ Erstellen',
        'fm.modal_delete': '🗑️ Bestätigung: Endgültig löschen',
        'fm.delete_confirm_html': '<b>{n}</b> Objekt(e) werden <b style="color:var(--red-bright);">ENDGÜLTIG</b> gelöscht (nicht in den Papierkorb verschoben — Löschen auf BIOS-Ebene ist unwiderruflich).',
        'fm.cancel': 'Abbrechen', 'fm.delete_permanent': '🗑️ Endgültig löschen',
        'fm.binary_notice': 'Diese Datei liegt in einem Binärformat vor — sie kann im BIOS nicht als Text bearbeitet werden.',
        'fm.save': '💾 Speichern',

        'rst.subtitle': 'VOLLSTÄNDIGER Werksreset auf BIOS-Ebene — nicht nur Dateien, alles.',
        'rst.what_title': '⚠️ Was bewirkt dieser Vorgang?',
        'rst.li1': 'Alle Dateien, Ordner und der Papierkorb werden <b style="color:var(--text);">endgültig</b> gelöscht',
        'rst.li2': 'Alle Benutzer, Themes, Hintergrundbilder und Fensterpositionen werden gelöscht',
        'rst.li3': 'Alle Systemeinstellungen (inkl. Sprache, Energiemodus, API-Schlüssel, Alarme, BIOS-Einstellungen) werden gelöscht',
        'rst.li4': 'Der Eintrag "BerkeOS installiert" wird gelöscht → beim nächsten Start beginnt der <b style="color:var(--red-bright);">Ersteinrichtungsassistent</b> von vorn',
        'rst.warn': 'Dieser Vorgang kann NICHT RÜCKGÄNGIG gemacht werden. Stelle sicher, dass du wichtige Dateien gesichert hast, bevor du fortfährst.',
        'rst.confirm_title': 'Bestätigung',
        'rst.ack_label': 'Mir ist bewusst, dass BerkeOS dadurch vollständig zurückgesetzt wird, als wäre es neu installiert worden, und dass dies NICHT RÜCKGÄNGIG gemacht werden kann.',
        'rst.reset_now': '💥 Jetzt vollständig zurücksetzen', 'rst.final_title': '💥 Letzte Bestätigung',
        'rst.final_p': 'Gib unten <b style="color:var(--red-bright);">{word}</b> ein, um fortzufahren.',
        'rst.confirm_word': 'RESET',
        'rst.reset_and_reinstall': '💥 Zurücksetzen und neu installieren', 'rst.resetting': '💥 Wird zurückgesetzt, bitte warten...',

        'help.subtitle': 'Tastenkombinationen und Informationen', 'help.sec_shortcuts': 'Tastenkombinationen',
        'help.f7': 'Wechsel zwischen EZ-Modus / Advanced-Modus', 'help.f10': 'Einstellungen speichern und zum BerkeOS-Desktop starten',
        'help.f12': 'Statusbericht (Zusammenfassung) anzeigen', 'help.esc': 'Offenes Fenster schließen',
        'help.sec_tags': 'Was bedeuten die Kennzeichnungen REAL / SIM?',
        'help.tags_desc': 'Jeder mit {real} gekennzeichnete Wert ist ECHT — gerade eben aus den tatsächlichen APIs dieses Browsers ausgelesen. Mit {sim} gekennzeichnete Werte sind SIMULATIONSWERTE, die BerkeOS erzeugt, damit sie realistisch wirken, da HTML/JS keinen Zugriff auf physische Mainboard-/CPU-/Datenträgerinformationen hat (z. B. Mainboard-Modell, VCore, Lüfter-RPM).',
        'help.sec_about': 'Über', 'help.theme': 'MSI Click BIOS 5 (angepasst)',

        'search.title': '🔍 Suchen', 'search.placeholder': 'Kategorie suchen... (z. B. CPU, Akku, Bildschirm)',
        'search.no_results': 'Keine Ergebnisse.',

        'status.title': '📷 Statusbericht (F12)', 'status.datetime': 'Datum/Uhrzeit', 'status.core': 'Kern',
        'status.cputemp': 'CPU-Temperatur', 'status.fan': 'Lüfter', 'status.browser': 'Browser', 'status.os': 'OS',
        'status.screen': 'Bildschirm', 'status.mode': 'Modus', 'status.biosver': 'BIOS-Version',

        'notice.title': 'BerkeOS BIOS',
        'notice.sensor_denied': 'Sensorberechtigung abgelehnt.',
        'notice.sensor_started': 'Sensor-Listener gestartet. Bewege das Gerät.',
        'notice.sensor_error': 'Sensorberechtigung konnte nicht erteilt werden: {msg}',
        'notice.vibrate_triggered': 'Vibration ausgelöst (spürbar, falls unterstützt).',
        'notice.vibrate_unsupported': 'Dieses Gerät/dieser Browser unterstützt keine Vibration.',
        'notice.media_granted': 'Berechtigung erteilt — Gerätenamen aktualisiert.',
        'notice.media_denied': 'Berechtigung verweigert: {msg}',
        'notice.wakelock_unsupported': 'Wake Lock API wird nicht unterstützt.',
        'notice.wakelock_released': 'Wake Lock freigegeben.',
        'notice.wakelock_active': 'AKTIV — Bildschirm wird wach gehalten',
        'notice.wakelock_error': 'Wake Lock konnte nicht erhalten werden: {msg}',

        'boot.firmware_init': 'BerkeOS UEFI Firmware {ver} wird gestartet...',
        'boot.microcode': 'CPU-Mikrocode geladen.', 'boot.mb': 'Mainboard: {mb}',
        'boot.browser_reading': 'Browser-/Betriebssysteminformationen werden gelesen...',
        'boot.browser_ok': 'Browser: {b} {v} — OS: {os}',
        'boot.screen_ok': 'Bildschirm: {w}x{h} @ {dpr}x DPR',
        'boot.hw_query': 'CPU-/GPU-/Speicherhardware wird abgefragt (WebGL, WebGPU, Storage API)...',
        'boot.hw_ok': 'Logische Kerne: {cores} — GPU: {gpu}',
        'boot.battery_scan': 'Akkueinheit wird gescannt (Battery Status API)...',
        'boot.battery_found': 'Akku erkannt — {pct}%', 'boot.battery_unsupported': 'Battery API wird in diesem Browser nicht unterstützt',
        'boot.net_ok': 'Netzwerkschnittstelle: {net} — Zeitzone: {tz}', 'boot.net_standard': 'Standard',
        'boot.sensors_checked': 'Sensor-Controller geprüft (Gyroskop / Beschleunigungssensor / Licht).',
        'boot.media_listing': 'Mediengeräte werden aufgelistet (MediaDevices API)...',
        'boot.media_found': '{n} Mediengerät(e) gefunden.',
        'boot.fingerprint_calc': 'Hardware-Fingerabdruck wird berechnet (Canvas/WebGL/Audio-Hash)...',
        'boot.fingerprint_done': 'Fingerabdruck berechnet.', 'boot.ready': 'BerkeOS UEFI-Bootloader bereit.',
        'boot.vfs_load_error': 'BIOS: VirtualFS konnte nicht geladen werden',
    },

    fr: {
    'fav.toggle': 'Ajouter / retirer des favoris',
    'fav.empty': 'Aucun favori. Cliquez sur l\'étoile dans l\'en-tête d\'une page.',
    'pow.sec_erp': 'ErP / Veille',
    'pow.erp_state': 'ErP Ready',
    'pow.erp_s5': 'Puissance en veille S5',
    'pow.root_copy': 'Copier le mot de passe',
    'pow.root_copied': 'Copié.',
    'sto.sata_mode': 'Mode SATA',
    'sys.tpm': 'TPM',
    'sys.fastboot': 'Fast Boot',
    'pow.sec_root': '🔑 Accès Root du terminal',
    'pow.root_desc': 'Ce mot de passe a ete genere aleatoirement une seule fois lors de l\'installation de BerkeOS et n\'est visible qu\'ici, dans l\'ecran du BIOS. Utilisez-le avec "root [mot de passe]" dans le terminal ou pour passer BerkeAI en mode root.',
    'pow.root_password': 'Mot de passe root',
    'pow.root_reset': '🔄 Generer un nouveau mot de passe',
    'pow.root_reset_confirm': 'Generer un nouveau mot de passe root ? L\'ancien cessera de fonctionner.',
        'cat.system': 'État du système', 'cat.cpu': 'CPU', 'cat.memory': 'Mémoire', 'cat.storage': 'Stockage',
        'cat.graphics': 'Graphismes', 'cat.display': 'Affichage', 'cat.sensors': 'Capteurs', 'cat.network': 'Réseau',
        'cat.power': 'Alimentation', 'cat.identity': 'Identité du navigateur', 'cat.fan': 'Infos ventilateur',
        'cat.filemgr': 'Gestionnaire de fichiers (Root)', 'cat.reset': 'Réinitialisation d\'usine', 'cat.help': 'Aide',

        'mode.ez': 'Mode EZ', 'mode.advanced': 'Mode Avancé',
        'mode.advanced_f7': 'Avancé (F7)', 'mode.ez_f7': 'Mode EZ (F7)',
        'topbar.f12_title': 'F12 - Capture d\'écran / rapport d\'état',
        'topbar.search_title': 'Rechercher',
        'topbar.lang_title': 'Langue',
        'topbar.close_title': 'X / F10 - Enregistrer et démarrer BerkeOS',
        'topbar.mode_toggle_title': 'F7 - Basculer Avancé / Mode EZ',
        'boot.hint': 'F10 / X → démarrer BerkeOS &nbsp;•&nbsp; F7 → Avancé/EZ',
        'boot.priority_label': 'Priorité de démarrage',
        'boot.priority_hint': '(glisser / cliquer)',

        'common.yes': 'OUI', 'common.no': 'NON', 'common.unknown': 'Inconnu',
        'common.on': 'Activé', 'common.off': 'Désactivé', 'common.active': 'Actif',
        'common.label_hidden': '(nom masqué — autorisation requise)',
        'common.detected': 'DÉTECTÉ', 'common.clean': 'Propre',

        'sys.subtitle': 'Vue d\'ensemble — environnement navigateur réel et matériel virtuel BerkeOS',
        'sys.sec_os': 'Système d\'exploitation / Navigateur',
        'sys.os_detected': 'OS détecté', 'sys.browser': 'Navigateur', 'sys.platform': 'Plateforme',
        'sys.langs': 'Langue(s)', 'sys.timezone': 'Fuseau horaire', 'sys.online': 'En ligne',
        'sys.online_yes': 'Connecté', 'sys.online_no': 'Hors ligne',
        'sys.bot_detect': 'Détection de bot (webdriver)',
        'sys.sec_mb': 'Carte mère virtuelle BerkeOS',
        'sys.mb_model': 'Modèle de carte mère', 'sys.cpu_label': 'Désignation CPU', 'sys.disk': 'Disque',
        'sys.bios_ver': 'Version du BIOS', 'sys.bios_mode': 'Mode BIOS',
        'sys.sec_api': 'API Web prises en charge',
        'sys.webgpu': 'WebGPU', 'sys.wasm': 'WebAssembly', 'sys.sw': 'Service Worker (PWA)',
        'sys.clipboard': 'Clipboard API', 'sys.bt_usb_serial': 'Bluetooth / USB / Série',
        'sys.hid_midi': 'HID / MIDI', 'sys.fsaccess': 'File System Access',
        'sys.notif_perm': 'Autorisation de notification', 'sys.fullscreen_pointer': 'Plein écran / Pointer Lock',

        'cpu.sec_params': 'Paramètres du processeur', 'cpu.cores': 'Nombre de cœurs logiques',
        'cpu.label2': 'Désignation CPU', 'cpu.vcore': 'CPU Core Voltage',
        'cpu.spark_live': 'Fréquence CPU (GHz) — en direct',

        'mem.subtitle': 'Configuration mémoire', 'mem.sec_browser': 'Estimation du navigateur',
        'mem.devmem_supported': '~{n} Go (approximatif, limite supérieure)', 'mem.devmem_unsupported': 'Non pris en charge par ce navigateur',
        'mem.sec_virtual': 'Mémoire virtuelle BerkeOS', 'mem.total': 'Mémoire totale', 'mem.type': 'Type de mémoire',
        'mem.speed': 'Vitesse', 'mem.channel': 'Mode canal', 'mem.channel_dual': 'Dual Channel',
        'mem.timings': 'Timings (CL-tRCD-tRP-tRAS)', 'mem.sec_usage': 'Utilisation (simulée)',
        'mem.in_use': '{n} % utilisé',

        'sto.subtitle': 'Périphériques de stockage', 'sto.sec_quota': 'Espace de stockage du navigateur (Storage API)',
        'sto.used': 'Utilisé (ce site)', 'sto.quota': 'Quota estimé',
        'sto.used_pct': '{n} % utilisé (IndexedDB + localStorage inclus)',
        'sto.unsupported': 'navigator.storage.estimate() n\'est pas pris en charge dans cet environnement',
        'sto.status': 'État', 'sto.sec_disk': 'Disque virtuel BerkeOS', 'sto.model': 'Modèle',
        'sto.interface': 'Interface', 'sto.capacity': 'Capacité', 'sto.partition': 'Partition système',

        'gpu.subtitle': 'Carte graphique — lecture réelle via WebGL/WebGPU',
        'gpu.sec_webgl': 'Infos GPU (WebGL)', 'gpu.renderer': 'Renderer', 'gpu.vendor': 'Fabricant',
        'gpu.webglver': 'Version WebGL', 'gpu.shaderver': 'Version du langage de shading',
        'gpu.maxtex': 'Taille de texture max.', 'gpu.maxvp': 'Viewport max.', 'gpu.extcount': 'Nombre d\'extensions prises en charge',
        'gpu.sec_webgpu': 'WebGPU', 'gpu.arch': 'Architecture', 'gpu.device': 'Périphérique',
        'gpu.unsupported': 'Non pris en charge / désactivé',

        'disp.subtitle': 'Géométrie de l\'écran et des fenêtres', 'disp.sec': 'Écran',
        'disp.res': 'Résolution', 'disp.avail': 'Zone disponible', 'disp.innersize': 'Taille intérieure de la fenêtre',
        'disp.dpr': 'Rapport de pixels (DPR)', 'disp.colordepth': 'Profondeur de couleur', 'disp.colorgamut': 'Gamme de couleurs',
        'disp.calc': 'Calcul en cours...', 'disp.orientation': 'Orientation',
        'disp.multi': 'Multi-écrans (isExtended)', 'disp.yes2': 'Oui', 'disp.no_unknown': 'Non / Inconnu',

        'sen.subtitle': 'Capteurs de mouvement, de lumière et de position (autorisation parfois requise)',
        'sen.sec_support': 'Prise en charge des capteurs', 'sen.orient': 'DeviceOrientation (gyroscope)',
        'sen.motion': 'DeviceMotion (accéléromètre)', 'sen.ambient': 'Capteur de lumière ambiante',
        'sen.mag': 'Magnétomètre', 'sen.gyro': 'Gyroscope API', 'sen.accel': 'Accelerometer API',
        'sen.orientlock': 'Verrouillage de l\'orientation de l\'écran', 'sen.vibrate': 'Vibration (vibrate)',
        'sen.sec_live': 'Données de capteurs en direct', 'sen.btn_perm': '🔓 Demander / activer l\'autorisation des capteurs',
        'sen.btn_vibrate': '📳 Tester la vibration',
        'sen.alpha': 'alpha (boussole)', 'sen.beta': 'beta (inclinaison avant-arrière)', 'sen.gamma': 'gamma (inclinaison latérale)',
        'sen.acc': 'accélération X/Y/Z', 'sen.sec_media': 'Périphériques média (MediaDevices)',
        'sen.btn_media': '🎥 Autoriser l\'affichage des noms des périphériques', 'sen.no_media': 'Aucun périphérique média trouvé.',

        'net.subtitle': 'Interface réseau — Network Information API', 'net.sec_conn': 'Connexion',
        'net.efftype': 'Type de connexion (effectiveType)', 'net.downlink': 'Vitesse de téléchargement (downlink)',
        'net.rtt': 'Latence (rtt)', 'net.savedata': 'Mode économie de données', 'net.type': 'Type',
        'net.unsupported': 'L\'API Network Information n\'est pas prise en charge par ce navigateur (fréquent sous Safari/Firefox)',
        'net.sec_general': 'État général', 'net.online_status': 'Statut de connexion',
        'net.onboard': 'Carte réseau intégrée',

        'pow.subtitle': 'Gestion de l\'alimentation — Battery Status API', 'pow.sec_battery': 'Batterie / Onduleur',
        'pow.charge_level': 'Niveau de charge', 'pow.charge_status': 'État de charge',
        'pow.charging': 'En charge', 'pow.not_charging': 'Pas en charge',
        'pow.charge_time': 'Temps de charge (estimé)', 'pow.discharge_time': 'Temps de décharge (estimé)', 'pow.min': 'min',
        'pow.unsupported': 'Cet appareil/navigateur ne propose pas la Battery Status API (généralement restreinte sur Chrome bureau)',
        'pow.sec_mode': 'Mode d\'alimentation (réglage BerkeOS)', 'pow.btn_wakelock': '🔆 Test Wake Lock (garder l\'écran allumé)',
        'pow.wakelock_label': 'Wake Lock API :', 'pow.supported': 'PRIS EN CHARGE', 'pow.unsupported2': 'NON PRIS EN CHARGE',

        'id.subtitle': 'Empreinte du navigateur — hachages calculés en temps réel',
        'id.sec_hash': 'Hachages d\'empreinte', 'id.canvas': 'Canvas Fingerprint', 'id.webgl': 'WebGL Fingerprint',
        'id.audio': 'Audio Fingerprint', 'id.math': 'Précision mathématique', 'id.clockskew': 'Décalage d\'horloge (clock skew)',
        'id.sec_other': 'Autres traces d\'identité', 'id.fontcount': 'Nombre de polices installées (mesuré)',
        'id.tested': '{n} / 14 testées', 'id.fontsfound': 'Polices détectées',
        'id.kbguess': 'Disposition clavier estimée', 'id.colorgamut': 'Gamme de couleurs de l\'écran', 'id.cookies': 'Cookies',
        'id.dnt': 'Do Not Track', 'id.requested': 'Demandé', 'id.notspecified': 'Non spécifié',
        'id.webdriver': 'WebDriver (automatisation)', 'id.pdfviewer': 'Lecteur PDF',
        'id.has': 'Oui', 'id.none': 'Non', 'id.kb_tr': 'QWERTY (probablement TR-Q)', 'id.kb_us': 'QWERTY (probablement US/UK)',

        'fan.subtitle': 'Système de refroidissement virtuel', 'fan.label': 'Ventilateur système', 'fan.sec_temps': 'Températures',
        'fan.cputemp': 'Température CPU', 'fan.mbtemp': 'Température carte mère',
        'fan.spark_rpm': 'RPM ventilateur — en direct', 'fan.spark_temp': 'Temp. CPU (°C) — en direct',

        'fm.status': 'État', 'fm.unavailable': 'Le système de fichiers n\'a pas pu être chargé dans cette session (IndexedDB est peut-être bloqué).',
        'fm.header_desc': 'Accès direct au système de fichiers virtuel BerkeOS au niveau BIOS/root — indépendant des autorisations de l\'OS.',
        'fm.root': '💾 Racine', 'fm.up': '⬆️ Monter', 'fm.newfolder': '📁+ Nouveau dossier', 'fm.newfile': '📄+ Nouveau fichier',
        'fm.delete_selected': '🗑️ Supprimer définitivement la sélection ({n})', 'fm.empty': 'Ce dossier est vide.', 'fm.items': '{n} éléments',
        'fm.sec_location': 'Emplacement et actions', 'fm.sec_content': 'Contenu ({n})',
        'fm.modal_newfolder': '📁 Nouveau dossier', 'fm.modal_newfile': '📄 Nouveau fichier',
        'fm.placeholder_folder': 'Nom du dossier...', 'fm.placeholder_filename': 'nom-fichier.txt',
        'fm.placeholder_content': 'Contenu du fichier (optionnel)...', 'fm.create': '✅ Créer',
        'fm.modal_delete': '🗑️ Confirmation de suppression définitive',
        'fm.delete_confirm_html': '<b>{n}</b> élément(s) seront <b style="color:var(--red-bright);">DÉFINITIVEMENT</b> supprimés (non déplacés vers la Corbeille — la suppression au niveau BIOS est irréversible).',
        'fm.cancel': 'Annuler', 'fm.delete_permanent': '🗑️ Supprimer définitivement',
        'fm.binary_notice': 'Ce fichier est dans un format binaire — il ne peut pas être édité comme du texte dans le BIOS.',
        'fm.save': '💾 Enregistrer',

        'rst.subtitle': 'Réinitialisation d\'usine COMPLÈTE au niveau BIOS — pas seulement les fichiers, tout.',
        'rst.what_title': '⚠️ Que fait cette opération ?',
        'rst.li1': 'Tous les fichiers, dossiers et la Corbeille sont supprimés <b style="color:var(--text);">définitivement</b>',
        'rst.li2': 'Tous les utilisateurs, thèmes, fonds d\'écran et positions de fenêtres sont supprimés',
        'rst.li3': 'Tous les réglages système (langue, mode d\'alimentation, clés API, alarmes, réglages BIOS inclus) sont supprimés',
        'rst.li4': 'L\'enregistrement « BerkeOS installé » est supprimé → au prochain démarrage, l\'<b style="color:var(--red-bright);">assistant de première configuration</b> repart de zéro',
        'rst.warn': 'Cette action est IRRÉVERSIBLE. Assurez-vous d\'avoir sauvegardé vos fichiers importants avant de continuer.',
        'rst.confirm_title': 'Confirmation',
        'rst.ack_label': 'Je comprends que cette opération réinitialisera complètement BerkeOS comme s\'il était réinstallé, et que cela est IRRÉVERSIBLE.',
        'rst.reset_now': '💥 Tout réinitialiser maintenant', 'rst.final_title': '💥 Confirmation finale',
        'rst.final_p': 'Tapez <b style="color:var(--red-bright);">{word}</b> ci-dessous pour continuer.',
        'rst.confirm_word': 'RESET',
        'rst.reset_and_reinstall': '💥 Réinitialiser et réinstaller', 'rst.resetting': '💥 Réinitialisation en cours, veuillez patienter...',

        'help.subtitle': 'Raccourcis et informations', 'help.sec_shortcuts': 'Raccourcis clavier',
        'help.f7': 'Basculer Mode EZ / Mode Avancé', 'help.f10': 'Enregistrer les réglages et démarrer le bureau BerkeOS',
        'help.f12': 'Afficher le rapport d\'état (résumé)', 'help.esc': 'Fermer la fenêtre ouverte',
        'help.sec_tags': 'Que signifient les étiquettes REAL / SIM ?',
        'help.tags_desc': 'Chaque valeur étiquetée {real} est une donnée RÉELLE, lue à l\'instant à partir des API réelles de ce navigateur. Les valeurs étiquetées {sim} sont des valeurs de SIMULATION générées par BerkeOS pour paraître réalistes, car HTML/JS n\'a pas accès aux informations physiques de la carte mère/CPU/disque (ex. modèle de carte mère, VCore, RPM du ventilateur).',
        'help.sec_about': 'À propos', 'help.theme': 'MSI Click BIOS 5 (adapté)',

        'search.title': '🔍 Rechercher', 'search.placeholder': 'Rechercher une catégorie... (ex : CPU, batterie, écran)',
        'search.no_results': 'Aucun résultat.',

        'status.title': '📷 Rapport d\'état (F12)', 'status.datetime': 'Date/Heure', 'status.core': 'Cœurs',
        'status.cputemp': 'Température CPU', 'status.fan': 'Ventilateur', 'status.browser': 'Navigateur', 'status.os': 'OS',
        'status.screen': 'Écran', 'status.mode': 'Mode', 'status.biosver': 'Version du BIOS',

        'notice.title': 'BerkeOS BIOS',
        'notice.sensor_denied': 'Autorisation du capteur refusée.',
        'notice.sensor_started': 'Écouteurs de capteurs démarrés. Bougez l\'appareil.',
        'notice.sensor_error': 'Impossible d\'obtenir l\'autorisation du capteur : {msg}',
        'notice.vibrate_triggered': 'Vibration déclenchée (vous la sentirez si elle est prise en charge).',
        'notice.vibrate_unsupported': 'Cet appareil/navigateur ne prend pas en charge la vibration.',
        'notice.media_granted': 'Autorisation accordée — noms des périphériques mis à jour.',
        'notice.media_denied': 'Autorisation refusée : {msg}',
        'notice.wakelock_unsupported': 'L\'API Wake Lock n\'est pas prise en charge.',
        'notice.wakelock_released': 'Wake Lock libéré.',
        'notice.wakelock_active': 'ACTIF — l\'écran est maintenu allumé',
        'notice.wakelock_error': 'Impossible d\'obtenir le Wake Lock : {msg}',

        'boot.firmware_init': 'Démarrage du firmware UEFI BerkeOS {ver}...',
        'boot.microcode': 'Microcode CPU chargé.', 'boot.mb': 'Carte mère : {mb}',
        'boot.browser_reading': 'Lecture des informations navigateur / système d\'exploitation...',
        'boot.browser_ok': 'Navigateur : {b} {v} — OS : {os}',
        'boot.screen_ok': 'Écran : {w}x{h} @ {dpr}x DPR',
        'boot.hw_query': 'Interrogation du matériel CPU / GPU / mémoire (WebGL, WebGPU, Storage API)...',
        'boot.hw_ok': 'Cœurs logiques : {cores} — GPU : {gpu}',
        'boot.battery_scan': 'Analyse de la batterie (Battery Status API)...',
        'boot.battery_found': 'Batterie détectée — {pct} %', 'boot.battery_unsupported': 'L\'API Battery n\'est pas prise en charge par ce navigateur',
        'boot.net_ok': 'Interface réseau : {net} — Fuseau horaire : {tz}', 'boot.net_standard': 'Standard',
        'boot.sensors_checked': 'Contrôleurs de capteurs vérifiés (gyroscope / accéléromètre / lumière).',
        'boot.media_listing': 'Liste des périphériques média (MediaDevices API)...',
        'boot.media_found': '{n} périphérique(s) média trouvé(s).',
        'boot.fingerprint_calc': 'Calcul de l\'empreinte matérielle (hachage Canvas/WebGL/Audio)...',
        'boot.fingerprint_done': 'Empreinte calculée.', 'boot.ready': 'Chargeur de démarrage UEFI BerkeOS prêt.',
        'boot.vfs_load_error': 'BIOS : VirtualFS n\'a pas pu être chargé',
    }
};

function bt(key, vars) {
    let s = (T[BIOS.lang] && T[BIOS.lang][key]) || (T.tr && T.tr[key]) || key;
    if (vars) {
        Object.keys(vars).forEach(k => { s = s.replace(new RegExp(`\\{${k}\\}`, 'g'), vars[k]); });
    }
    return s;
}

function detectInitialLang() {
    try {
        if (typeof window.getCurrentLang === 'function') {
            const l = window.getCurrentLang();
            if (BIOS_LANGS.includes(l)) return l;
        }
    } catch (e) {  }
    try {
        const stored = localStorage.getItem(BIOS_LANG_KEY);
        if (BIOS_LANGS.includes(stored)) return stored;
    } catch (e) {  }
    return 'tr';
}
BIOS.lang = detectInitialLang();
try { document.documentElement.lang = BIOS.lang; } catch (e) {  }

const CATEGORIES = [
    { id: 'system', icon: '📋' }, { id: 'cpu', icon: '🧩' }, { id: 'memory', icon: '🧮' },
    { id: 'storage', icon: '💽' }, { id: 'graphics', icon: '🎮' }, { id: 'display', icon: '🖵' },
    { id: 'sensors', icon: '📡' }, { id: 'network', icon: '🌐' }, { id: 'power', icon: '🔋' },
    { id: 'identity', icon: '🕵️' }, { id: 'fan', icon: '🌀' }, { id: 'filemgr', icon: '📂' },
    { id: 'reset', icon: '♻️' }, { id: 'help', icon: '❓' }
];

function catLabel(c) { return bt('cat.' + c.id); }

const BootLog = {
    el: null, progressEl: null, startTime: 0,
    init() { this.el = document.getElementById('boot-log'); this.progressEl = document.getElementById('boot-log-progress-bar'); this.startTime = performance.now(); },
    ts() { const ms = performance.now() - this.startTime; const s = Math.floor(ms / 1000); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}.${String(Math.floor(ms % 1000)).padStart(3, '0')}`; },
    log(msg, type = 'info') {
        BIOS.bootLogLines.push({ line: `[${this.ts()}] ${msg}`, type });
        console.log(`[BIOS] ${msg}`);
        if (this.el) {
            const d = document.createElement('div'); d.className = `line ${type}`;
            const t = document.createElement('span'); t.className = 't'; t.textContent = `[${this.ts()}]`;
            d.appendChild(t); d.appendChild(document.createTextNode(' ' + msg));
            this.el.appendChild(d); this.el.scrollTop = this.el.scrollHeight;
        }
    },
    ok(m) { this.log(m, 'ok'); }, warn(m) { this.log(m, 'warn'); }, err(m) { this.log(m, 'err'); }, info(m) { this.log(m, 'info'); },
    setProgress(p) { BIOS.bootProgress = p; if (this.progressEl) this.progressEl.style.width = p + '%'; },
    delay(ms) { return new Promise(r => setTimeout(r, ms)); }
};

function parseUA(ua) {
    const r = { browser: 'Unknown', browserVer: '', os: 'Unknown', osVer: '' };
    if (ua.includes('Edg/')) { r.browser = 'Microsoft Edge'; r.browserVer = (ua.match(/Edg\/([\d.]+)/) || [])[1] || ''; }
    else if (ua.includes('OPR/')) { r.browser = 'Opera'; r.browserVer = (ua.match(/OPR\/([\d.]+)/) || [])[1] || ''; }
    else if (ua.includes('Chrome/')) { r.browser = 'Google Chrome'; r.browserVer = (ua.match(/Chrome\/([\d.]+)/) || [])[1] || ''; }
    else if (ua.includes('Firefox/')) { r.browser = 'Firefox'; r.browserVer = (ua.match(/Firefox\/([\d.]+)/) || [])[1] || ''; }
    else if (ua.includes('Safari/')) { r.browser = 'Safari'; r.browserVer = (ua.match(/Version\/([\d.]+)/) || [])[1] || ''; }
    if (ua.includes('Windows NT 10.0')) r.os = 'Windows 10/11';
    else if (ua.includes('Windows NT 6.3')) r.os = 'Windows 8.1';
    else if (ua.includes('Windows NT 6.2')) r.os = 'Windows 8';
    else if (ua.includes('Windows NT 6.1')) r.os = 'Windows 7';
    else if (ua.includes('Mac OS X')) { r.os = 'macOS'; r.osVer = ((ua.match(/Mac OS X ([\d_]+)/) || [])[1] || '').replace(/_/g, '.'); }
    else if (ua.includes('Android')) { r.os = 'Android'; r.osVer = (ua.match(/Android ([\d.]+)/) || [])[1] || ''; }
    else if (ua.includes('iPhone')) { r.os = 'iOS (iPhone)'; r.osVer = ((ua.match(/OS ([\d_]+)/) || [])[1] || '').replace(/_/g, '.'); }
    else if (ua.includes('iPad')) { r.os = 'iOS (iPad)'; r.osVer = ((ua.match(/OS ([\d_]+)/) || [])[1] || '').replace(/_/g, '.'); }
    else if (ua.includes('Linux')) r.os = 'Linux';
    return r;
}

function collectBrowser() {
    return {
        userAgent: navigator.userAgent, platform: navigator.platform || 'Unknown',
        language: navigator.language || 'Unknown', languages: (navigator.languages || [navigator.language]).join(', '),
        cookieEnabled: navigator.cookieEnabled, doNotTrack: navigator.doNotTrack,
        webdriver: navigator.webdriver, pdfViewerEnabled: navigator.pdfViewerEnabled, onLine: navigator.onLine,
        appName: navigator.appName, appVersion: navigator.appVersion, vendor: navigator.vendor,
        product: navigator.product, productSub: navigator.productSub, maxTouchPoints: navigator.maxTouchPoints || 0,
        parsed: parseUA(navigator.userAgent)
    };
}

function collectScreen() {
    return {
        width: screen.width, height: screen.height, availWidth: screen.availWidth, availHeight: screen.availHeight,
        innerWidth: window.innerWidth, innerHeight: window.innerHeight, pixelRatio: window.devicePixelRatio,
        colorDepth: screen.colorDepth, pixelDepth: screen.pixelDepth,
        orientationType: screen.orientation ? screen.orientation.type : 'unknown',
        orientationAngle: screen.orientation ? screen.orientation.angle : 0,
        isExtended: !!(screen.isExtended), screenX: window.screenX, screenY: window.screenY,
        outerWidth: window.outerWidth, outerHeight: window.outerHeight
    };
}

async function collectHardware() {
    const d = { cores: navigator.hardwareConcurrency || 0, deviceMemory: navigator.deviceMemory || 0 };
    try {
        const c = document.createElement('canvas');
        const gl = c.getContext('webgl') || c.getContext('experimental-webgl');
        if (gl) {
            const di = gl.getExtension('WEBGL_debug_renderer_info');
            if (di) { d.gpuRenderer = gl.getParameter(di.UNMASKED_RENDERER_WEBGL); d.gpuVendor = gl.getParameter(di.UNMASKED_VENDOR_WEBGL); }
            else { d.gpuRenderer = gl.getParameter(gl.RENDERER); d.gpuVendor = gl.getParameter(gl.VENDOR); }
            d.gpuVersion = gl.getParameter(gl.VERSION); d.gpuShaderVersion = gl.getParameter(gl.SHADING_LANGUAGE_VERSION);
            d.gpuMaxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);
            d.gpuMaxViewport = (gl.getParameter(gl.MAX_VIEWPORT_DIMS) || []).join(' x ');
            d.gpuSupportedExtensions = gl.getSupportedExtensions() ? gl.getSupportedExtensions().length : 0;
        } else { d.gpuRenderer = 'WebGL not supported'; d.gpuVendor = 'Unknown'; }
    } catch (e) { d.gpuRenderer = 'WebGL error: ' + e.message; d.gpuVendor = 'Unknown'; }
    try {
        if (navigator.gpu) {
            const a = await navigator.gpu.requestAdapter();
            if (a) { const i = a.info || {}; d.webgpuSupported = true; d.webgpuVendor = i.vendor || 'Unknown'; d.webgpuArchitecture = i.architecture || 'Unknown'; d.webgpuDevice = i.device || 'Unknown'; d.webgpuDescription = i.description || ''; }
            else d.webgpuSupported = false;
        } else d.webgpuSupported = false;
    } catch (e) { d.webgpuSupported = false; d.webgpuError = e.message; }
    try {
        if (navigator.storage && navigator.storage.estimate) {
            const est = await navigator.storage.estimate();
            d.storageUsage = est.usage || 0; d.storageQuota = est.quota || 0;
        } else { d.storageUsage = null; d.storageQuota = null; }
    } catch (e) { d.storageUsage = null; d.storageQuota = null; }
    return d;
}

async function collectBattery() {
    const d = { supported: false };
    try {
        if (navigator.getBattery) {
            const b = await navigator.getBattery();
            d.supported = true; d.level = b.level; d.charging = b.charging; d.chargingTime = b.chargingTime; d.dischargingTime = b.dischargingTime;
            b.addEventListener('levelchange', () => { BIOS.data.battery.level = b.level; if (BIOS.activeCategory === 'power') selectCategory('power'); });
            b.addEventListener('chargingchange', () => { BIOS.data.battery.charging = b.charging; if (BIOS.activeCategory === 'power') selectCategory('power'); });
        }
    } catch (e) { d.supported = false; d.error = e.message; }
    return d;
}

function collectNetwork() {
    const d = { supported: false };
    try {
        const c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
        if (c) { d.supported = true; d.effectiveType = c.effectiveType; d.downlink = c.downlink; d.rtt = c.rtt; d.saveData = c.saveData; d.type = c.type; }
    } catch (e) { d.supported = false; }
    return d;
}

function collectTime() {
    const now = new Date();
    return {
        now, localTime: now.toLocaleTimeString(), localDate: now.toLocaleDateString(),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        tzOffset: -new Date().getTimezoneOffset() / 60, tzOffsetMin: -new Date().getTimezoneOffset(),
        year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate()
    };
}

function collectSensorSupport() {
    return {
        deviceOrientation: typeof DeviceOrientationEvent !== 'undefined',
        deviceMotion: typeof DeviceMotionEvent !== 'undefined',
        ambientLight: typeof AmbientLightSensor !== 'undefined',
        magnetometer: typeof Magnetometer !== 'undefined',
        gyroscope: typeof Gyroscope !== 'undefined',
        accelerometer: typeof Accelerometer !== 'undefined',
        orientationLock: !!(screen.orientation && screen.orientation.lock),
        vibrate: !!navigator.vibrate, wakeLock: !!(navigator.wakeLock),
        needsIOSPermission: typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function'
    };
}

async function collectMediaDevices() {
    const d = { supported: false, cameras: [], mics: [], speakers: [] };
    try {
        if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
            d.supported = true;
            const devs = await navigator.mediaDevices.enumerateDevices();
            devs.forEach(dev => {
                const item = { deviceId: dev.deviceId, label: dev.label || bt('common.label_hidden'), kind: dev.kind };
                if (dev.kind === 'videoinput') d.cameras.push(item);
                else if (dev.kind === 'audioinput') d.mics.push(item);
                else if (dev.kind === 'audiooutput') d.speakers.push(item);
            });
        }
    } catch (e) { d.supported = false; d.error = e.message; }
    return d;
}

function collectPermissions() {
    const d = {};
    d.notification = 'Notification' in window ? Notification.permission : 'unsupported';
    d.clipboard = !!navigator.clipboard; d.serviceWorker = 'serviceWorker' in navigator;
    d.bluetooth = !!navigator.bluetooth; d.usb = !!navigator.usb; d.serial = !!navigator.serial;
    d.hid = !!navigator.hid; d.midi = !!navigator.requestMIDIAccess;
    d.fileSystem = !!window.showOpenFilePicker; d.indexedDB = !!window.indexedDB;
    d.webWorker = !!window.Worker; d.sharedWorker = !!window.SharedWorker;
    d.push = 'PushManager' in window; d.payment = 'PaymentRequest' in window;
    d.credentials = !!navigator.credentials; d.geolocation = !!navigator.geolocation;
    d.fullscreen = !!document.documentElement.requestFullscreen;
    d.pointerLock = !!document.body.requestPointerLock;
    d.webgl = !!document.createElement('canvas').getContext('webgl');
    d.webgl2 = !!document.createElement('canvas').getContext('webgl2');
    d.webgpu = !!navigator.gpu; d.webassembly = typeof WebAssembly !== 'undefined';
    d.websockets = typeof WebSocket !== 'undefined'; d.fetch = !!window.fetch; d.beacon = !!navigator.sendBeacon;
    d.cssGrid = CSS.supports('display', 'grid'); d.cssFlexbox = CSS.supports('display', 'flex');
    return d;
}

async function sha256Hex(str) {
    try {
        const enc = new TextEncoder().encode(str);
        const buf = await crypto.subtle.digest('SHA-256', enc);
        return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 40) + '…';
    } catch (e) { return 'n/a'; }
}

function audioFingerprint() {
    return new Promise((resolve) => {
        try {
            const AudioCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
            const ctx = new AudioCtx(1, 5000, 44100);
            const osc = ctx.createOscillator(); osc.type = 'triangle'; osc.frequency.value = 10000;
            const comp = ctx.createDynamicsCompressor();
            osc.connect(comp); comp.connect(ctx.destination); osc.start(0);
            ctx.startRendering();
            ctx.oncomplete = (e) => {
                let sum = 0; const data = e.renderedBuffer.getChannelData(0);
                for (let i = 4500; i < 5000; i++) sum += Math.abs(data[i]);
                resolve(sum.toFixed(10));
            };
            setTimeout(() => resolve('timeout'), 1200);
        } catch (e) { resolve('unsupported'); }
    });
}

function detectFonts() {
    const testFonts = ['Arial', 'Verdana', 'Times New Roman', 'Courier New', 'Georgia', 'Comic Sans MS', 'Impact', 'Tahoma', 'Trebuchet MS', 'Segoe UI', 'Calibri', 'Consolas', 'Roboto', 'Helvetica'];
    const baseFonts = ['monospace', 'sans-serif', 'serif'];
    const testString = 'mmmmmmmmmmlli';
    const span = document.createElement('span');
    span.style.fontSize = '72px'; span.style.position = 'absolute'; span.style.left = '-9999px'; span.style.top = '-9999px';
    span.textContent = testString;
    document.body.appendChild(span);
    const baseSizes = {};
    baseFonts.forEach(bf => { span.style.fontFamily = bf; baseSizes[bf] = { w: span.offsetWidth, h: span.offsetHeight }; });
    const detected = [];
    testFonts.forEach(font => {
        let isDetected = false;
        for (const bf of baseFonts) {
            span.style.fontFamily = `'${font}',${bf}`;
            if (span.offsetWidth !== baseSizes[bf].w || span.offsetHeight !== baseSizes[bf].h) { isDetected = true; break; }
        }
        if (isDetected) detected.push(font);
    });
    document.body.removeChild(span);
    return detected;
}

function mathFingerprint() {
    try { return (Math.tan(-1e300) + Math.sinh(1) + Math.acosh(1e10) + Math.expm1(1) + Math.cosh(1) + Math.log1p(10)).toString().slice(0, 22); }
    catch (e) { return 'unsupported'; }
}

async function collectFingerprint() {
    const d = {};
    try {
        const c = document.createElement('canvas'); c.width = 220; c.height = 30;
        const ctx = c.getContext('2d');
        ctx.textBaseline = 'top'; ctx.font = '14px Arial'; ctx.fillStyle = '#f60'; ctx.fillRect(0, 0, 100, 20);
        ctx.fillStyle = '#069'; ctx.fillText('BerkeOS BIOS fingerprint 🔥', 2, 2);
        ctx.fillStyle = 'rgba(102,204,0,0.7)'; ctx.fillText('BerkeOS BIOS fingerprint 🔥', 4, 4);
        d.canvasHash = await sha256Hex(c.toDataURL());
    } catch (e) { d.canvasHash = 'error'; }
    try {
        const c = document.createElement('canvas'); const gl = c.getContext('webgl');
        let s = '';
        if (gl) s = gl.getParameter(gl.VENDOR) + gl.getParameter(gl.RENDERER) + gl.getParameter(gl.VERSION) + (gl.getSupportedExtensions() || []).join(',');
        d.webglHash = await sha256Hex(s || 'no-webgl');
    } catch (e) { d.webglHash = 'error'; }
    try { d.audioHash = await audioFingerprint(); } catch (e) { d.audioHash = 'error'; }
    try { d.fonts = detectFonts(); } catch (e) { d.fonts = []; }
    d.keyboardLayoutGuess = (navigator.language || '').toLowerCase().startsWith('tr') ? bt('id.kb_tr') : bt('id.kb_us');
    try { d.colorGamut = window.matchMedia('(color-gamut: p3)').matches ? 'Display P3' : (window.matchMedia('(color-gamut: srgb)').matches ? 'sRGB' : bt('common.unknown')); }
    catch (e) { d.colorGamut = bt('common.unknown'); }
    d.mathPrecision = mathFingerprint();
    d.clockSkew = `Δ${(performance.timeOrigin ? Math.round(Date.now() - performance.timeOrigin - performance.now()) : 0)}ms`;
    return d;
}

async function collectAll() {
    const D = () => BIOS.settings.fastBoot ? 15 : 90;

    BootLog.info(bt('boot.browser_reading'));
    BIOS.data.browser = collectBrowser();
    BootLog.ok(bt('boot.browser_ok', { b: BIOS.data.browser.parsed.browser, v: BIOS.data.browser.parsed.browserVer, os: BIOS.data.browser.parsed.os }));
    BootLog.setProgress(12); await BootLog.delay(D());

    BIOS.data.screen = collectScreen();
    BootLog.ok(bt('boot.screen_ok', { w: BIOS.data.screen.width, h: BIOS.data.screen.height, dpr: BIOS.data.screen.pixelRatio }));
    BootLog.setProgress(22); await BootLog.delay(D());

    BootLog.info(bt('boot.hw_query'));
    BIOS.data.hardware = await collectHardware();
    BootLog.ok(bt('boot.hw_ok', { cores: BIOS.data.hardware.cores, gpu: BIOS.data.hardware.gpuRenderer }));
    BootLog.setProgress(38); await BootLog.delay(D());

    BootLog.info(bt('boot.battery_scan'));
    BIOS.data.battery = await collectBattery();
    BootLog.log(BIOS.data.battery.supported ? bt('boot.battery_found', { pct: Math.round(BIOS.data.battery.level * 100) }) : bt('boot.battery_unsupported'), BIOS.data.battery.supported ? 'ok' : 'warn');
    BootLog.setProgress(50); await BootLog.delay(D());

    BIOS.data.network = collectNetwork();
    BIOS.data.time = collectTime();
    BootLog.ok(bt('boot.net_ok', { net: BIOS.data.network.supported ? BIOS.data.network.effectiveType : bt('boot.net_standard'), tz: BIOS.data.time.timeZone }));
    BootLog.setProgress(60); await BootLog.delay(D());

    BIOS.data.sensors = collectSensorSupport();
    BootLog.log(bt('boot.sensors_checked'), 'info');
    BootLog.setProgress(70); await BootLog.delay(D());

    BootLog.info(bt('boot.media_listing'));
    BIOS.data.media = await collectMediaDevices();
    const mediaCount = BIOS.data.media.cameras.length + BIOS.data.media.mics.length + BIOS.data.media.speakers.length;
    BootLog.ok(bt('boot.media_found', { n: mediaCount }));
    BootLog.setProgress(82); await BootLog.delay(D());

    BIOS.data.permissions = collectPermissions();
    BootLog.setProgress(90); await BootLog.delay(D());

    BootLog.info(bt('boot.fingerprint_calc'));
    BIOS.data.fingerprint = await collectFingerprint();
    BootLog.ok(bt('boot.fingerprint_done'));
    BootLog.setProgress(97); await BootLog.delay(D());

    BootLog.ok(bt('boot.ready'));
    BootLog.setProgress(100);
}

function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function kv(rows) { return '<div class="kv">' + rows.map(r => `<div class="kv-row"><span class="k">${r[0]}</span><span class="v${r[2] ? ' mono' : ''}">${r[1]}</span></div>`).join('') + '</div>'; }
function section(title, inner) { return `<div class="section"><div class="section-title">${title}</div>${inner}</div>`; }
function pill(text, type) { return `<span class="pill ${type}">${esc(text)}</span>`; }
function simTag() { return `<span class="sim-tag">SIM</span>`; }
function realTag() { return `<span class="real-tag">REAL</span>`; }
function isFav(id) { return Array.isArray(BIOS.settings.favorites) && BIOS.settings.favorites.indexOf(id) >= 0; }
function detailHeader(icon, title, sub) {
    const id = BIOS.activeCategory;
    return `<div class="detail-header"><span class="dh-icon">${icon}</span><div style="flex:1;min-width:0;"><h2>${esc(title)}</h2><div class="dh-sub">${sub}</div></div><button class="fav-star ${isFav(id) ? 'on' : ''}" data-fav="${id}" title="${esc(bt('fav.toggle'))}">${biosIcon('star')}</button></div>`;
}
function sparkBlock(id, label, value) { return `<div class="spark-wrap"><div class="spark-label"><span>${label}</span><span class="sv" id="${id}-val">${value}</span></div><canvas id="${id}"></canvas></div>`; }
function fmtBytes(n) { if (n == null) return bt('common.unknown'); if (n < 1024) return n + ' B'; if (n < 1048576) return (n / 1024).toFixed(1) + ' KB'; if (n < 1073741824) return (n / 1048576).toFixed(1) + ' MB'; return (n / 1073741824).toFixed(2) + ' GB'; }

function renderSystemStatus() {
    const b = BIOS.data.browser, t = BIOS.data.time, p = BIOS.data.permissions;
    return detailHeader('📋', catLabel(CATEGORIES[0]), bt('sys.subtitle'))
        + section(`${bt('sys.sec_os')} ${realTag()}`, kv([
            [bt('sys.os_detected'), esc(b.parsed.os + ' ' + b.parsed.osVer)],
            [bt('sys.browser'), esc(b.parsed.browser + ' ' + b.parsed.browserVer)],
            [bt('sys.platform'), esc(b.platform), true],
            [bt('sys.langs'), esc(b.languages)],
            [bt('sys.timezone'), esc(t.timeZone)],
            [bt('sys.online'), b.onLine ? pill(bt('sys.online_yes'), 'on') : pill(bt('sys.online_no'), 'off')],
            [bt('sys.bot_detect'), b.webdriver ? pill(bt('common.detected'), 'off') : pill(bt('common.clean'), 'on')]
        ]))
        + section(`${bt('sys.sec_mb')} ${simTag()}`, kv([
            [bt('sys.mb_model'), esc(SIM.mbModel)],
            [bt('sys.cpu_label'), esc(SIM.cpuLabel)],
            [bt('sys.disk'), esc(SIM.diskModel)],
            [bt('sys.bios_ver'), esc(SIM.biosVer)],
            [bt('sys.bios_mode'), BIOS.settings.csm ? 'CSM' : 'UEFI'],
            [bt('sys.tpm'), BIOS.settings.fTPM ? pill('fTPM 2.0 — ' + bt('common.on'), 'on') : pill(bt('common.off'), 'off')],
            [bt('sys.fastboot'), BIOS.settings.fastBoot ? pill(bt('common.on'), 'on') : pill(bt('common.off'), 'na')]
        ]))
        + section(`${bt('sys.sec_api')} ${realTag()}`, `<div class="grid-2">` +
            kv([
                ['WebGL / WebGL2', (p.webgl ? pill(bt('common.yes'), 'on') : pill(bt('common.no'), 'off')) + ' / ' + (p.webgl2 ? pill(bt('common.yes'), 'on') : pill(bt('common.no'), 'off'))],
                [bt('sys.webgpu'), p.webgpu ? pill(bt('common.yes'), 'on') : pill(bt('common.no'), 'na')],
                [bt('sys.wasm'), p.webassembly ? pill(bt('common.yes'), 'on') : pill(bt('common.no'), 'off')],
                [bt('sys.sw'), p.serviceWorker ? pill(bt('common.yes'), 'on') : pill(bt('common.no'), 'off')],
                [bt('sys.clipboard'), p.clipboard ? pill(bt('common.yes'), 'on') : pill(bt('common.no'), 'off')]
            ]) +
            kv([
                [bt('sys.bt_usb_serial'), [p.bluetooth, p.usb, p.serial].map(x => x ? '✅' : '❌').join(' ')],
                [bt('sys.hid_midi'), [p.hid, p.midi].map(x => x ? '✅' : '❌').join(' ')],
                [bt('sys.fsaccess'), p.fileSystem ? pill(bt('common.yes'), 'on') : pill(bt('common.no'), 'na')],
                [bt('sys.notif_perm'), pill(BIOS.data.permissions.notification, BIOS.data.permissions.notification === 'granted' ? 'on' : 'na')],
                [bt('sys.fullscreen_pointer'), [p.fullscreen, p.pointerLock].map(x => x ? '✅' : '❌').join(' ')]
            ])
            + `</div>`);
}

function renderCPU() {
    const h = BIOS.data.hardware;
    return detailHeader('🧩', catLabel(CATEGORIES[1]), esc(SIM.cpuLabel) + simTag())
        + `<div class="big-stat"><span class="bs-label">CPU Frequency</span><span class="bs-value" id="cpu-freq-big">${BIOS.live.cpuSpeed.toFixed(2)}</span><span class="bs-unit">GHz</span></div>`
        + section(bt('cpu.sec_params'), kv([
            [`${bt('cpu.cores')} ${realTag()}`, h.cores || bt('common.unknown')],
            [`${bt('cpu.label2')} ${simTag()}`, esc(SIM.cpuLabel)],
            [`Base Clock ${simTag()}`, '100.00 MHz'],
            [`CPU Ratio ${simTag()}`, '47.0'],
            [`${bt('cpu.vcore')} ${simTag()}`, BIOS.live.vcore.toFixed(3) + ' V'],
            [`Hyper-Threading Technology ${simTag()}`, pill('YES', 'on')],
            [`Core Performance Boost ${simTag()}`, pill('YES', 'on')],
            [`Instruction Set ${simTag()}`, 'MMX, SSE, SSE2, SSE3, SSE4']
        ]))
        + sparkBlock('cpu-spark', bt('cpu.spark_live'), BIOS.live.cpuSpeed.toFixed(2) + ' GHz');
}

function renderMemory() {
    const h = BIOS.data.hardware;
    const usedPct = Math.min(95, 30 + Math.round(Math.random() * 15));
    return detailHeader('🧮', catLabel(CATEGORIES[2]), bt('mem.subtitle'))
        + section(`${bt('mem.sec_browser')} ${realTag()}`, kv([
            ['navigator.deviceMemory', h.deviceMemory ? bt('mem.devmem_supported', { n: h.deviceMemory }) : bt('mem.devmem_unsupported')],
        ]))
        + section(`${bt('mem.sec_virtual')} ${simTag()}`, kv([
            [bt('mem.total'), (SIM.ddrTotalMB / 1024).toFixed(0) + ' GB (' + SIM.ddrTotalMB + ' MB)'],
            [bt('mem.type'), SIM.ddrType],
            [bt('mem.speed'), SIM.ddrSpeed + ' MHz'],
            [bt('mem.channel'), bt('mem.channel_dual')],
            [bt('mem.timings'), '40-40-40-77']
        ]))
        + section(bt('mem.sec_usage'), `<div class="bar"><div class="bar-fill" style="width:${usedPct}%"></div></div><div style="font-size:12px;color:var(--text-dim);">${bt('mem.in_use', { n: usedPct })}</div>`);
}

function renderStorage() {
    const h = BIOS.data.hardware;
    const pct = h.storageQuota ? Math.min(100, Math.round((h.storageUsage / h.storageQuota) * 100)) : null;
    return detailHeader('💽', catLabel(CATEGORIES[3]), bt('sto.subtitle'))
        + section(`${bt('sto.sec_quota')} ${realTag()}`, h.storageQuota ? (
            kv([
                [bt('sto.used'), fmtBytes(h.storageUsage)],
                [bt('sto.quota'), fmtBytes(h.storageQuota)]
            ]) + `<div class="bar"><div class="bar-fill" style="width:${pct}%"></div></div><div style="font-size:12px;color:var(--text-dim);">${bt('sto.used_pct', { n: pct })}</div>`
        ) : `<div class="kv">${kv([[bt('sto.status'), bt('sto.unsupported')]])}</div>`)
        + section(`${bt('sto.sec_disk')} ${simTag()}`, kv([
            [bt('sto.model'), esc(SIM.diskModel)],
            [bt('sto.interface'), 'NVMe PCIe Gen4 x4'],
            [bt('sto.capacity'), '1 TB'],
            [bt('sto.partition'), 'C:\\ — BerkeOS VFS (IndexedDB üzerinde)'],
            [bt('sto.sata_mode'), BIOS.settings.ahci ? 'AHCI' : 'RAID']
        ]));
}

function renderGraphics() {
    const h = BIOS.data.hardware;
    return detailHeader('🎮', catLabel(CATEGORIES[4]), bt('gpu.subtitle'))
        + section(`${bt('gpu.sec_webgl')} ${realTag()}`, kv([
            [bt('gpu.renderer'), esc(h.gpuRenderer), true],
            [bt('gpu.vendor'), esc(h.gpuVendor), true],
            [bt('gpu.webglver'), esc(h.gpuVersion || '-'), true],
            [bt('gpu.shaderver'), esc(h.gpuShaderVersion || '-'), true],
            [bt('gpu.maxtex'), h.gpuMaxTextureSize || '-'],
            [bt('gpu.maxvp'), esc(h.gpuMaxViewport || '-')],
            [bt('gpu.extcount'), h.gpuSupportedExtensions ?? '-']
        ]))
        + section(`${bt('gpu.sec_webgpu')} ${realTag()}`, h.webgpuSupported ? kv([
            [bt('gpu.vendor'), esc(h.webgpuVendor)], [bt('gpu.arch'), esc(h.webgpuArchitecture)], [bt('gpu.device'), esc(h.webgpuDevice)]
        ]) : kv([[bt('sto.status'), pill(bt('gpu.unsupported'), 'na')]]));
}

function renderDisplay() {
    const s = BIOS.data.screen, fp = BIOS.data.fingerprint || {};
    return detailHeader('🖵', catLabel(CATEGORIES[5]), bt('disp.subtitle'))
        + section(`${bt('disp.sec')} ${realTag()}`, kv([
            [bt('disp.res'), `${s.width} x ${s.height}`],
            [bt('disp.avail'), `${s.availWidth} x ${s.availHeight}`],
            [bt('disp.innersize'), `${s.innerWidth} x ${s.innerHeight}`],
            [bt('disp.dpr'), s.pixelRatio + 'x'],
            [bt('disp.colordepth'), s.colorDepth + ' bit'],
            [bt('disp.colorgamut'), esc(fp.colorGamut || bt('disp.calc'))],
            [bt('disp.orientation'), `${esc(s.orientationType)} (${s.orientationAngle}°)`],
            [bt('disp.multi'), s.isExtended ? pill(bt('disp.yes2'), 'on') : pill(bt('disp.no_unknown'), 'na')]
        ]));
}

function renderSensors() {
    const s = BIOS.data.sensors, m = BIOS.data.media;
    const live = BIOS.sensorLive;
    return detailHeader('📡', catLabel(CATEGORIES[6]), bt('sen.subtitle'))
        + section(`${bt('sen.sec_support')} ${realTag()}`, kv([
            [bt('sen.orient'), s.deviceOrientation ? pill(bt('common.yes'), 'on') : pill(bt('common.no'), 'off')],
            [bt('sen.motion'), s.deviceMotion ? pill(bt('common.yes'), 'on') : pill(bt('common.no'), 'off')],
            [bt('sen.ambient'), s.ambientLight ? pill(bt('common.yes'), 'on') : pill(bt('common.no'), 'na')],
            [bt('sen.mag'), s.magnetometer ? pill(bt('common.yes'), 'on') : pill(bt('common.no'), 'na')],
            [bt('sen.gyro'), s.gyroscope ? pill(bt('common.yes'), 'on') : pill(bt('common.no'), 'na')],
            [bt('sen.accel'), s.accelerometer ? pill(bt('common.yes'), 'on') : pill(bt('common.no'), 'na')],
            [bt('sen.orientlock'), s.orientationLock ? pill(bt('common.yes'), 'on') : pill(bt('common.no'), 'na')],
            [bt('sen.vibrate'), s.vibrate ? pill(bt('common.yes'), 'on') : pill(bt('common.no'), 'na')]
        ]))
        + section(bt('sen.sec_live'), `
            <button class="detail-btn primary" onclick="requestSensorPermission()">${bt('sen.btn_perm')}</button>
            <button class="detail-btn" onclick="testVibrate()">${bt('sen.btn_vibrate')}</button>
            <div id="sensor-live-out" style="margin-top:10px;">${kv([
                [bt('sen.alpha'), live.alpha != null ? live.alpha.toFixed(1) + '°' : '—'],
                [bt('sen.beta'), live.beta != null ? live.beta.toFixed(1) + '°' : '—'],
                [bt('sen.gamma'), live.gamma != null ? live.gamma.toFixed(1) + '°' : '—'],
                [bt('sen.acc'), live.accX != null ? `${live.accX.toFixed(2)} / ${live.accY.toFixed(2)} / ${live.accZ.toFixed(2)}` : '—']
            ])}</div>`)
        + section(`${bt('sen.sec_media')} ${realTag()}`, `
            <button class="detail-btn" onclick="requestMediaLabels()">${bt('sen.btn_media')}</button>
            <div class="device-list" style="margin-top:10px;">
                ${(m.cameras || []).map(c => deviceItem('📷', c.label)).join('')}
                ${(m.mics || []).map(c => deviceItem('🎙️', c.label)).join('')}
                ${(m.speakers || []).map(c => deviceItem('🔊', c.label)).join('')}
                ${(m.cameras.length + m.mics.length + m.speakers.length === 0) ? `<div style="color:var(--text-mute);font-size:12px;">${bt('sen.no_media')}</div>` : ''}
            </div>`);
}

function deviceItem(icon, label) {
    return `<div class="device-item"><span class="d-icon">${icon}</span><div class="d-info"><div class="d-name">${esc(label)}</div></div></div>`;
}

function renderNetwork() {
    const n = BIOS.data.network, b = BIOS.data.browser;
    return detailHeader('🌐', catLabel(CATEGORIES[7]), bt('net.subtitle'))
        + section(`${bt('net.sec_conn')} ${realTag()}`, n.supported ? kv([
            [bt('net.efftype'), esc(n.effectiveType || '-')],
            [bt('net.downlink'), (n.downlink ?? '-') + ' Mbps'],
            [bt('net.rtt'), (n.rtt ?? '-') + ' ms'],
            [bt('net.savedata'), n.saveData ? pill(bt('common.on'), 'on') : pill(bt('common.off'), 'na')],
            [bt('net.type'), esc(n.type || bt('common.unknown'))]
        ]) : kv([[bt('sto.status'), bt('net.unsupported')]]))
        + section(`${bt('net.sec_general')} ${realTag()}`, kv([
            [bt('net.online_status'), b.onLine ? pill(bt('sys.online_yes'), 'on') : pill(bt('sys.online_no'), 'off')],
            [bt('net.onboard'), simTag() + ' BerkeOS Virtual Gigabit LAN']
        ]));
}

function renderPower() {
    const bat = BIOS.data.battery;
    return detailHeader('🔋', catLabel(CATEGORIES[8]), bt('pow.subtitle'))
        + section(`${bt('pow.sec_battery')} ${realTag()}`, bat.supported ? (
            `<div class="big-stat"><span class="bs-label">${bt('pow.charge_level')}</span><span class="bs-value">${Math.round(bat.level * 100)}</span><span class="bs-unit">%</span></div>`
            + `<div class="bar"><div class="bar-fill" style="width:${Math.round(bat.level * 100)}%"></div></div>`
            + kv([
                [bt('pow.charge_status'), bat.charging ? pill(bt('pow.charging'), 'on') : pill(bt('pow.not_charging'), 'na')],
                [bt('pow.charge_time'), isFinite(bat.chargingTime) ? Math.round(bat.chargingTime / 60) + ' ' + bt('pow.min') : '—'],
                [bt('pow.discharge_time'), isFinite(bat.dischargingTime) ? Math.round(bat.dischargingTime / 60) + ' ' + bt('pow.min') : '—']
            ])
        ) : kv([[bt('sto.status'), bt('pow.unsupported')]]))
        + section(bt('pow.sec_mode'), `
            <button class="detail-btn" onclick="testWakeLock()">${bt('pow.btn_wakelock')}</button>
            <div id="wakelock-status" style="margin-top:8px;font-size:12px;color:var(--text-dim);">${bt('pow.wakelock_label')} ${BIOS.data.sensors.wakeLock ? pill(bt('pow.supported'), 'on') : pill(bt('pow.unsupported2'), 'na')}</div>
        `)
        + section(bt('pow.sec_erp'), kv([
            [bt('pow.erp_state'), BIOS.settings.erp ? pill(bt('common.on'), 'on') : pill(bt('common.off'), 'na')],
            [bt('pow.erp_s5'), BIOS.settings.erp ? '< 0.5 W' : '~ 2.1 W']
        ]));
}

function rootSection() {
    return section(bt('pow.sec_root'), `
            <p style="color:var(--text-dim);font-size:12.5px;line-height:1.6;margin:0 0 10px;">${bt('pow.root_desc')}</p>
            <div class="hash-row"><span class="h-label">${bt('pow.root_password')}</span><span class="h-val" id="root-pass-val">${esc(getRootPasswordForDisplay())}</span></div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;">
                <button class="detail-btn" onclick="copyRootPassword()">${biosIcon('check')} ${bt('pow.root_copy')}</button>
                <button class="detail-btn" onclick="regenerateRootPassword()">${bt('pow.root_reset')}</button>
            </div>
            <div id="root-copy-msg" style="min-height:16px;margin-top:6px;font-size:12px;color:var(--text-dim);"></div>
        `);
}
function copyRootPassword() {
    const pw = getRootPasswordForDisplay();
    const done = () => { const m = document.getElementById('root-copy-msg'); if (m) { m.textContent = bt('pow.root_copied'); setTimeout(() => { if (m) m.textContent = ''; }, 2000); } };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(pw).then(done, done);
    else { const t = document.createElement('textarea'); t.value = pw; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (e) {} t.remove(); done(); }
}

const ROOT_ACCESS_KEY = 'berkeos_root_secret_v1';
function generateRootPassword() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    const bytes = new Uint32Array(16);
    crypto.getRandomValues(bytes);
    let pass = '';
    for (let i = 0; i < 16; i++) pass += chars[bytes[i] % chars.length];
    return pass;
}
function getRootPasswordForDisplay() {
    let pass = localStorage.getItem(ROOT_ACCESS_KEY);
    if (!pass) { pass = generateRootPassword(); localStorage.setItem(ROOT_ACCESS_KEY, pass); }
    return pass;
}
function regenerateRootPassword() {
    if (!confirm(bt('pow.root_reset_confirm'))) return;
    localStorage.setItem(ROOT_ACCESS_KEY, generateRootPassword());
    selectCategory('filemgr');
}

function renderIdentity() {
    const fp = BIOS.data.fingerprint || {}, b = BIOS.data.browser;
    return detailHeader('🕵️', catLabel(CATEGORIES[9]), bt('id.subtitle'))
        + section(`${bt('id.sec_hash')} ${realTag()}`, `
            <div class="hash-row"><span class="h-label">${bt('id.canvas')}</span><span class="h-val">${esc(fp.canvasHash)}</span></div>
            <div class="hash-row"><span class="h-label">${bt('id.webgl')}</span><span class="h-val">${esc(fp.webglHash)}</span></div>
            <div class="hash-row"><span class="h-label">${bt('id.audio')}</span><span class="h-val">${esc(fp.audioHash)}</span></div>
            <div class="hash-row"><span class="h-label">${bt('id.math')}</span><span class="h-val">${esc(fp.mathPrecision)}</span></div>
            <div class="hash-row"><span class="h-label">${bt('id.clockskew')}</span><span class="h-val">${esc(fp.clockSkew)}</span></div>
        `)
        + section(`${bt('id.sec_other')} ${realTag()}`, kv([
            [bt('id.fontcount'), bt('id.tested', { n: (fp.fonts || []).length })],
            [bt('id.fontsfound'), esc((fp.fonts || []).join(', ') || '—')],
            [bt('id.kbguess'), esc(fp.keyboardLayoutGuess)],
            [bt('id.colorgamut'), esc(fp.colorGamut)],
            [bt('id.cookies'), b.cookieEnabled ? pill(bt('common.active'), 'on') : pill(bt('common.off'), 'off')],
            [bt('id.dnt'), b.doNotTrack === '1' ? pill(bt('id.requested'), 'on') : pill(bt('id.notspecified'), 'na')],
            [bt('id.webdriver'), b.webdriver ? pill(bt('common.detected'), 'off') : pill(bt('common.clean'), 'on')],
            [bt('id.pdfviewer'), b.pdfViewerEnabled ? pill(bt('id.has'), 'on') : pill(bt('id.none'), 'na')]
        ]));
}

function renderFanInfo() {
    return detailHeader('🌀', catLabel(CATEGORIES[10]), bt('fan.subtitle'))
        + `<div class="big-stat"><span class="bs-label">${bt('fan.label')}</span><span class="bs-value" id="fan-rpm-big">${Math.round(BIOS.live.fanRPM)}</span><span class="bs-unit">RPM</span></div>`
        + section(`${bt('fan.sec_temps')} ${simTag()}`, kv([
            [bt('fan.cputemp'), BIOS.live.cpuTemp.toFixed(1) + ' °C'],
            [bt('fan.mbtemp'), BIOS.live.mbTemp.toFixed(1) + ' °C']
        ]))
        + sparkBlock('fan-spark', bt('fan.spark_rpm'), Math.round(BIOS.live.fanRPM) + ' RPM')
        + sparkBlock('temp-spark', bt('fan.spark_temp'), BIOS.live.cpuTemp.toFixed(1) + ' °C');
}

function fmCurrentDir() {
    let node = VirtualFS.root;
    for (const seg of BIOS.fmPath) {
        if (node && node.children && node.children[seg] && node.children[seg].type === 'folder') {
            node = node.children[seg];
        } else {
            BIOS.fmPath = [];
            return VirtualFS.root;
        }
    }
    return node;
}

function fmEntries() {
    const dir = fmCurrentDir();
    if (!dir || !dir.children) return [];
    return Object.entries(dir.children)
        .map(([name, node]) => ({ name, node }))
        .sort((a, b) => {
            if (a.node.type !== b.node.type) return a.node.type === 'folder' ? -1 : 1;
            return a.name.localeCompare(b.name, 'tr');
        });
}

function fmRerender() {
    if (BIOS.activeCategory === 'filemgr') selectCategory('filemgr');
}

function fmOpenEntry(name) {
    const dir = fmCurrentDir();
    const node = dir.children[name];
    if (!node) return;
    if (node.type === 'folder') {
        BIOS.fmPath.push(name);
        BIOS.fmSelected = {};
        fmRerender();
    } else {
        fmPreviewFile(name, node);
    }
}

function fmGoUp() {
    if (!BIOS.fmPath.length) return;
    BIOS.fmPath.pop();
    BIOS.fmSelected = {};
    fmRerender();
}

function fmGoToCrumb(idx) {
    BIOS.fmPath = BIOS.fmPath.slice(0, idx);
    BIOS.fmSelected = {};
    fmRerender();
}

function fmToggleSelect(name) {
    if (BIOS.fmSelected[name]) delete BIOS.fmSelected[name];
    else BIOS.fmSelected[name] = true;
    fmRerender();
}

function fmNewFolder() {
    openModal(bt('fm.modal_newfolder'), `
        <input id="fm-input" type="text" placeholder="${esc(bt('fm.placeholder_folder'))}" maxlength="60"
            style="width:100%;padding:10px 12px;background:#0e0e11;border:1px solid var(--border);border-radius:6px;color:#fff;font-size:14px;outline:none;">
        <div style="margin-top:14px;text-align:right;">
            <button class="detail-btn primary" id="fm-input-ok">${bt('fm.create')}</button>
        </div>
    `);
    const input = document.getElementById('fm-input');
    const doCreate = () => {
        const raw = (input.value || '').trim();
        if (!raw) return;
        const name = (typeof Security !== 'undefined') ? Security.sanitizeName(raw) : raw;
        const dir = fmCurrentDir();
        if (dir.children[name]) { input.style.borderColor = 'var(--err)'; return; }
        dir.children[name] = { type: 'folder', children: {}, created: new Date().toISOString(), modified: new Date().toISOString(), permissions: 'rwxr-xr-x' };
        VirtualFS.scheduleSave();
        closeModal();
        fmRerender();
    };
    document.getElementById('fm-input-ok').addEventListener('click', doCreate);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') doCreate(); });
    input.focus();
}

function fmNewFile() {
    openModal(bt('fm.modal_newfile'), `
        <input id="fm-input" type="text" placeholder="${esc(bt('fm.placeholder_filename'))}" maxlength="60"
            style="width:100%;padding:10px 12px;background:#0e0e11;border:1px solid var(--border);border-radius:6px;color:#fff;font-size:14px;outline:none;margin-bottom:10px;">
        <textarea id="fm-input-content" placeholder="${esc(bt('fm.placeholder_content'))}" rows="6"
            style="width:100%;padding:10px 12px;background:#0e0e11;border:1px solid var(--border);border-radius:6px;color:#fff;font-size:13px;outline:none;font-family:'Consolas',monospace;resize:vertical;"></textarea>
        <div style="margin-top:14px;text-align:right;">
            <button class="detail-btn primary" id="fm-input-ok">${bt('fm.create')}</button>
        </div>
    `);
    const input = document.getElementById('fm-input');
    const contentEl = document.getElementById('fm-input-content');
    const doCreate = () => {
        const raw = (input.value || '').trim();
        if (!raw) return;
        const name = (typeof Security !== 'undefined') ? Security.sanitizeName(raw) : raw;
        const dir = fmCurrentDir();
        if (dir.children[name]) { input.style.borderColor = 'var(--err)'; return; }
        const content = contentEl.value || '';
        dir.children[name] = { type: 'file', content, size: VirtualFS.formatSize(content.length), created: new Date().toISOString(), modified: new Date().toISOString(), permissions: 'rw-r--r--' };
        VirtualFS.scheduleSave();
        closeModal();
        fmRerender();
    };
    document.getElementById('fm-input-ok').addEventListener('click', doCreate);
    input.focus();
}

function fmDeleteSelected() {
    const names = Object.keys(BIOS.fmSelected);
    if (!names.length) return;
    openModal(bt('fm.modal_delete'), `
        <p style="color:var(--text);font-size:13.5px;line-height:1.6;">
            ${bt('fm.delete_confirm_html', { n: names.length })}
        </p>
        <div style="max-height:140px;overflow-y:auto;margin:10px 0;padding:8px;background:#0a0a0c;border:1px solid var(--border);border-radius:6px;font-size:12.5px;color:var(--text-dim);">
            ${names.map(n => esc(n)).join('<br>')}
        </div>
        <div style="text-align:right;">
            <button class="detail-btn" id="fm-del-cancel">${bt('fm.cancel')}</button>
            <button class="detail-btn primary" id="fm-del-ok" style="border-color:var(--err);color:var(--err);">${bt('fm.delete_permanent')}</button>
        </div>
    `);
    document.getElementById('fm-del-cancel').addEventListener('click', closeModal);
    document.getElementById('fm-del-ok').addEventListener('click', () => {
        const dir = fmCurrentDir();
        names.forEach(n => { delete dir.children[n]; });
        VirtualFS.scheduleSave();
        BIOS.fmSelected = {};
        closeModal();
        fmRerender();
    });
}

function fmPreviewFile(name, node) {
    const isImage = typeof node.content === 'string' && node.content.startsWith('data:image');
    const isDataUrl = typeof node.content === 'string' && node.content.startsWith('data:');
    let bodyHtml;
    if (isImage) {
        bodyHtml = `<img src="${node.content}" style="max-width:100%;max-height:340px;display:block;margin:0 auto;border-radius:6px;">`;
    } else if (isDataUrl) {
        bodyHtml = `<div style="color:var(--text-dim);font-size:13px;">${bt('fm.binary_notice')}</div>`;
    } else {
        bodyHtml = `
            <textarea id="fm-edit-content" rows="12"
                style="width:100%;padding:10px 12px;background:#0a0a0c;border:1px solid var(--border);border-radius:6px;color:#e8e8e8;font-size:13px;outline:none;font-family:'Consolas',monospace;resize:vertical;">${esc(node.content || '')}</textarea>
            <div style="margin-top:12px;text-align:right;">
                <button class="detail-btn primary" id="fm-edit-save">${bt('fm.save')}</button>
            </div>`;
    }
    openModal(`📄 ${name}`, bodyHtml);
    const saveBtn = document.getElementById('fm-edit-save');
    if (saveBtn) {
        saveBtn.addEventListener('click', () => {
            const val = document.getElementById('fm-edit-content').value;
            node.content = val;
            node.size = VirtualFS.formatSize(val.length);
            node.modified = new Date().toISOString();
            VirtualFS.scheduleSave();
            closeModal();
            fmRerender();
        });
    }
}

function renderFileManager() {
    const catObj = CATEGORIES.find(c => c.id === 'filemgr');
    const header = detailHeader('📂', catLabel(catObj), bt('fm.header_desc')) + rootSection();

    if (typeof VirtualFS === 'undefined' || !BIOS.fmLoaded || !VirtualFS.root) {
        return header + section(bt('fm.status'), `<div style="color:var(--text-mute);font-size:13px;">${bt('fm.unavailable')}</div>`);
    }

    const entries = fmEntries();
    const selectedCount = Object.keys(BIOS.fmSelected).length;
    const crumbs = [bt('fm.root')].concat(BIOS.fmPath);

    const toolbar = `
        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
            <button class="detail-btn" id="fm-up" ${BIOS.fmPath.length ? '' : 'disabled style="opacity:0.4;cursor:default;"'}>${bt('fm.up')}</button>
            <button class="detail-btn" id="fm-newfolder">${bt('fm.newfolder')}</button>
            <button class="detail-btn" id="fm-newfile">${bt('fm.newfile')}</button>
            ${selectedCount ? `<button class="detail-btn primary" id="fm-delete" style="border-color:var(--err);color:var(--err);">${bt('fm.delete_selected', { n: selectedCount })}</button>` : ''}
        </div>
        <div style="margin-top:10px;font-size:12.5px;color:var(--text-dim);">
            ${crumbs.map((c, i) => `<span class="fm-crumb" data-idx="${i}" style="cursor:pointer;${i === crumbs.length - 1 ? 'color:var(--red-bright);font-weight:700;' : 'text-decoration:underline;'}">${esc(c)}</span>`).join('<span style="margin:0 4px;color:var(--text-mute);">/</span>')}
        </div>`;

    const list = entries.length === 0
        ? `<div style="color:var(--text-mute);font-size:12.5px;padding:16px 4px;">${bt('fm.empty')}</div>`
        : entries.map(e => `
            <div style="display:flex;align-items:center;gap:10px;padding:8px 6px;border-bottom:1px solid rgba(255,255,255,0.04);font-size:13px;">
                <input type="checkbox" class="fm-check" data-name="${esc(e.name)}" ${BIOS.fmSelected[e.name] ? 'checked' : ''} style="cursor:pointer;">
                <span class="fm-open" data-name="${esc(e.name)}" style="flex:1;display:flex;align-items:center;gap:8px;cursor:pointer;min-width:0;">
                    <span>${e.node.type === 'folder' ? '📁' : '📄'}</span>
                    <span style="color:var(--text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(e.name)}</span>
                </span>
                <span style="color:var(--text-mute);font-size:11.5px;flex-shrink:0;">${e.node.type === 'folder' ? bt('fm.items', { n: Object.keys(e.node.children || {}).length }) : (e.node.size || '')}</span>
            </div>
        `).join('');

    return header
        + section(bt('fm.sec_location'), toolbar)
        + section(bt('fm.sec_content', { n: entries.length }), `<div>${list}</div>`);
}

function wireFileManagerEvents() {
    document.getElementById('fm-up')?.addEventListener('click', fmGoUp);
    document.getElementById('fm-newfolder')?.addEventListener('click', fmNewFolder);
    document.getElementById('fm-newfile')?.addEventListener('click', fmNewFile);
    document.getElementById('fm-delete')?.addEventListener('click', fmDeleteSelected);
    document.querySelectorAll('.fm-crumb').forEach(el => el.addEventListener('click', () => fmGoToCrumb(parseInt(el.dataset.idx, 10))));
    document.querySelectorAll('.fm-check').forEach(el => el.addEventListener('click', (e) => { e.stopPropagation(); fmToggleSelect(el.dataset.name); }));
    document.querySelectorAll('.fm-open').forEach(el => el.addEventListener('click', () => fmOpenEntry(el.dataset.name)));
}

function renderFactoryReset() {
    const catObj = CATEGORIES.find(c => c.id === 'reset');
    return detailHeader('♻️', catLabel(catObj), bt('rst.subtitle'))
        + section(bt('rst.what_title'), `
            <ul style="margin:0 0 0 18px;padding:0;color:var(--text-dim);font-size:13px;line-height:1.9;">
                <li>${bt('rst.li1')}</li>
                <li>${bt('rst.li2')}</li>
                <li>${bt('rst.li3')}</li>
                <li>${bt('rst.li4')}</li>
            </ul>
            <div style="margin-top:12px;padding:10px 12px;background:rgba(255,77,77,0.08);border:1px solid rgba(255,77,77,0.3);border-radius:6px;color:var(--err);font-size:12.5px;">
                ${bt('rst.warn')}
            </div>
        `)
        + section(bt('rst.confirm_title'), `
            <label style="display:flex;align-items:flex-start;gap:8px;font-size:13px;color:var(--text-dim);cursor:pointer;margin-bottom:14px;">
                <input type="checkbox" id="reset-ack" style="margin-top:3px;cursor:pointer;">
                <span>${bt('rst.ack_label')}</span>
            </label>
            <button class="detail-btn primary" id="reset-go" disabled style="opacity:0.4;cursor:not-allowed;border-color:var(--err);color:var(--err);">${bt('rst.reset_now')}</button>
        `);
}

function wireFactoryResetEvents() {
    const ack = document.getElementById('reset-ack');
    const btn = document.getElementById('reset-go');
    if (!ack || !btn) return;
    ack.addEventListener('change', () => {
        btn.disabled = !ack.checked;
        btn.style.opacity = ack.checked ? '1' : '0.4';
        btn.style.cursor = ack.checked ? 'pointer' : 'not-allowed';
    });
    btn.addEventListener('click', () => {
        if (!ack.checked) return;
        const confirmWord = bt('rst.confirm_word');
        openModal(bt('rst.final_title'), `
            <p style="font-size:13.5px;color:var(--text);line-height:1.6;">${bt('rst.final_p', { word: confirmWord })}</p>
            <input id="reset-confirm-input" type="text" autocomplete="off"
                style="width:100%;padding:10px 12px;background:#0e0e11;border:1px solid var(--border);border-radius:6px;color:#fff;font-size:14px;outline:none;margin:10px 0;text-transform:uppercase;">
            <div style="text-align:right;">
                <button class="detail-btn" id="reset-confirm-cancel">${bt('fm.cancel')}</button>
                <button class="detail-btn primary" id="reset-confirm-ok" style="border-color:var(--err);color:var(--err);">${bt('rst.reset_and_reinstall')}</button>
            </div>
        `);
        document.getElementById('reset-confirm-cancel').addEventListener('click', closeModal);
        const input = document.getElementById('reset-confirm-input');
        input.focus();
        const doReset = () => {
            if ((input.value || '').trim().toUpperCase() !== confirmWord) {
                input.style.borderColor = 'var(--err)';
                return;
            }
            performFullFactoryReset();
        };
        document.getElementById('reset-confirm-ok').addEventListener('click', doReset);
        input.addEventListener('keydown', e => { if (e.key === 'Enter') doReset(); });
    });
}

async function performFullFactoryReset() {
    document.getElementById('modal-body').innerHTML = `<div style="text-align:center;padding:20px;color:var(--red-bright);font-family:var(--font-digital);">${bt('rst.resetting')}</div>`;
    try {
        if (typeof BerkeDB !== 'undefined') await BerkeDB.clear();
    } catch (e) { console.error('BerkeDB.clear hatası:', e); }
    try {
        localStorage.clear();
    } catch (e) { console.error('localStorage.clear hatası:', e); }
    document.title = 'BerkeOS...';
    window.location.href = '../index.html';
}

function renderHelp() {
    return detailHeader('❓', catLabel(CATEGORIES.find(c => c.id === 'help')), bt('help.subtitle'))
        + section(bt('help.sec_shortcuts'), kv([
            ['F7', bt('help.f7')],
            [`F10 / X`, bt('help.f10')],
            ['F12', bt('help.f12')],
            ['Esc', bt('help.esc')]
        ]))
        + section(bt('help.sec_tags'), `
            <p style="color:var(--text-dim);font-size:13px;line-height:1.6;">
                ${bt('help.tags_desc', { real: realTag(), sim: simTag() })}
            </p>`)
        + section(bt('help.sec_about'), kv([
            [bt('sys.bios_ver'), SIM.biosVer], ['Build', BIOS.build], [bt('help.sec_about'), bt('help.theme')]
        ]));
}

function renderCategory(id) {
    switch (id) {
        case 'system': return renderSystemStatus();
        case 'cpu': return renderCPU();
        case 'memory': return renderMemory();
        case 'storage': return renderStorage();
        case 'graphics': return renderGraphics();
        case 'display': return renderDisplay();
        case 'sensors': return renderSensors();
        case 'network': return renderNetwork();
        case 'power': return renderPower();
        case 'identity': return renderIdentity();
        case 'fan': return renderFanInfo();
        case 'filemgr': return renderFileManager();
        case 'reset': return renderFactoryReset();
        case 'help': return renderHelp();
        default: return renderSystemStatus();
    }
}

function drawSpark(canvasId, data, color) {
    const canvas = document.getElementById(canvasId);
    if (!canvas || !data || !data.length) return;
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || 260, h = canvas.clientHeight || 46;
    canvas.width = w * dpr; canvas.height = h * dpr;
    const ctx = canvas.getContext('2d'); ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);
    const min = Math.min(...data), max = Math.max(...data);
    const range = (max - min) || 1;
    ctx.beginPath();
    data.forEach((v, i) => {
        const x = (i / (data.length - 1 || 1)) * w;
        const y = h - ((v - min) / range) * (h - 6) - 3;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = color || accentBright(); ctx.lineWidth = 2; ctx.stroke();
    ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath();
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, (color || accentBright()) + '55'); grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad; ctx.fill();
}

function drawAllSparksInView() {
    if (document.getElementById('cpu-spark')) drawSpark('cpu-spark', BIOS.live.history.cpuSpeed, accentBright());
    if (document.getElementById('fan-spark')) drawSpark('fan-spark', BIOS.live.history.fanRPM, '#6fb7ff');
    if (document.getElementById('temp-spark')) drawSpark('temp-spark', BIOS.live.history.cpuTemp, '#ffb020');
}

function pushHistory(arr, val, max = 30) { arr.push(val); if (arr.length > max) arr.shift(); }

function liveTick() {
    const l = BIOS.live;
    l.cpuTemp = clamp(l.cpuTemp + (Math.random() - 0.5) * 1.2, 35, 42);
    l.mbTemp = clamp(l.mbTemp + (Math.random() - 0.5) * 0.8, 28, 36);
    l.fanRPM = clamp(l.fanRPM + (Math.random() - 0.5) * 40, 1200, 1500);
    l.cpuSpeed = clamp(l.cpuSpeed + (Math.random() - 0.5) * 0.08, 4.40, 4.90);
    l.vcore = clamp(l.vcore + (Math.random() - 0.5) * 0.01, 1.10, 1.16);
    pushHistory(l.history.cpuTemp, l.cpuTemp);
    pushHistory(l.history.mbTemp, l.mbTemp);
    pushHistory(l.history.fanRPM, l.fanRPM);
    pushHistory(l.history.cpuSpeed, l.cpuSpeed);

    const now = new Date();
    setText('info-clock-time', now.toLocaleTimeString());
    setText('info-clock-date', now.toLocaleDateString(undefined, { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }));
    setText('info-cpu-temp', l.cpuTemp.toFixed(0) + '°C');
    setText('info-mb-temp', l.mbTemp.toFixed(0) + '°C');
    setText('info-cpu-speed', l.cpuSpeed.toFixed(2) + ' GHz');

    if (BIOS.activeCategory === 'cpu') { setText('cpu-freq-big', l.cpuSpeed.toFixed(2)); drawSpark('cpu-spark', l.history.cpuSpeed, accentBright()); }
    if (BIOS.activeCategory === 'fan') {
        setText('fan-rpm-big', Math.round(l.fanRPM));
        setText('fan-spark-val', Math.round(l.fanRPM) + ' RPM');
        setText('temp-spark-val', l.cpuTemp.toFixed(1) + ' °C');
        drawSpark('fan-spark', l.history.fanRPM, '#6fb7ff');
        drawSpark('temp-spark', l.history.cpuTemp, '#ffb020');
    }
}

function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
function setText(id, val) { const el = document.getElementById(id); if (el) el.textContent = val; }

function startLiveLoop() {
    if (BIOS.liveTimer) clearInterval(BIOS.liveTimer);
    liveTick();
    BIOS.liveTimer = setInterval(liveTick, 1200);
}

async function requestSensorPermission() {
    try {
        if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
            const res = await DeviceMotionEvent.requestPermission();
            if (res !== 'granted') { showBiosNotice(bt('notice.sensor_denied')); return; }
        }
        window.addEventListener('deviceorientation', (e) => {
            BIOS.sensorLive.alpha = e.alpha; BIOS.sensorLive.beta = e.beta; BIOS.sensorLive.gamma = e.gamma;
            if (BIOS.activeCategory === 'sensors') updateSensorLiveOut();
        });
        window.addEventListener('devicemotion', (e) => {
            const a = e.acceleration || e.accelerationIncludingGravity || {};
            BIOS.sensorLive.accX = a.x || 0; BIOS.sensorLive.accY = a.y || 0; BIOS.sensorLive.accZ = a.z || 0;
            if (BIOS.activeCategory === 'sensors') updateSensorLiveOut();
        });
        showBiosNotice(bt('notice.sensor_started'));
    } catch (e) { showBiosNotice(bt('notice.sensor_error', { msg: e.message })); }
}

function updateSensorLiveOut() {
    const el = document.getElementById('sensor-live-out');
    if (!el) return;
    const live = BIOS.sensorLive;
    el.innerHTML = kv([
        [bt('sen.alpha'), live.alpha != null ? live.alpha.toFixed(1) + '°' : '—'],
        [bt('sen.beta'), live.beta != null ? live.beta.toFixed(1) + '°' : '—'],
        [bt('sen.gamma'), live.gamma != null ? live.gamma.toFixed(1) + '°' : '—'],
        [bt('sen.acc'), live.accX != null ? `${live.accX.toFixed(2)} / ${live.accY.toFixed(2)} / ${live.accZ.toFixed(2)}` : '—']
    ]);
}

function testVibrate() {
    if (navigator.vibrate) { navigator.vibrate([80, 40, 80]); showBiosNotice(bt('notice.vibrate_triggered')); }
    else showBiosNotice(bt('notice.vibrate_unsupported'));
}

async function requestMediaLabels() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
        stream.getTracks().forEach(t => t.stop());
        BIOS.data.media = await collectMediaDevices();
        if (BIOS.activeCategory === 'sensors') selectCategory('sensors');
        showBiosNotice(bt('notice.media_granted'));
    } catch (e) { showBiosNotice(bt('notice.media_denied', { msg: e.message })); }
}

let _wakeLockRef = null;
async function testWakeLock() {
    const statusEl = document.getElementById('wakelock-status');
    try {
        if (!navigator.wakeLock) { showBiosNotice(bt('notice.wakelock_unsupported')); return; }
        if (_wakeLockRef) {
            await _wakeLockRef.release(); _wakeLockRef = null;
            if (statusEl) statusEl.innerHTML += '<br>' + bt('notice.wakelock_released');
            return;
        }
        _wakeLockRef = await navigator.wakeLock.request('screen');
        if (statusEl) statusEl.innerHTML += '<br>' + pill(bt('notice.wakelock_active'), 'on');
        _wakeLockRef.addEventListener('release', () => { _wakeLockRef = null; });
    } catch (e) { showBiosNotice(bt('notice.wakelock_error', { msg: e.message })); }
}

function showBiosNotice(msg) {
    openModal(bt('notice.title'), `<p style="font-size:13px;color:var(--text);line-height:1.6;">${esc(msg)}</p>`);
}

function renderBootPriority() {
    const list = document.getElementById('boot-priority-list');
    if (!list) return;
    list.innerHTML = BIOS.bootPriority.map((b, i) => `
        <div class="boot-item ${i === 0 ? 'active' : ''}" draggable="true" data-id="${b.id}" data-idx="${i}">
            <span class="bi-rank">${i + 1}</span>
            <span class="bi-icon">${b.icon}</span>
            <span class="bi-label">${esc(b.label.split(' ')[0])}</span>
        </div>`).join('');

    list.querySelectorAll('.boot-item').forEach(el => {
        el.addEventListener('dragstart', e => { el.classList.add('dragging'); e.dataTransfer.setData('text/plain', el.dataset.idx); });
        el.addEventListener('dragend', () => el.classList.remove('dragging'));
        el.addEventListener('dragover', e => e.preventDefault());
        el.addEventListener('drop', e => {
            e.preventDefault();
            const from = parseInt(e.dataTransfer.getData('text/plain'), 10);
            const to = parseInt(el.dataset.idx, 10);
            if (isNaN(from) || from === to) return;
            const [moved] = BIOS.bootPriority.splice(from, 1);
            BIOS.bootPriority.splice(to, 0, moved);
            renderBootPriority(); saveSettings();
        });
        el.addEventListener('click', () => {
            const idx = parseInt(el.dataset.idx, 10);
            if (idx === 0) return;
            const [moved] = BIOS.bootPriority.splice(idx, 1);
            BIOS.bootPriority.unshift(moved);
            renderBootPriority(); saveSettings();
        });
    });
}

function buildMenu() {
    const menu = document.getElementById('bios-menu');
    if (!menu) return;
    menu.innerHTML = CATEGORIES.map(c => `<div class="menu-item ${c.id === BIOS.activeCategory ? 'active' : ''}" data-cat="${c.id}"><span class="mi-icon">${c.icon}</span><span>${esc(catLabel(c))}</span>${isFav(c.id) ? '<span class="mi-fav">' + biosIcon('star') + '</span>' : ''}</div>`).join('');
    menu.querySelectorAll('.menu-item').forEach(el => el.addEventListener('click', () => selectCategory(el.dataset.cat)));
}

function selectCategory(id) {
    BIOS.activeCategory = id;
    document.querySelectorAll('.menu-item').forEach(el => el.classList.toggle('active', el.dataset.cat === id));
    const detail = document.getElementById('bios-detail');
    if (detail) detail.innerHTML = renderCategory(id);
    drawAllSparksInView();
    if (id === 'filemgr') wireFileManagerEvents();
    if (id === 'reset') wireFactoryResetEvents();
}

function applyStaticBiosI18n() {
    setAttr('mode-toggle', 'title', bt('topbar.mode_toggle_title'));
    setAttr('btn-f12', 'title', bt('topbar.f12_title'));
    setAttr('btn-search', 'title', bt('topbar.search_title'));
    setAttr('btn-lang', 'title', bt('topbar.lang_title'));
    setAttr('btn-close', 'title', bt('topbar.close_title'));
    const langBtn = document.getElementById('btn-lang');
    if (langBtn) langBtn.innerHTML = `🌐 ${BIOS.lang.toUpperCase()}`;
    const hint = document.querySelector('.boot-log-hint');
    if (hint) hint.innerHTML = bt('boot.hint');
    const bpLabel = document.querySelector('.boot-priority-label');
    if (bpLabel) bpLabel.innerHTML = `${bt('boot.priority_label')} <span class="hint">${bt('boot.priority_hint')}</span>`;
}
function setAttr(id, attr, val) { const el = document.getElementById(id); if (el) el.setAttribute(attr, val); }

function updateInfoStatic() {
    setText('info-ddr-speed', SIM.ddrSpeed + ' MHz');
    setText('info-bios-ver', SIM.biosVer);
    setText('info-bios-date', SIM.biosDate);
    setText('info-bios-mode', BIOS.settings.csm ? 'CSM/UEFI' : 'UEFI');
    setText('info-mb', SIM.mbShort);
    setText('info-cpu', SIM.cpuShort);
    setText('info-mem', SIM.ddrTotalMB + 'MB');
    setText('info-vcore', BIOS.live.vcore.toFixed(3) + 'V');
}

function updateModeUI() {
    const badge = document.getElementById('mode-badge');
    const label = document.getElementById('mode-label');
    if (badge) badge.textContent = BIOS.mode === 'EZ' ? bt('mode.ez') : bt('mode.advanced');
    if (label) label.textContent = BIOS.mode === 'EZ' ? bt('mode.advanced_f7') : bt('mode.ez_f7');
    document.body.classList.toggle('advanced-mode', BIOS.mode === 'Advanced');
}

function toggleMode() {
    BIOS.mode = BIOS.mode === 'EZ' ? 'Advanced' : 'EZ';
    updateModeUI(); saveSettings();
}

function wireTopbar() {
    document.getElementById('mode-toggle')?.addEventListener('click', toggleMode);
    document.getElementById('btn-close')?.addEventListener('click', saveAndBoot);
    document.getElementById('btn-f12')?.addEventListener('click', showStatusReport);
    document.getElementById('btn-search')?.addEventListener('click', openSearch);
    document.getElementById('btn-lang')?.addEventListener('click', toggleLang);
    updateModeUI();
    applyStaticBiosI18n();
}

function toggleLang() {
    const idx = BIOS_LANGS.indexOf(BIOS.lang);
    BIOS.lang = BIOS_LANGS[(idx + 1) % BIOS_LANGS.length];
    try { localStorage.setItem(BIOS_LANG_KEY, BIOS.lang); } catch (e) {  }
    try { document.documentElement.lang = BIOS.lang; } catch (e) {  }
    applyStaticBiosI18n();
    updateModeUI();
    updateInfoStatic();
    buildMenu();
    selectCategory(BIOS.activeCategory);
}

function openSearch() {
    openModal(bt('search.title'), `
        <input id="bios-search-input" type="text" placeholder="${esc(bt('search.placeholder'))}"
            style="width:100%;padding:10px 12px;background:#0e0e11;border:1px solid var(--border);border-radius:6px;color:#fff;font-size:14px;outline:none;">
        <div id="bios-search-results" style="margin-top:12px;display:flex;flex-direction:column;gap:6px;"></div>
    `);
    const input = document.getElementById('bios-search-input');
    const results = document.getElementById('bios-search-results');
    function doSearch() {
        const q = (input.value || '').toLowerCase();
        const matches = CATEGORIES.filter(c => catLabel(c).toLowerCase().includes(q));
        results.innerHTML = matches.map(c => `<div class="detail-btn" style="cursor:pointer;" data-goto="${c.id}">${c.icon} ${esc(catLabel(c))}</div>`).join('') || `<div style="color:var(--text-mute);font-size:12px;">${bt('search.no_results')}</div>`;
        results.querySelectorAll('[data-goto]').forEach(el => el.addEventListener('click', () => { selectCategory(el.dataset.goto); closeModal(); }));
    }
    input.addEventListener('input', doSearch);
    input.focus(); doSearch();
}

function showStatusReport() {
    const l = BIOS.live, b = BIOS.data.browser, h = BIOS.data.hardware;
    openModal(bt('status.title'), `<div class="kv">${kv([
        [bt('status.datetime'), new Date().toLocaleString()],
        ['CPU', esc(SIM.cpuLabel)], [bt('status.core'), h.cores], ['GPU', esc(h.gpuRenderer)],
        [bt('status.cputemp'), l.cpuTemp.toFixed(1) + '°C'], [bt('status.fan'), Math.round(l.fanRPM) + ' RPM'],
        [bt('status.browser'), esc(b.parsed.browser + ' ' + b.parsed.browserVer)], [bt('status.os'), esc(b.parsed.os)],
        [bt('status.screen'), `${BIOS.data.screen.width}x${BIOS.data.screen.height}`],
        [bt('status.mode'), BIOS.mode], [bt('status.biosver'), SIM.biosVer],
        ['fTPM / CSM / AHCI', [BIOS.settings.fTPM, BIOS.settings.csm, BIOS.settings.ahci].map(x => x ? 'ON' : 'OFF').join(' / ')],
        ['Fast Boot / ErP', [BIOS.settings.fastBoot, BIOS.settings.erp].map(x => x ? 'ON' : 'OFF').join(' / ')]
    ])}</div>`);
}

function openModal(title, bodyHtml) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = bodyHtml;
    document.getElementById('bios-modal').classList.remove('hidden');
}
function closeModal() { if (BIOS.hwTimer) { clearInterval(BIOS.hwTimer); BIOS.hwTimer = null; } document.getElementById('bios-modal').classList.add('hidden'); }

function parseHex(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
    if (!m) return null;
    const n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const toHex = (a) => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mixRgb = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
let _accentBright = '#ff1a0a';
function accentBright() { return _accentBright; }
function applyBiosAccent(hex) {
    const base = parseHex(hex) || [225, 6, 0];
    const bright = mixRgb(base, [255, 255, 255], 0.18);
    const dim = mixRgb(base, [0, 0, 0], 0.6);
    const r = document.documentElement.style, j = (a) => a.map(v => Math.round(v)).join(', ');
    r.setProperty('--accent-rgb', j(base));
    r.setProperty('--accent-bright-rgb', j(bright));
    r.setProperty('--red', toHex(base));
    r.setProperty('--red-bright', toHex(bright));
    r.setProperty('--red-dim', toHex(dim));
    r.setProperty('--red-glow', 'rgba(' + j(bright) + ', 0.55)');
    r.setProperty('--red-soft', 'rgba(' + j(base) + ', 0.12)');
    r.setProperty('--border-red', 'rgba(' + j(base) + ', 0.5)');
    _accentBright = toHex(bright);
    const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.setAttribute('content', toHex(base));
}
function refreshSparks() {
    try {
        if (document.getElementById('cpu-spark') && BIOS.live && BIOS.live.history) drawSpark('cpu-spark', BIOS.live.history.cpuSpeed, accentBright());
    } catch (e) {  }
}

const RGB_PRESETS = ['#e10600', '#00D4FF', '#35d07f', '#ffb020', '#c026d3', '#ffffff'];

function wireFooterToggles() {
    document.getElementById('tg-ftpm').checked = BIOS.settings.fTPM;
    document.getElementById('tg-csm').checked = BIOS.settings.csm;
    document.getElementById('tg-fastboot').checked = BIOS.settings.fastBoot;
    document.getElementById('tg-erp').checked = BIOS.settings.erp;
    document.getElementById('tg-ahci').checked = BIOS.settings.ahci;

    document.getElementById('tg-ftpm').addEventListener('change', e => { BIOS.settings.fTPM = e.target.checked; saveSettings(); toggleToast('fTPM 2.0', e.target.checked); refreshActive(); });
    document.getElementById('tg-csm').addEventListener('change', e => { BIOS.settings.csm = e.target.checked; updateInfoStatic(); saveSettings(); toggleToast('CSM / UEFI', e.target.checked); refreshActive(); });
    document.getElementById('tg-fastboot').addEventListener('change', e => { BIOS.settings.fastBoot = e.target.checked; saveSettings(); toggleToast('Fast Boot', e.target.checked); refreshActive(); });
    document.getElementById('tg-erp').addEventListener('change', e => { BIOS.settings.erp = e.target.checked; saveSettings(); toggleToast('ErP Ready', e.target.checked); refreshActive(); });
    document.getElementById('tg-ahci').addEventListener('change', e => { BIOS.settings.ahci = e.target.checked; saveSettings(); toggleToast(e.target.checked ? 'AHCI' : 'RAID', true); refreshActive(); });

    const rgbHost = document.getElementById('rgb-swatches');
    rgbHost.innerHTML = RGB_PRESETS.map(c => `<span class="rgb-swatch ${c === BIOS.settings.rgb ? 'active' : ''}" style="background:${c};color:${c}" data-color="${c}" tabindex="0" role="button" aria-label="${c}"></span>`).join('');
    rgbHost.querySelectorAll('.rgb-swatch').forEach(el => el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.click(); } }));
    rgbHost.querySelectorAll('.rgb-swatch').forEach(el => el.addEventListener('click', () => {
        BIOS.settings.rgb = el.dataset.color;
        rgbHost.querySelectorAll('.rgb-swatch').forEach(s => s.classList.toggle('active', s === el));
        applyBiosAccent(el.dataset.color);
        BIOS.rgbDirty = true;
        refreshSparks();
        saveSettings();
    }));
}

function applyRgbToBerkeOSTheme(hex) {
    try {
        const KEY = 'berkeos_window_theme';
        const current = JSON.parse(localStorage.getItem(KEY) || '{}');
        const merged = { colorHex: hex, opacity: current.opacity ?? 92, blur: current.blur ?? 30 };
        localStorage.setItem(KEY, JSON.stringify(merged));
    } catch (e) {  }
}


function bl(tr, en, de, fr) { return ({ tr: tr, en: en, de: de, fr: fr })[BIOS.lang] || tr; }
function refreshActive() { const el = document.getElementById('bios-detail'); if (el && BIOS.activeCategory !== 'filemgr' && BIOS.activeCategory !== 'reset') { selectCategory(BIOS.activeCategory); } }
function toggleToast(name, on) {
    let t = document.getElementById('bios-toast');
    if (!t) { t = document.createElement('div'); t.id = 'bios-toast'; document.body.appendChild(t); }
    t.textContent = name + ': ' + (on ? bt('common.on') : bt('common.off'));
    t.classList.add('show');
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 1600);
}

function applyFlashedVersion() {
    if (BIOS.settings.biosVer) {
        SIM.biosVer = BIOS.settings.biosVer + ' (Build ' + (BIOS.settings.biosDate || BIOS.build).replace(/\//g, '.') + ')';
        BIOS.version = BIOS.settings.biosVer;
        if (BIOS.settings.biosDate) SIM.biosDate = BIOS.settings.biosDate;
    }
}
function nextBiosVersion() {
    const m = /v(\d+)\.(\d+)/.exec(BIOS.version) || [0, 7, 0];
    return 'v' + m[1] + '.' + String(parseInt(m[2], 10) + 1).padStart(2, '0');
}

function openMFlash() {
    const next = nextBiosVersion();
    const today = new Date();
    const dstr = String(today.getDate()).padStart(2, '0') + '/' + String(today.getMonth() + 1).padStart(2, '0') + '/' + today.getFullYear();
    openModal('M-Flash', `
        <div class="kv">${kv([
            [bl('Mevcut sürüm', 'Current version', 'Aktuelle Version', 'Version actuelle'), esc(SIM.biosVer)],
            [bl('Hedef sürüm', 'Target version', 'Zielversion', 'Version cible'), `<span id="mf-target">${next}</span> (${dstr})`]
        ])}</div>
        <p style="font-size:12.5px;color:var(--text-dim);line-height:1.6;margin:12px 0 8px;">${bl('İstersen diskinden bir .rom / .bin dosyası seç (adında vX.YY geçiyorsa o sürüm kullanılır). Seçmezsen en son sürüm yazılır.', 'Optionally pick a .rom / .bin file (a vX.YY in its name is used as the version). Otherwise the latest version is flashed.', 'Optional eine .rom / .bin Datei wählen (vX.YY im Namen wird als Version genutzt). Sonst wird die neueste Version geflasht.', 'Choisissez éventuellement un fichier .rom / .bin (un vX.YY dans le nom sert de version). Sinon la dernière version est écrite.')}</p>
        <input type="file" id="mf-file" accept=".rom,.bin,.cap,.fd" style="font-size:12px;color:var(--text-dim);max-width:100%;">
        <div id="mf-file-info" style="font-size:12px;color:var(--text-dim);margin-top:6px;min-height:16px;"></div>
        <div class="bar" style="margin-top:12px;"><div class="bar-fill" id="mf-bar" style="width:0%"></div></div>
        <div id="mf-status" style="font-size:12.5px;color:var(--text-dim);margin-top:6px;min-height:18px;"></div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:12px;">
            <button class="detail-btn primary" id="mf-go">${biosIcon('zap')} ${bl('Flash başlat', 'Start flash', 'Flash starten', 'Lancer le flash')}</button>
            <button class="detail-btn" id="mf-defaults">${biosIcon('rotate-ccw')} ${bl('Varsayılan ayarları yükle', 'Load default settings', 'Standardeinstellungen laden', 'Charger les réglages par défaut')}</button>
        </div>`);
    let fileVer = null;
    document.getElementById('mf-file').addEventListener('change', (e) => {
        const f = e.target.files && e.target.files[0];
        const info = document.getElementById('mf-file-info');
        if (!f) { fileVer = null; info.textContent = ''; return; }
        const m = /v(\d+)\.(\d{1,2})/i.exec(f.name);
        fileVer = m ? 'v' + m[1] + '.' + m[2].padStart(2, '0') : null;
        info.textContent = f.name + ' — ' + fmtBytes(f.size) + (fileVer ? ' → ' + fileVer : '');
        if (fileVer) document.getElementById('mf-target').textContent = fileVer;
    });
    document.getElementById('mf-defaults').addEventListener('click', () => {
        Object.assign(BIOS.settings, { fTPM: true, csm: true, fastBoot: false, erp: true, ahci: true, rgb: '#e10600' });
        BIOS.rgbDirty = true; saveSettings(); applyBiosAccent(BIOS.settings.rgb);
        wireFooterToggles(); updateInfoStatic(); refreshActive();
        document.getElementById('mf-status').textContent = bl('Varsayılan ayarlar yüklendi.', 'Default settings loaded.', 'Standardeinstellungen geladen.', 'Réglages par défaut chargés.');
    });
    document.getElementById('mf-go').addEventListener('click', async (ev) => {
        const btn = ev.currentTarget; btn.disabled = true; btn.style.opacity = .5;
        const bar = document.getElementById('mf-bar'), st = document.getElementById('mf-status');
        const steps = [
            [bl('Doğrulanıyor...', 'Verifying image...', 'Image wird geprüft...', 'Vérification...'), 20],
            [bl('Eski firmware siliniyor...', 'Erasing old firmware...', 'Alte Firmware wird gelöscht...', 'Effacement...'), 45],
            [bl('Yeni firmware yazılıyor...', 'Writing new firmware...', 'Neue Firmware wird geschrieben...', 'Écriture...'), 80],
            [bl('Doğrulama...', 'Verifying write...', 'Schreibvorgang wird geprüft...', 'Contrôle de l\'écriture...'), 100]
        ];
        for (const [txt, pct] of steps) { st.textContent = txt; bar.style.width = pct + '%'; await new Promise(r => setTimeout(r, BIOS.settings.fastBoot ? 250 : 800)); }
        const ver = fileVer || next;
        BIOS.settings.biosVer = ver; BIOS.settings.biosDate = dstr;
        applyFlashedVersion(); saveSettings(); updateInfoStatic(); refreshActive();
        st.innerHTML = '<span style="color:var(--ok,#35d07f);">' + bl('Flash tamamlandı — yeni sürüm: ', 'Flash complete — new version: ', 'Flash abgeschlossen — neue Version: ', 'Flash terminé — nouvelle version : ') + esc(ver) + '</span>';
        btn.disabled = false; btn.style.opacity = 1;
    });
}

function openFavorites() {
    const favs = (BIOS.settings.favorites || []).map(id => CATEGORIES.find(c => c.id === id)).filter(Boolean);
    openModal(bl('Favoriler', 'Favorites', 'Favoriten', 'Favoris'), favs.length
        ? `<div style="display:flex;flex-direction:column;gap:6px;">${favs.map(c => `<div class="detail-btn fav-item" data-goto="${c.id}" style="display:flex;align-items:center;gap:8px;cursor:pointer;"><span style="flex:1;">${c.icon} ${esc(catLabel(c))}</span><span class="fav-remove" data-unfav="${c.id}" title="${esc(bt('fav.toggle'))}">${biosIcon('x')}</span></div>`).join('')}</div>`
        : `<p style="font-size:13px;color:var(--text-dim);line-height:1.6;">${bt('fav.empty')}</p>`);
    document.querySelectorAll('#modal-body [data-goto]').forEach(el => el.addEventListener('click', (e) => {
        const un = e.target.closest('[data-unfav]');
        if (un) { toggleFav(un.dataset.unfav); openFavorites(); return; }
        closeModal(); selectCategory(el.dataset.goto);
    }));
}
function toggleFav(id) {
    const f = BIOS.settings.favorites = BIOS.settings.favorites || [];
    const i = f.indexOf(id);
    if (i >= 0) f.splice(i, 1); else f.push(id);
    saveSettings(); buildMenu();
    document.querySelectorAll('.fav-star').forEach(b => b.classList.toggle('on', isFav(b.dataset.fav)));
}

function openHwMonitor() {
    const l = BIOS.live, h = BIOS.data.hardware || {}, bat = (BIOS.data.battery || {});
    openModal('Hardware Monitor', `
        <div id="hw-kv"></div>
        ${sparkBlock('hw-spark-temp', bl('CPU Sıcaklığı', 'CPU Temp', 'CPU-Temperatur', 'Temp. CPU'), l.cpuTemp.toFixed(1) + ' °C')}
        ${sparkBlock('hw-spark-fan', bl('Fan Hızı', 'Fan Speed', 'Lüfterdrehzahl', 'Vitesse ventilateur'), Math.round(l.fanRPM) + ' RPM')}
        ${sparkBlock('hw-spark-cpu', bl('CPU Hızı', 'CPU Speed', 'CPU-Takt', 'Fréquence CPU'), l.cpuSpeed.toFixed(2) + ' GHz')}`);
    const paint = () => {
        const L = BIOS.live;
        const host = document.getElementById('hw-kv'); if (!host) return;
        host.innerHTML = kv([
            ['CPU', esc(SIM.cpuLabel)],
            [bl('CPU Sıcaklığı', 'CPU Temp', 'CPU-Temperatur', 'Temp. CPU'), L.cpuTemp.toFixed(1) + ' °C'],
            [bl('Anakart Sıcaklığı', 'Motherboard Temp', 'Mainboard-Temperatur', 'Temp. carte mère'), L.mbTemp.toFixed(1) + ' °C'],
            [bl('Fan', 'Fan', 'Lüfter', 'Ventilateur'), Math.round(L.fanRPM) + ' RPM'],
            ['VCore', L.vcore.toFixed(3) + ' V'],
            [bl('Çekirdek', 'Cores', 'Kerne', 'Cœurs'), h.cores || navigator.hardwareConcurrency || '—'],
            [bl('RAM (tarayıcı)', 'RAM (browser)', 'RAM (Browser)', 'RAM (navigateur)'), navigator.deviceMemory ? '≥ ' + navigator.deviceMemory + ' GB' : '—'],
            [bl('Pil', 'Battery', 'Akku', 'Batterie'), bat.supported ? Math.round(bat.level * 100) + '%' + (bat.charging ? ' ⚡' : '') : '—']
        ]);
        setText('hw-spark-temp-val', L.cpuTemp.toFixed(1) + ' °C');
        setText('hw-spark-fan-val', Math.round(L.fanRPM) + ' RPM');
        setText('hw-spark-cpu-val', L.cpuSpeed.toFixed(2) + ' GHz');
        drawSpark('hw-spark-temp', L.history.cpuTemp, '#ffb020');
        drawSpark('hw-spark-fan', L.history.fanRPM, '#6fb7ff');
        drawSpark('hw-spark-cpu', L.history.cpuSpeed, accentBright());
    };
    paint();
    if (BIOS.hwTimer) clearInterval(BIOS.hwTimer);
    BIOS.hwTimer = setInterval(paint, 1200);
}

function wireFooterButtons() {
    document.getElementById('btn-mflash')?.addEventListener('click', openMFlash);
    document.getElementById('btn-favorites')?.addEventListener('click', openFavorites);
    document.getElementById('btn-hwmon')?.addEventListener('click', openHwMonitor);
    document.getElementById('bios-detail')?.addEventListener('click', (e) => {
        const b = e.target.closest('.fav-star'); if (b) toggleFav(b.dataset.fav);
    });
}

const SETTINGS_KEY = 'berkeos_bios_settings';
function saveSettings() {
    try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify({ settings: BIOS.settings, bootPriority: BIOS.bootPriority, mode: BIOS.mode }));
    } catch (e) {  }
}
function loadSettings() {
    try {
        const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
        if (saved) {
            Object.assign(BIOS.settings, saved.settings || {});
            if (Array.isArray(saved.bootPriority) && saved.bootPriority.length) BIOS.bootPriority = saved.bootPriority;
            if (saved.mode) BIOS.mode = saved.mode;
        }
    } catch (e) {  }
}

function saveAndBoot() {
    saveSettings();
    if (BIOS.rgbDirty && BIOS.settings.rgb) applyRgbToBerkeOSTheme(BIOS.settings.rgb);
    document.title = 'BerkeOS...';
    window.location.href = '../index.html';
}

function wireKeyboard() {
    document.addEventListener('keydown', (e) => {
        if (!document.getElementById('bios-root') || document.getElementById('bios-root').classList.contains('hidden')) return;
        if (e.ctrlKey || e.altKey || e.metaKey) return;
        if (e.key === 'F7') { e.preventDefault(); toggleMode(); }
        else if (e.key === 'F10' || (e.key.toLowerCase() === 'x' && !isTypingInInput(e))) { e.preventDefault(); saveAndBoot(); }
        else if (e.key === 'F12') { e.preventDefault(); showStatusReport(); }
        else if (e.key === 'Escape') { closeModal(); }
    });
    document.getElementById('modal-close')?.addEventListener('click', closeModal);
    document.getElementById('bios-modal')?.addEventListener('click', (e) => { if (e.target.id === 'bios-modal') closeModal(); });
}

function isTypingInInput(e) {
    const tag = (e.target.tagName || '').toLowerCase();
    return tag === 'input' || tag === 'textarea';
}

async function bootSequence() {
    loadSettings();
    applyFlashedVersion();
    applyBiosAccent(BIOS.settings.rgb);
    try {
        if (typeof VirtualFS !== 'undefined') {
            await VirtualFS.load();
            BIOS.fmLoaded = true;
        }
    } catch (e) {
        console.error(bt('boot.vfs_load_error'), e);
        BIOS.fmLoaded = false;
    }
    BootLog.init();
    BootLog.info(bt('boot.firmware_init', { ver: BIOS.version }));
    await BootLog.delay(BIOS.settings.fastBoot ? 20 : 150);
    BootLog.ok(bt('boot.microcode'));
    await BootLog.delay(BIOS.settings.fastBoot ? 20 : 120);
    BootLog.ok(bt('boot.mb', { mb: SIM.mbModel }));
    await collectAll();
    await BootLog.delay(BIOS.settings.fastBoot ? 100 : 400);
    revealBiosRoot();
}

function revealBiosRoot() {
    document.getElementById('boot-log-overlay').classList.add('hidden');
    const root = document.getElementById('bios-root');
    root.classList.remove('hidden');
    updateInfoStatic();
    buildMenu();
    renderBootPriority();
    selectCategory(BIOS.activeCategory);
    startLiveLoop();
    wireTopbar();
    wireFooterToggles();
    wireFooterButtons();
    wireKeyboard();
}

document.addEventListener('DOMContentLoaded', bootSequence);
