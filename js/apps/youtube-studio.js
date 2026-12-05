
const CR_STR = {
    tr: {
        min_u: 'dk', my_account: 'Hesabım', studio: 'YouTube Studio', studio_s: 'Studio', create: 'Oluştur', upload_video: 'Video yükle',
        sim_note: 'Bu bir simülasyondur: videon gerçekten yüklenmez, izlenme/beğeni/abone sayıları BerkeOS içinde üretilir.',
        wz_title: 'Kanalını oluştur', wz_sub: 'Kendi simüle YouTube kanalını aç. Hiçbir şey gerçek YouTube hesabına işlenmez.',
        wz_name: 'Kanal adı', wz_handle: 'Kanal kimliği (@)', wz_desc: 'Kanal açıklaması', wz_desc_ph: 'Kanalın ne hakkında?',
        wz_key_title: 'Groq API anahtarı', wz_key_desc: 'Videolarına gelen yorumları Groq yazar: videonun başlığına/açıklamasına göre izleyici yorumları üretir. Anahtarı console.groq.com/keys adresinden ücretsiz alabilirsin.',
        wz_key_have: 'BerkeAI\'de kayıtlı bir Groq anahtarın var; alanı boş bırakırsan o kullanılır.',
        wz_key_none: 'Boş bırakırsan yorumlar hazır şablonlardan gelir (Studio > Ayarlar\'dan sonra da ekleyebilirsin).',
        wz_create: 'Kanalı oluştur', wz_testing: 'Anahtar deneniyor…', wz_bad_key: 'Groq anahtarı geçersiz görünüyor (401/403). Düzelt ya da boş bırak.',
        wz_bad_name: 'Kanal adı 1–50 karakter olmalı.', wz_bad_handle: 'Kimlik 3–30 karakter: küçük harf, rakam, _ . -',
        wz_created: 'Kanalın hazır! İlk videonu yükle.',
        subs_n: '{n} abone', videos_n: '{n} video', views_n: '{n} görüntüleme', tab_videos: 'Videolar', tab_about: 'Hakkında',
        open_studio: 'Studio\'yu aç', no_videos: 'Henüz video yok', no_videos_hint: 'İlk videonu yükleyerek başla.',
        joined: 'Katılma', total_views: 'Toplam görüntüleme', short: 'Short', private: 'Özel', unlisted: 'Liste dışı', public: 'Herkese açık',
        up_title: 'Video yükle', up_drop: 'Bir video dosyası seç (isteğe bağlı)', up_pick: 'Dosya seç', up_demo: 'Dosyasız devam et',
        up_note: 'Dosya hiçbir yere gönderilmez; yalnızca adı, süresi ve bir kare önizleme olarak okunur.',
        up_details: 'Ayrıntılar', up_title_l: 'Başlık (zorunlu)', up_desc_l: 'Açıklama', up_tags_l: 'Etiketler (virgülle)',
        up_vis: 'Görünürlük', up_type: 'Tür', up_type_auto: 'Otomatik (süreye göre)', up_type_video: 'Video', up_type_short: 'Short',
        up_publish: 'Yayınla', up_cancel: 'İptal', up_back: 'Geri', up_save: 'Kaydet', up_title_req: 'Bir başlık yaz.',
        up_stage1: 'Yükleniyor…', up_stage2: 'İşleniyor (HD)…', up_stage3: 'Kontroller yapılıyor…', up_stage4: 'Yayınlanıyor…',
        up_done: 'Video yayınlandı!', up_done_sub: 'Birazdan ilk izlenmeler gelmeye başlayacak. Şansın yaver gitsin 🍀',
        up_watch: 'Videoyu izle', up_goto_studio: 'Studio\'ya git', up_limit: 'En fazla 40 video tutulabilir; önce birini sil.',
        vis_hint_private: 'Özel videolar hiç izlenmez.', vis_hint_unlisted: 'Liste dışı videolar çok az izlenir.',
        t_dashboard: 'Pano', t_content: 'İçerik', t_analytics: 'Analiz', t_comments: 'Yorumlar', t_promote: 'Tanıt', t_settings: 'Ayarlar',
        d_title: 'Kanal panosu', d_subs: 'Aboneler', d_views: 'Görüntüleme', d_hours: 'İzlenme süresi (saat)', d_coin: 'BerkeCoin',
        d_realtime: 'Gerçek zamanlı', d_last60: 'son {n} güncellemede {v} görüntüleme', d_latest: 'Son videon',
        d_top: 'En çok izlenenler', d_recent_c: 'Son yorumlar', d_none: 'Henüz veri yok.',
        d_partner: 'Ortaklık programı', d_partner_desc: 'Yeterli abone ve izlenme süresine ulaşınca videolar BerkeCoin kazandırır.',
        d_partner_on: 'Ortaklık programındasın: 1000 görüntülemeden ≈ 25 BerkeCoin kazanırsın. Kazanç: {n} BerkeCoin.',
        d_hours_l: 'İzlenme saati', d_subs_l: 'Abone',
        c_title: 'Kanal içeriği', c_video: 'Video', c_vis: 'Görünürlük', c_date: 'Tarih', c_views: 'Görüntüleme', c_comments: 'Yorum', c_likes: 'Beğeni',
        c_edit: 'Düzenle', c_delete: 'Sil', c_promote: 'Tanıt', c_open: 'İzle', c_del_confirm: '"{t}" silinsin mi? Bu işlem geri alınamaz.',
        a_title: 'Kanal analizi', a_all: 'Tüm kanal', a_views: 'Görüntüleme', a_likes: 'Beğeni', a_comments: 'Yorum', a_subs: 'Kazanılan abone',
        a_ratio: 'Beğeni oranı', a_watch: 'Ort. izlenme', a_luck: 'Algoritma ilgisi', a_chart: 'Son {n} güncellemede görüntüleme',
        luck0: 'Düşük', luck1: 'Orta', luck2: 'İyi', luck3: 'Muazzam', luck_hint: 'Görüntüleme; abone sayına, videonun yaşına ve şansa bağlıdır. Açıklama + 3 etiket ve düzenli video yüklemek de işe yarar.',
        m_title: 'Yorumlar', m_none: 'Henüz yorum yok. Videolar izlendikçe gelecek.', m_reply: 'Yanıtla', m_reply_ph: 'Yanıtın…', m_send: 'Gönder',
        m_heart: 'Kalp', m_creator: 'Yazar', m_total: 'Toplam {n} yorum (son {s} gösteriliyor)',
        g_ok: 'Groq yorumları: aktif ({model})', g_nokey: 'Groq anahtarı yok: hazır yorumlar kullanılıyor', g_bad: 'Groq anahtarı geçersiz: hazır yorumlar kullanılıyor',
        g_limit: 'Groq hız sınırı: bir süre hazır yorumlar kullanılacak', g_net: 'Groq\'a ulaşılamadı: hazır yorumlar kullanılıyor', g_idle: 'Groq yorumları: ilk yorum gelince denenecek', g_off: 'Yapay zekâ yorumları kapalı',
        ai_badge: 'Groq',
        p_title: 'Tanıt', p_sub: 'BerkeCoin harcayarak videonun etkileşimini artır. Sonuç şansa göre değişir.', p_balance: 'Bakiyen',
        p_earn: 'Coin kazanmak için Frutiger oyununu oyna.', p_video: '1. Video', p_goal: '2. Hedef', p_amount: '3. Bütçe', p_custom: 'Özel',
        p_goal_views: 'Görüntüleme', p_goal_likes: 'Beğeni', p_goal_subs: 'Abone', p_goal_comments: 'Yorum',
        p_rate: '1 BerkeCoin ≈ {n} {u}', p_est: 'Tahmini sonuç: {a} – {b} {u}', p_go: 'Tanıtımı başlat ({n} BerkeCoin)',
        p_nobalance: 'Yeterli BerkeCoin yok. Frutiger oyununda coin topla!', p_min: 'En az 10 BerkeCoin harca.', p_novideo: 'Tanıtmak için önce herkese açık / liste dışı bir video yükle.',
        p_started: 'Tanıtım başladı!', p_camps: 'Tanıtımlar', p_none: 'Henüz tanıtım yok.', p_done: 'Tamamlandı', p_running: 'Sürüyor', p_delivered: '{d} / {t}',
        p_done_n: '"{t}" tanıtımı bitti: +{n} {u}',
        u_views: 'görüntüleme', u_likes: 'beğeni', u_subs: 'abone', u_comments: 'yorum',
        s_title: 'Kanal ayarları', s_save: 'Kaydet', s_saved: 'Kaydedildi', s_ai: 'Yapay zekâ (Groq) yorumları', s_ai_desc: 'Açıkken yorumları Groq üretir. Kapalıyken hazır şablonlar kullanılır.',
        s_key: 'Groq API anahtarı', s_key_ph: 'gsk_…', s_key_save: 'Kaydet ve dene', s_key_clear: 'Anahtarı sil', s_key_ok: 'Anahtar çalışıyor ✔', s_key_cleared: 'Anahtar silindi.',
        s_danger: 'Tehlikeli bölge', s_reset: 'Kanalı sil', s_reset_desc: 'Kanalı, tüm videoları ve istatistikleri siler. BerkeCoin bakiyen etkilenmez.', s_reset_confirm: 'Kanal ve tüm videoların silinsin mi? Geri alınamaz.',
        w_play: 'Oynat', w_replay: 'Tekrar oynat', w_sim: 'Simüle video — gerçek video dosyası saklanmaz', w_edit: 'Studio\'da düzenle', w_analytics: 'Analiz',
        w_comments: '{n} yorum', w_add: 'Kanal olarak yorum yap…', w_views: '{n} görüntüleme', w_owner_hint: 'Kendi izlemelerin sayılmaz.',
        n_pub: 'Yayınlandı: "{t}"', n_viral: '🔥 "{t}" patlıyor! İzlenmeler fırladı.', n_views: '"{t}" {n} görüntülemeye ulaştı!', n_subs: 'Kanalın {n} aboneye ulaştı!',
        n_comments: 'Videolarına yeni yorumlar geldi.', n_away: 'Sen yokken: +{v} görüntüleme, +{s} abone, +{l} beğeni.', n_partner: '🎉 Ortaklık programına katıldın! Artık video başına BerkeCoin kazanırsın.',
        n_camp: 'Tanıtım başladı: "{t}"',
        t_deals: 'Sponsorluklar', dl_title: 'Sponsorluk teklifleri', dl_sub: 'Kanalın büyüdükçe markalar sana sponsorlu video teklif eder. Kabul edersen BerkeCoin + ekstra izlenme, beğeni ve yorum gelir.',
        dl_none: 'Şu an teklif yok. Kanalını büyüt: {n} aboneden sonra markalar seni fark eder.', dl_offer: '{b} sana sponsorlu video teklif ediyor', dl_pay: 'Ödeme', dl_boost: 'Ekstra etkileşim', dl_accept: 'Kabul et', dl_decline: 'Reddet',
        dl_left: '{m} dk {s} sn kaldı', dl_hist: 'Kabul edilenler', dl_hist_none: 'Henüz sponsorlu video yok.', dl_sponsored: 'Sponsorlu', dl_expired: 'Teklif süresi doldu.',
        n_offer: '💼 {b} sana sponsorluk teklif etti! Studio > Sponsorluklar', n_deal: '{b} sponsorluğu kabul edildi: +{n} BerkeCoin', dl_video_t: ['{b} ile bir hafta', '{b} inceleme: gerçekten değer mi?', 'Bu sponsorlu video için {b} sağ olsun', '{b} deneyimim (sponsorlu)'],
        dl_desc: 'Bu video {b} sponsorluğunda hazırlanmıştır. (Simülasyon)', dl_tag: 'sponsorlu',
        fb: ['Çok güzel olmuş 👏', 'Bunu bekliyordum, teşekkürler!', 'Devamını getir lütfen', 'İlk yorum! 🥇', 'Süper video, abone oldum', 'Emeğine sağlık 💪', 'Bu kanal daha çok izlenmeli', 'Müzik/montaj çok iyi', 'Hocam bunun devamı gelir mi?', 'Beğendim 👍', '😂😂', 'Algoritma beni buraya getirdi, iyi ki gelmişim', 'Kalite harika', 'Bunu arkadaşlarıma da yolladım', 'Tam aradığım içerik'],
        fb_t: ['"{t}" çok iyi olmuş', '"{t}" için teşekkürler 🙏', '"{t}" bayıldım!', 'Bu "{t}" videosu favorim oldu']
    },
    en: {
        min_u: 'min', my_account: 'Your channel', studio: 'YouTube Studio', studio_s: 'Studio', create: 'Create', upload_video: 'Upload video',
        sim_note: 'This is a simulation: your video is never really uploaded; views, likes and subscribers are generated inside BerkeOS.',
        wz_title: 'Create your channel', wz_sub: 'Open your own simulated YouTube channel. Nothing is sent to a real YouTube account.',
        wz_name: 'Channel name', wz_handle: 'Handle (@)', wz_desc: 'Channel description', wz_desc_ph: 'What is your channel about?',
        wz_key_title: 'Groq API key', wz_key_desc: 'Groq writes the comments on your videos: it generates viewer comments based on each video\'s title and description. Get a free key at console.groq.com/keys.',
        wz_key_have: 'A Groq key is already saved in BerkeAI; leave this empty to use it.',
        wz_key_none: 'If left empty, ready-made template comments are used (you can add a key later in Studio > Settings).',
        wz_create: 'Create channel', wz_testing: 'Testing key…', wz_bad_key: 'The Groq key looks invalid (401/403). Fix it or leave it empty.',
        wz_bad_name: 'Channel name must be 1–50 characters.', wz_bad_handle: 'Handle: 3–30 chars, lowercase letters, digits, _ . -',
        wz_created: 'Your channel is ready! Upload your first video.',
        subs_n: '{n} subscribers', videos_n: '{n} videos', views_n: '{n} views', tab_videos: 'Videos', tab_about: 'About',
        open_studio: 'Open Studio', no_videos: 'No videos yet', no_videos_hint: 'Start by uploading your first video.',
        joined: 'Joined', total_views: 'Total views', short: 'Short', private: 'Private', unlisted: 'Unlisted', public: 'Public',
        up_title: 'Upload video', up_drop: 'Choose a video file (optional)', up_pick: 'Select file', up_demo: 'Continue without a file',
        up_note: 'The file is not sent anywhere; only its name, length and one preview frame are read.',
        up_details: 'Details', up_title_l: 'Title (required)', up_desc_l: 'Description', up_tags_l: 'Tags (comma separated)',
        up_vis: 'Visibility', up_type: 'Type', up_type_auto: 'Automatic (by length)', up_type_video: 'Video', up_type_short: 'Short',
        up_publish: 'Publish', up_cancel: 'Cancel', up_back: 'Back', up_save: 'Save', up_title_req: 'Enter a title.',
        up_stage1: 'Uploading…', up_stage2: 'Processing (HD)…', up_stage3: 'Running checks…', up_stage4: 'Publishing…',
        up_done: 'Video published!', up_done_sub: 'The first views will start rolling in shortly. Good luck 🍀',
        up_watch: 'Watch video', up_goto_studio: 'Go to Studio', up_limit: 'You can keep at most 40 videos; delete one first.',
        vis_hint_private: 'Private videos get no views.', vis_hint_unlisted: 'Unlisted videos get very few views.',
        t_dashboard: 'Dashboard', t_content: 'Content', t_analytics: 'Analytics', t_comments: 'Comments', t_promote: 'Promote', t_settings: 'Settings',
        d_title: 'Channel dashboard', d_subs: 'Subscribers', d_views: 'Views', d_hours: 'Watch time (hours)', d_coin: 'BerkeCoin',
        d_realtime: 'Realtime', d_last60: '{v} views in the last {n} updates', d_latest: 'Latest video',
        d_top: 'Top videos', d_recent_c: 'Recent comments', d_none: 'No data yet.',
        d_partner: 'Partner program', d_partner_desc: 'Reach enough subscribers and watch time and your videos earn BerkeCoin.',
        d_partner_on: 'You are in the partner program: about 25 BerkeCoin per 1,000 views. Earned: {n} BerkeCoin.',
        d_hours_l: 'Watch hours', d_subs_l: 'Subscribers',
        c_title: 'Channel content', c_video: 'Video', c_vis: 'Visibility', c_date: 'Date', c_views: 'Views', c_comments: 'Comments', c_likes: 'Likes',
        c_edit: 'Edit', c_delete: 'Delete', c_promote: 'Promote', c_open: 'Watch', c_del_confirm: 'Delete "{t}"? This cannot be undone.',
        a_title: 'Channel analytics', a_all: 'Whole channel', a_views: 'Views', a_likes: 'Likes', a_comments: 'Comments', a_subs: 'Subscribers gained',
        a_ratio: 'Like ratio', a_watch: 'Avg. watch', a_luck: 'Algorithm interest', a_chart: 'Views over the last {n} updates',
        luck0: 'Low', luck1: 'Medium', luck2: 'Good', luck3: 'Outstanding', luck_hint: 'Views depend on your subscriber count, the video\'s age and luck. A description plus 3 tags and uploading regularly also help.',
        m_title: 'Comments', m_none: 'No comments yet. They arrive as videos get watched.', m_reply: 'Reply', m_reply_ph: 'Your reply…', m_send: 'Send',
        m_heart: 'Heart', m_creator: 'Creator', m_total: '{n} comments in total (showing the latest {s})',
        g_ok: 'Groq comments: active ({model})', g_nokey: 'No Groq key: using ready-made comments', g_bad: 'Groq key invalid: using ready-made comments',
        g_limit: 'Groq rate limit: ready-made comments for a while', g_net: 'Could not reach Groq: using ready-made comments', g_idle: 'Groq comments: will be tried when the first comment arrives', g_off: 'AI comments are off',
        ai_badge: 'Groq',
        p_title: 'Promote', p_sub: 'Spend BerkeCoin to boost a video\'s engagement. Results vary with luck.', p_balance: 'Your balance',
        p_earn: 'Play the Frutiger game to earn coins.', p_video: '1. Video', p_goal: '2. Goal', p_amount: '3. Budget', p_custom: 'Custom',
        p_goal_views: 'Views', p_goal_likes: 'Likes', p_goal_subs: 'Subscribers', p_goal_comments: 'Comments',
        p_rate: '1 BerkeCoin ≈ {n} {u}', p_est: 'Estimated result: {a} – {b} {u}', p_go: 'Start promotion ({n} BerkeCoin)',
        p_nobalance: 'Not enough BerkeCoin. Collect coins in the Frutiger game!', p_min: 'Spend at least 10 BerkeCoin.', p_novideo: 'Upload a public or unlisted video first to promote it.',
        p_started: 'Promotion started!', p_camps: 'Promotions', p_none: 'No promotions yet.', p_done: 'Completed', p_running: 'Running', p_delivered: '{d} / {t}',
        p_done_n: 'Promotion for "{t}" finished: +{n} {u}',
        u_views: 'views', u_likes: 'likes', u_subs: 'subscribers', u_comments: 'comments',
        s_title: 'Channel settings', s_save: 'Save', s_saved: 'Saved', s_ai: 'AI (Groq) comments', s_ai_desc: 'When on, Groq writes the comments. When off, ready-made templates are used.',
        s_key: 'Groq API key', s_key_ph: 'gsk_…', s_key_save: 'Save and test', s_key_clear: 'Delete key', s_key_ok: 'Key works ✔', s_key_cleared: 'Key deleted.',
        s_danger: 'Danger zone', s_reset: 'Delete channel', s_reset_desc: 'Deletes the channel, all videos and stats. Your BerkeCoin balance is not affected.', s_reset_confirm: 'Delete the channel and all videos? This cannot be undone.',
        w_play: 'Play', w_replay: 'Replay', w_sim: 'Simulated video — no real video file is stored', w_edit: 'Edit in Studio', w_analytics: 'Analytics',
        w_comments: '{n} comments', w_add: 'Comment as your channel…', w_views: '{n} views', w_owner_hint: 'Your own views are not counted.',
        n_pub: 'Published: "{t}"', n_viral: '🔥 "{t}" is taking off! Views are surging.', n_views: '"{t}" reached {n} views!', n_subs: 'Your channel reached {n} subscribers!',
        n_comments: 'New comments on your videos.', n_away: 'While you were away: +{v} views, +{s} subscribers, +{l} likes.', n_partner: '🎉 You joined the partner program! Your videos now earn BerkeCoin.',
        n_camp: 'Promotion started: "{t}"',
        t_deals: 'Sponsorships', dl_title: 'Sponsorship offers', dl_sub: 'As your channel grows, brands offer you sponsored videos. Accept and you get BerkeCoin plus extra views, likes and comments.',
        dl_none: 'No offers right now. Grow your channel: brands notice you after {n} subscribers.', dl_offer: '{b} offers you a sponsored video', dl_pay: 'Payment', dl_boost: 'Extra engagement', dl_accept: 'Accept', dl_decline: 'Decline',
        dl_left: '{m} min {s} s left', dl_hist: 'Accepted deals', dl_hist_none: 'No sponsored videos yet.', dl_sponsored: 'Sponsored', dl_expired: 'The offer expired.',
        n_offer: '💼 {b} sent you a sponsorship offer! Studio > Sponsorships', n_deal: '{b} sponsorship accepted: +{n} BerkeCoin', dl_video_t: ['A week with {b}', '{b} review: is it really worth it?', 'Thanks {b} for sponsoring this video', 'My {b} experience (sponsored)'],
        dl_desc: 'This video is sponsored by {b}. (Simulation)', dl_tag: 'sponsored',
        fb: ['Really nice 👏', 'Was waiting for this, thanks!', 'Please make more', 'First! 🥇', 'Great video, subscribed', 'Great work 💪', 'This channel deserves more views', 'The editing is so good', 'Will there be a part 2?', 'Liked 👍', '😂😂', 'The algorithm brought me here, glad it did', 'Awesome quality', 'Sent this to my friends', 'Exactly the content I was looking for'],
        fb_t: ['"{t}" turned out great', 'Thanks for "{t}" 🙏', 'Loved "{t}"!', '"{t}" is my favourite now']
    }
};
function CS(key, vars) {
    const lang = (typeof getCurrentLang === 'function') ? getCurrentLang() : 'tr';
    const pick = (l) => (CR_STR[l] && CR_STR[l][key] !== undefined) ? CR_STR[l][key] : undefined;
    let s = pick(lang);
    if (s === undefined) s = pick('en');
    if (s === undefined) s = pick('tr');
    if (s === undefined) return key;
    if (typeof s === 'string' && vars) for (const k in vars) s = s.split('{' + k + '}').join(vars[k]);
    return s;
}

function crClamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
function crGauss() { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
function crPoisson(l) {
    if (!(l > 0)) return 0;
    if (l < 30) { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= Math.random(); } while (p > L); return k - 1; }
    return Math.max(0, Math.round(l + Math.sqrt(l) * crGauss()));
}
function crPick(a) { return a[Math.floor(Math.random() * a.length)]; }
function crDur(s) { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60, p = n => String(n).padStart(2, '0'); return h ? `${h}:${p(m)}:${p(x)}` : `${m}:${p(x)}`; }
function crN(n) { n = Math.round(n || 0); try { return new Intl.NumberFormat(ytLocale()).format(n); } catch (e) { return String(n); } }
function crId() { return 'bk_' + Math.random().toString(36).slice(2, 10); }
function crIsOwn(id) { return /^bk_/.test(id || ''); }
const CR_NAMES = ['mert', 'elif', 'zeynep', 'can', 'deniz', 'ayse', 'burak', 'selin', 'emre', 'ceren', 'kaan', 'sude', 'ozan', 'ece', 'arda', 'yagmur', 'tuna', 'duru', 'alp', 'mira', 'luna', 'nova', 'pixel', 'byte', 'turbo', 'neo', 'kuzey', 'bulut', 'pelin', 'tolga', 'jake', 'maya', 'leo', 'sam', 'nina'];
function crHandle() { const n = crPick(CR_NAMES); const r = Math.random(); return '@' + n + (r < 0.4 ? Math.floor(Math.random() * 999) : r < 0.6 ? '_' + crPick(CR_NAMES) : r < 0.75 ? '.yt' : ''); }
function crChart(arr, w, h) {
    arr = (arr || []).slice(-60);
    while (arr.length < 2) arr.unshift(0);
    const max = Math.max(1, ...arr), step = w / (arr.length - 1);
    const pts = arr.map((v, i) => `${(i * step).toFixed(1)},${(h - 4 - (v / max) * (h - 12)).toFixed(1)}`);
    return `<svg class="cr-chart" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><polygon class="cr-area" points="0,${h} ${pts.join(' ')} ${w},${h}"/><polyline class="cr-line" points="${pts.join(' ')}"/></svg>`;
}
Object.assign(YT_ICONS, {
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/>',
    chart: '<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
    mega: '<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
    coin: '<circle cx="12" cy="12" r="10"/><path d="M12 6v12"/><path d="M15 9.5a3 3 0 0 0-3-1.5c-1.7 0-3 .9-3 2.2 0 3 6 1.6 6 4.6 0 1.3-1.3 2.2-3 2.2a3 3 0 0 1-3-1.5"/>',
    msg: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    spark: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>',
    layout: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/>'
});

const CrGroq = {
    _key: '', _user: undefined, status: 'idle', model: '', cool: 0, busy: false, nextTry: 0,
    MODELS: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'],
    _lsKey() { return YtStore._k('berkeos_youtube_studio_groq_enc'); },
    _userNow() { return (typeof SystemUsers !== 'undefined') ? SystemUsers.getActiveUsername() : null; },
    async init() {
        const u = this._userNow();
        if (this._user === u) return;
        this._user = u; this._key = ''; this.status = 'idle'; this.cool = 0;
        try {
            const enc = localStorage.getItem(this._lsKey());
            if (enc && typeof SecureStorage !== 'undefined') this._key = (await SecureStorage.decrypt(enc)) || '';
        } catch (e) { this._key = ''; }
    },
    own() { return this._key || ''; },
    key() {
        if (this._key) return this._key;
        try { if (typeof ApiKeyManager !== 'undefined') return (ApiKeyManager.getAll('groq') || [])[0] || ''; } catch (e) {}
        return '';
    },
    hasShared() { try { return typeof ApiKeyManager !== 'undefined' && !!(ApiKeyManager.getAll('groq') || [])[0]; } catch (e) { return false; } },
    async save(k) {
        this._key = (k || '').trim(); this._user = this._userNow(); this.status = 'idle'; this.cool = 0;
        try {
            if (this._key && typeof SecureStorage !== 'undefined') localStorage.setItem(this._lsKey(), await SecureStorage.encrypt(this._key));
            else localStorage.removeItem(this._lsKey());
        } catch (e) {}
    },
    async test(key) {
        try {
            const r = await fetch('https://api.groq.com/openai/v1/models', { headers: { Authorization: 'Bearer ' + key } });
            if (r.status === 401 || r.status === 403) return 'badkey';
            return r.ok ? 'ok' : 'http';
        } catch (e) { return 'network'; }
    },
    langName() { return ({ tr: 'Turkish', en: 'English', de: 'German', fr: 'French' })[getCurrentLang()] || 'English'; },
    async comments(v, n) {
        const key = this.key(); if (!key) throw { code: 'nokey' };
        if (Date.now() < this.cool) throw { code: 'limit' };
        const ch = YtCreator.get().channel || {};
        const sys = 'You write realistic viewer comments for videos on a SIMULATED YouTube clone inside a hobby operating-system project. ' +
            'Reply with ONLY a JSON object of the form {"comments":["...","..."]}. Each comment is written by a different viewer, 1-2 short sentences (some only a few words or emojis), ' +
            'natural, casual, specific to the video\'s topic. Mix: enthusiastic praise, a question about the video, a joke, a request for more, a mild constructive criticism, someone sharing a related experience. ' +
            'No hashtags spam, no links, no real people\'s names, no hate, harassment or slurs.';
        const usr = `Video title: ${String(v.title).slice(0, 120)}\nDescription: ${String(v.desc || '').slice(0, 400) || '(none)'}\nTags: ${(v.tags || []).join(', ') || '(none)'}\nFormat: ${v.kind === 'short' ? 'YouTube Short' : 'regular video'}\nChannel: ${ch.name || ''}\nWrite exactly ${n} different comments in ${this.langName()}.`;
        const order = this.model ? [this.model, ...this.MODELS.filter(m => m !== this.model)] : this.MODELS;
        let lastCode = 'http';
        for (const model of order) {
            let r;
            try {
                r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
                    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
                    body: JSON.stringify({ model, messages: [{ role: 'system', content: sys }, { role: 'user', content: usr }], temperature: 1, max_tokens: 700, response_format: { type: 'json_object' } })
                });
            } catch (e) { this.status = 'net'; throw { code: 'network' }; }
            if (r.status === 401 || r.status === 403) { this.status = 'bad'; throw { code: 'badkey' }; }
            if (r.status === 429) { this.cool = Date.now() + 60000; this.status = 'limit'; throw { code: 'limit' }; }
            if (!r.ok) { lastCode = 'http'; if (r.status === 400 || r.status === 404) continue; this.status = 'net'; throw { code: 'http' }; }
            let list = [];
            try {
                const j = await r.json(), txt = (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '';
                const a = txt.indexOf('{'), b = txt.lastIndexOf('}');
                const o = JSON.parse(txt.slice(a, b + 1));
                list = (Array.isArray(o.comments) ? o.comments : []).map(x => String(x).replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, 300)).filter(Boolean);
            } catch (e) { lastCode = 'parse'; continue; }
            if (!list.length) { lastCode = 'parse'; continue; }
            this.model = model; this.status = 'ok';
            return Array.from(new Set(list)).slice(0, n);
        }
        throw { code: lastCode };
    },
    statusText() {
        const ch = YtCreator.get().channel;
        if (ch && ch.aiOn === false) return CS('g_off');
        if (!this.key()) return CS('g_nokey');
        return ({ ok: CS('g_ok', { model: this.model }), bad: CS('g_bad'), limit: CS('g_limit'), net: CS('g_net') })[this.status] || CS('g_idle');
    },
    statusClass() { return this.status === 'ok' ? 'cr-ok' : (this.status === 'idle' && this.key() ? 'cr-idle' : 'cr-warn'); }
};

const CR_KEY = 'berkeos_youtube_creator';
const CR_MAX_VIDEOS = 40;
const CR_MON_SUBS = 100, CR_MON_HOURS = 50;
const CR_FAME_SUBS = 200;
const CR_BRANDS = [['Spotify', '#1db954'], ['Apple', '#6e6e73'], ['Samsung', '#1428a0'], ['Nike', '#e8590c'], ['Netflix', '#e50914'], ['Google', '#4285f4'], ['Xiaomi', '#ff6900'], ['Steam', '#1b6a9c'], ['Discord', '#5865f2'], ['Coca-Cola', '#d00012']];
const CR_RATES = { views: 20, likes: 4, subs: 0.8, comments: 1.5 };

const YtCreator = {
    _d: null, _user: undefined, _timer: null, _n: 0, _lastCommentNotif: 0, TICK_MS: 4000,
    blank() { return { channel: null, videos: [], campaigns: [], offers: [], deals: [], lastTick: 0 }; },
    get() {
        const u = (typeof SystemUsers !== 'undefined') ? SystemUsers.getActiveUsername() : null;
        if (this._d && this._user === u) return this._d;
        let d = this.blank();
        try { d = Object.assign(d, JSON.parse(localStorage.getItem(YtStore._k(CR_KEY)) || '{}')); } catch (e) {}
        if (!Array.isArray(d.videos)) d.videos = [];
        if (!Array.isArray(d.campaigns)) d.campaigns = [];
        if (!Array.isArray(d.offers)) d.offers = [];
        if (!Array.isArray(d.deals)) d.deals = [];
        this._d = d; this._user = u;
        return d;
    },
    has() { return !!this.get().channel; },
    save() {
        const k = YtStore._k(CR_KEY);
        try { localStorage.setItem(k, JSON.stringify(this._d)); }
        catch (e) {
            this._d.videos.forEach(v => { v.hist = (v.hist || []).slice(-20); if (v.comments.length > 25) v.comments.length = 25; });
            try { localStorage.setItem(k, JSON.stringify(this._d)); } catch (e2) {}
        }
    },
    video(id) { return this.get().videos.find(v => v.id === id); },
    notify(text, icon, vid) {
        const A = YoutubeApp;
        if (A.root && A.root.isConnected) A.addNotif(text, icon || 'bell', vid || ''); else YtStore.notify(text, icon || 'bell', vid || '');
    },
    decay(age) { return 0.1 + 1 / (1 + age / 30); },
    luck(v) { const q = v.q || 1; return q < 0.6 ? 0 : q < 1.2 ? 1 : q < 2.2 ? 2 : 3; },

    makeVideo(o) {
        const d = this.get(), q = crClamp(Math.exp(crGauss() * 0.85), 0.2, 5);
        const tags = (o.tags || []);
        const v = {
            id: crId(), title: o.title, desc: o.desc || '', tags, kind: o.kind, vis: o.vis, dur: o.dur, thumb: o.thumb,
            at: Date.now(), age: 0, views: 0, likes: 0, dislikes: 0, subsGained: 0, commentCount: 0, watchMin: 0,
            comments: [], pool: [], hist: [], liked: false, mile: 0,
            q, lr: crClamp(0.025 + Math.random() * 0.06 + (q > 1.5 ? 0.015 : 0), 0.02, 0.12) * (o.kind === 'short' ? 0.7 : 1),
            sr: (0.004 + Math.random() * 0.026) * (o.kind === 'short' ? 0.35 : 1), cr: (0.002 + Math.random() * 0.012) * (o.kind === 'short' ? 0.4 : 1),
            avgMin: (o.dur / 60) * (0.25 + Math.random() * 0.35),
            seo: (o.desc || '').length >= 40 && tags.length >= 3,
            viralAt: Math.random() < 0.07 ? 2 + Math.floor(Math.random() * 30) : null
        };
        d.videos.unshift(v);
        return v;
    },

    tick(silent) {
        const d = this.get(), ch = d.channel, out = { views: 0, subs: 0, likes: 0, comments: 0 };
        if (!ch) return out;
        ch.mood = crClamp((ch.mood || 1) + crGauss() * 0.05, 0.6, 1.6);
        let chViews = 0;
        d.videos.forEach(v => {
            v.age = (v.age || 0) + 1;
            let views = 0;
            if (v.vis !== 'private') {
                let R = (2.2 + Math.sqrt(ch.subs) * 0.9 + ch.subs * 0.02) * v.q * this.decay(v.age) * ch.mood *
                        (v.vis === 'unlisted' ? 0.08 : 1) * (v.seo ? 1.15 : 1) * (v.kind === 'short' ? 2.2 : 1);
                if (v.viralAt != null && v.age >= v.viralAt && v.age < v.viralAt + 28) {
                    R *= 14 * (1 - (v.age - v.viralAt) / 40);
                    if (v.age === v.viralAt && !silent) this.notify(CS('n_viral', { t: v.title }), 'trend', v.id);
                }
                views = crPoisson(R);
            }
            v.hist.push(views); if (v.hist.length > 90) v.hist.shift();
            chViews += views;
            this.apply(v, { views }, out, silent);
        });
        ch.hist = (ch.hist || []); ch.hist.push(chViews); if (ch.hist.length > 90) ch.hist.shift();
        d.campaigns.forEach(c => {
            if (c.done) return;
            const v = this.video(c.vid);
            if (!v) { c.done = true; return; }
            const step = Math.max(1, Math.round(c.total / c.ticks * (0.6 + Math.random() * 0.8)));
            const n = Math.min(step, c.total - c.delivered);
            c.delivered += n;
            this.apply(v, { [c.goal]: n }, out, silent);
            if (c.delivered >= c.total) {
                c.done = true;
                if (!silent && !c.free) this.notify(CS('p_done_n', { t: v.title, n: crN(c.total), u: CS('u_' + c.goal) }), 'mega', v.id);
            }
        });
        this.maybeOffer(silent);
        if (!ch.monet && ch.subs >= CR_MON_SUBS && ch.watchMin / 60 >= CR_MON_HOURS) { ch.monet = true; if (!silent) this.notify(CS('n_partner'), 'coin'); }
        if (ch.monet && ch.earnAcc >= 1 && typeof BerkeCoin !== 'undefined') {
            const n = Math.floor(ch.earnAcc); ch.earnAcc -= n; ch.earned = (ch.earned || 0) + n; BerkeCoin.add(n);
        }
        if (d.campaigns.length > 30) d.campaigns = d.campaigns.filter(c => !c.done).concat(d.campaigns.filter(c => c.done).slice(-10));
        d.lastTick = Date.now();
        this._n++;
        if (!silent && out.comments > 0 && this._n - this._lastCommentNotif >= 8) { this._lastCommentNotif = this._n; this.notify(CS('n_comments'), 'msg'); }
        if (!silent) {
            this.maybeRefill();
            if (this._n % 3 === 0) this.save();
        }
        return out;
    },

    maybeOffer(silent) {
        const d = this.get(), ch = d.channel, now = Date.now();
        d.offers = d.offers.filter(o => o.exp > now);
        if (ch.subs < CR_FAME_SUBS || d.offers.length >= 3) return;
        if (Math.random() > 0.012 + Math.min(0.03, ch.subs / 150000)) return;
        const taken = new Set(d.offers.map(o => o.brand));
        const pool = CR_BRANDS.filter(b => !taken.has(b[0]));
        if (!pool.length) return;
        const b = crPick(pool), pay = Math.round((40 + Math.sqrt(ch.subs) * 3) * (0.8 + Math.random() * 0.6));
        d.offers.push({ id: Math.random().toString(36).slice(2, 8), brand: b[0], color: b[1], pay, views: pay * 30, likes: pay * 3, comments: pay, exp: now + 8 * 60000 });
        if (!silent) this.notify(CS('n_offer', { b: b[0] }), 'coin');
    },
    acceptOffer(id) {
        const d = this.get(), o = d.offers.find(x => x.id === id);
        if (!o || o.exp < Date.now() || d.videos.length >= CR_MAX_VIDEOS) return null;
        d.offers = d.offers.filter(x => x.id !== id);
        const title = crPick(CS('dl_video_t')).replace(/\{b\}/g, o.brand);
        const v = this.makeVideo({ title, desc: CS('dl_desc', { b: o.brand }), tags: [CS('dl_tag'), o.brand.toLowerCase(), 'review'], kind: 'video', vis: 'public', dur: (4 + Math.floor(Math.random() * 9)) * 60, thumb: crGenThumb(title, false) });
        v.sponsor = o.brand; v.q = crClamp(v.q * 1.5, 0.6, 5); v.seo = true;
        ['views', 'likes', 'comments'].forEach(g => d.campaigns.push({ id: Math.random().toString(36).slice(2, 8), vid: v.id, goal: g, coins: 0, free: true, label: o.brand, total: o[g], delivered: 0, ticks: 14 + Math.floor(Math.random() * 6), at: Date.now(), done: false }));
        d.deals.unshift({ brand: o.brand, color: o.color, pay: o.pay, at: Date.now(), vid: v.id });
        if (d.deals.length > 20) d.deals.length = 20;
        if (typeof BerkeCoin !== 'undefined') BerkeCoin.add(o.pay);
        this.notify(CS('n_deal', { b: o.brand, n: o.pay }), 'coin', v.id);
        this.save();
        if (v.pool.length < 3) this.refill(v);
        return v;
    },

    apply(v, delta, out, silent) {
        const ch = this.get().channel;
        let views = delta.views || 0, likes = delta.likes || 0, subs = delta.subs || 0, cm = delta.comments || 0;
        if (views > 0) {
            likes += crPoisson(views * v.lr);
            v.dislikes += crPoisson(views * v.lr * 0.07);
            subs += crPoisson(views * v.sr / (1 + ch.subs / 3000));
            cm += crPoisson(views * v.cr);
            const before = v.views; v.views += views; ch.views += views; ch.watchMin += views * v.avgMin; v.watchMin += views * v.avgMin;
            if (ch.monet) ch.earnAcc = (ch.earnAcc || 0) + views * 0.025;
            const marks = [100, 1000, 10000, 100000, 1000000];
            marks.forEach(m => { if (before < m && v.views >= m && !silent) this.notify(CS('n_views', { t: v.title, n: crN(m) }), 'eye', v.id); });
        }
        if (likes > 0) v.likes += likes;
        if (subs > 0) {
            const before = ch.subs; ch.subs += subs; v.subsGained += subs;
            [10, 50, 100, 500, 1000, 5000, 10000, 100000].forEach(m => { if (before < m && ch.subs >= m && !silent) this.notify(CS('n_subs', { n: crN(m) }), 'userplus'); });
        }
        if (cm > 0) { v.commentCount += cm; this.spawnComments(v, Math.min(cm, 5)); }
        out.views += views; out.likes += likes; out.subs += subs; out.comments += cm;
    },
    spawnComments(v, n) {
        const ch = this.get().channel;
        for (let i = 0; i < n; i++) {
            const ai = v.pool.length > 0;
            const text = ai ? v.pool.shift() : (Math.random() < 0.4 ? crPick(CS('fb_t')).replace('{t}', v.title.slice(0, 40)) : crPick(CS('fb')));
            v.comments.unshift({ id: Math.random().toString(36).slice(2, 9), author: crHandle(), text, at: Date.now() - Math.floor(Math.random() * 3000), likes: crPoisson(Math.random() < 0.2 ? 6 : 0.6), ai, heart: false, reply: null });
        }
        if (v.comments.length > 80) {
            let i = v.comments.length - 1;
            while (v.comments.length > 80 && i >= 0) { const c = v.comments[i]; if (!c.mine && !c.heart && !c.reply) v.comments.splice(i, 1); i--; }
        }
    },
    maybeRefill() {
        const ch = this.get().channel;
        if (!ch || ch.aiOn === false || CrGroq.busy || Date.now() < CrGroq.nextTry || !CrGroq.key()) return;
        const v = this.get().videos.find(x => x.vis !== 'private' && x.pool.length < 3 && (x.hist.slice(-5).reduce((a, b) => a + b, 0) > 0 || x.age < 6));
        if (v) this.refill(v);
    },
    async refill(v) {
        if (CrGroq.busy) return;
        CrGroq.busy = true; CrGroq.nextTry = Date.now() + 20000;
        try {
            const list = await CrGroq.comments(v, 8);
            if (this.video(v.id)) { v.pool.push(...list); this.save(); }
        } catch (e) { CrGroq.nextTry = Date.now() + (e.code === 'limit' ? 60000 : 45000); }
        CrGroq.busy = false;
        const R = YoutubeApp.root, ae = document.activeElement;
        if (R && R.isConnected && YoutubeApp.view === 'studio' && YoutubeApp.params.tab === 'settings' && !(ae && R.contains(ae) && /^(INPUT|TEXTAREA)$/.test(ae.tagName))) YoutubeApp.crRenderTab(true);
    },

    attach() {
        this.detach(true);
        CrGroq.init();
        const d = this.get();
        if (d.channel && d.lastTick) {
            const n = Math.min(Math.floor((Date.now() - d.lastTick) / this.TICK_MS), 120);
            if (n >= 3) {
                const tot = { views: 0, subs: 0, likes: 0 };
                for (let i = 0; i < n; i++) { const o = this.tick(true); tot.views += o.views; tot.subs += o.subs; tot.likes += o.likes; }
                this.save();
                if (tot.views > 0) this.notify(CS('n_away', { v: crN(tot.views), s: crN(tot.subs), l: crN(tot.likes) }), 'trend');
            }
        }
        this._timer = setInterval(() => {
            if (!YoutubeApp.root || !YoutubeApp.root.isConnected) { this.detach(); return; }
            if (!this.has()) return;
            this.tick(false);
            YoutubeApp.crTickUI();
        }, this.TICK_MS);
        if (!this._coinBound) {
            this._coinBound = true;
            window.addEventListener('berkecoin:change', () => {
                if (YoutubeApp.root && YoutubeApp.root.isConnected) YoutubeApp.root.querySelectorAll('[data-live="coin"]').forEach(el => { el.textContent = crN(BerkeCoin.get()); });
            });
        }
    },
    detach(quiet) {
        if (this._timer) { clearInterval(this._timer); this._timer = null; if (!quiet && this._d) this.save(); }
    }
};

(function () {
    const A = YoutubeApp;
    const chOf = () => YtCreator.get().channel;
    const bal = () => (typeof BerkeCoin !== 'undefined') ? BerkeCoin.get() : 0;
    const chAvatar = (ch, cls) => ytOwnAvatar(ch.name, cls || 'yt-ch-av');

    const _shell = A.shell, _sidebar = A.renderSidebar, _acct = A.renderAcct, _act = A.act, _open = A.openVideo, _go = A.go;

    A.shell = function () {
        _shell.call(this);
        const hr = this.root.querySelector('.yt-hr');
        if (hr) hr.insertAdjacentHTML('afterbegin', `<button class="yt-icon-btn" data-act="cr-upload" title="${ytEsc(CS('create'))}" aria-label="${ytEsc(CS('create'))}">${ytIcon('plus')}</button>`);
    };
    A.renderSidebar = function () {
        _sidebar.call(this);
        const aside = this.root.querySelector('#yt-aside'), v = this.view;
        const hist = aside && aside.querySelector('[data-act="go-list"][data-kind="history"]');
        if (!hist) return;
        const btn = (a, ic, label, on) => `<button class="yt-side-item${on ? ' yt-active' : ''}" data-act="${a}">${ytIcon(ic)}<span>${ytEsc(label)}</span></button>`;
        hist.insertAdjacentHTML('beforebegin',
            btn('cr-mychannel', 'user', CS('my_account'), v === 'mychannel' || v === 'ownwatch') +
            btn('cr-studio', 'layout', CS('studio_s'), v === 'studio'));
    };
    A.renderAcct = function () {
        _acct.call(this);
        const box = this.root.querySelector('#yt-acct');
        const first = box && box.querySelector('[data-act="acct-switch"]');
        if (first) first.insertAdjacentHTML('beforebegin', `<button class="yt-popbtn" data-act="cr-mychannel">${ytIcon('user')}${ytEsc(CS('my_account'))}</button><button class="yt-popbtn" data-act="cr-studio">${ytIcon('layout')}${ytEsc(CS('studio'))}</button>`);
    };
    A.openVideo = function (id) { if (crIsOwn(id)) { this.go('ownwatch', { id }); return; } _open.call(this, id); };
    A.go = function (view, params, noPush) {
        clearInterval(this._crTimer); this._crTimer = null;
        this.crCloseModal();
        return _go.call(this, view, params, noPush);
    };
    A.act = function (el, ev) {
        const a = el.dataset.act;
        if (a && a.indexOf('cr-') === 0) { this.crAct(el, ev); return; }
        return _act.call(this, el, ev);
    };

    A.crAct = function (el, ev) {
        const a = el.dataset.act, D = el.dataset, d = YtCreator.get();
        const R = this.root;
        switch (a) {
            case 'cr-mychannel': this.go('mychannel'); break;
            case 'cr-studio': this.go('studio', { tab: 'dashboard' }); break;
            case 'cr-upload': if (!YtCreator.has()) { this.go('mychannel'); this.toast(CS('wz_sub')); } else this.crUploadOpen(); break;
            case 'cr-open-own': this.go('ownwatch', { id: D.id }); break;
            case 'cr-chtab': this.params.tab = D.tab; this.render(); break;
            case 'cr-tab': this.params.tab = D.tab; this.crRenderTab(false); break;
            case 'cr-wz-create': this.crCreateChannel(); break;
            case 'cr-up-pick': { const f = R.querySelector('#cr-file'); if (f) f.click(); break; }
            case 'cr-up-demo': this.crUp.step = 2; this.crUpRender(); break;
            case 'cr-up-back': this.crUp.step = 1; this.crUpRender(); break;
            case 'cr-up-publish': this.crUpPublish(); break;
            case 'cr-modal-close': this.crCloseModal(); break;
            case 'cr-up-save': this.crUpSaveEdit(); break;
            case 'cr-edit': this.crUploadOpen(D.id); break;
            case 'cr-del': this.crDeleteVideo(D.id); break;
            case 'cr-promote-v': this.params.promo = Object.assign(this.params.promo || {}, { vid: D.id }); this.params.tab = 'promote'; if (this.view === 'studio') this.crRenderTab(false); else this.go('studio', { tab: 'promote', promo: this.params.promo }); break;
            case 'cr-analytics-v': this.go('studio', { tab: 'analytics', av: D.id }); break;
            case 'cr-vis': break;
            case 'cr-heart': { const v = YtCreator.video(D.v), c = v && v.comments.find(x => x.id === D.c); if (c) { c.heart = !c.heart; YtCreator.save(); this.crAfterCommentChange(); } break; }
            case 'cr-cdel': { const v = YtCreator.video(D.v); if (v) { const i = v.comments.findIndex(x => x.id === D.c); if (i >= 0) { v.comments.splice(i, 1); v.commentCount = Math.max(0, v.commentCount - 1); YtCreator.save(); this.crAfterCommentChange(); } } break; }
            case 'cr-reply': { const box = R.querySelector(`.cr-replybox[data-c="${D.c}"]`); if (box) { box.hidden = !box.hidden; const i = box.querySelector('input'); if (i && !box.hidden) i.focus(); } break; }
            case 'cr-reply-send': { const box = el.closest('.cr-replybox'), i = box && box.querySelector('input'); if (i) this.crSendReply(box.dataset.v, box.dataset.c, i.value); break; }
            case 'cr-own-comment': { const i = R.querySelector('#cr-cin'); if (i) this.crOwnComment(i.value); break; }
            case 'cr-play': if (!this._crTimer) this.crPlayOwn(); break;
            case 'cr-own-like': { const v = YtCreator.video(this.params.id); if (v) { v.liked = !v.liked; v.likes += v.liked ? 1 : -1; YtCreator.save(); this.crPaintOwn(); } break; }
            case 'cr-deal-accept': { const v = YtCreator.acceptOffer(D.id); if (v) { this.toast(CS('n_deal', { b: v.sponsor, n: (d.deals[0] || {}).pay || 0 })); this.crRenderTab(true); } else { this.toast(CS('dl_expired')); this.crRenderTab(true); } break; }
            case 'cr-deal-decline': d.offers = d.offers.filter(x => x.id !== D.id); YtCreator.save(); this.crRenderTab(true); break;
            case 'cr-goal': this.params.promo = Object.assign(this.params.promo || {}, { goal: D.goal }); this.crRenderTab(false); break;
            case 'cr-budget': this.params.promo = Object.assign(this.params.promo || {}, { coins: +D.coins }); this.crRenderTab(false); break;
            case 'cr-promo-go': this.crPromoStart(); break;
            case 'cr-set-save': this.crSaveSettings(); break;
            case 'cr-key-save': this.crSaveKey(); break;
            case 'cr-key-clear': CrGroq.save('').then(() => { this.toast(CS('s_key_cleared')); this.crRenderTab(true); }); break;
            case 'cr-ai-toggle': { const ch = chOf(); ch.aiOn = ch.aiOn === false; YtCreator.save(); this.crRenderTab(true); break; }
            case 'cr-reset': this.crResetChannel(); break;
        }
    };

    A.view_mychannel = function (main) {
        if (!YtCreator.has()) { this.crWizard(main); return; }
        const d = YtCreator.get(), ch = d.channel, tab = this.params.tab = this.params.tab || 'videos';
        main.innerHTML = `<div class="yt-page"><div class="yt-banner" style="background:linear-gradient(135deg,${ytColor(ch.name)},${ytColor(ch.name + 'x')})"></div>
            <div class="yt-chead"><div class="yt-avatar-xl" style="background:${ytColor(ch.name)}">${ytOwnAvatar(ch.name, 'yt-av-fill')}</div>
            <div class="yt-chinfo-block"><h1>${ytEsc(ch.name)}</h1>
            <div class="yt-chstats" id="cr-chstats"></div>
            <div class="yt-chdesc">${ytEsc(ch.desc || '')}</div></div>
            <button class="yt-sub" data-act="cr-studio">${ytEsc(CS('open_studio'))}</button><button class="yt-sub yt-on" data-act="cr-upload">${ytEsc(CS('upload_video'))}</button></div>
            <div class="yt-tabs">${['videos', 'about'].map(k => `<button class="yt-tab${k === tab ? ' yt-active' : ''}" data-act="cr-chtab" data-tab="${k}">${ytEsc(CS('tab_' + k))}</button>`).join('')}</div>
            <div class="yt-chpad" id="cr-chbody"></div></div>`;
        this.crPaintChannel();
    };
    A.crPaintChannel = function () {
        const d = YtCreator.get(), ch = d.channel, st = this.root.querySelector('#cr-chstats'), body = this.root.querySelector('#cr-chbody');
        if (!st || !body) return;
        st.textContent = ['@' + ch.handle, CS('subs_n', { n: crN(ch.subs) }), CS('videos_n', { n: d.videos.length })].join(' · ');
        if (this.params.tab === 'about') {
            body.innerHTML = `<div class="yt-about"><h3>${ytEsc(T('about_desc'))}</h3><div class="yt-desc-text">${ytEsc(ch.desc || T('no_desc'))}</div>
                <dl><dt>${ytEsc(CS('joined'))}</dt><dd>${ytEsc(new Date(ch.created).toLocaleDateString(ytLocale(), { year: 'numeric', month: 'long', day: 'numeric' }))}</dd>
                <dt>${ytEsc(CS('total_views'))}</dt><dd>${ytEsc(crN(ch.views))}</dd></dl></div>`;
            return;
        }
        const sig = d.videos.map(v => v.id + v.views + v.vis).join('|');
        if (body.dataset.sig === sig) return;
        body.dataset.sig = sig;
        body.innerHTML = d.videos.length
            ? `<div class="yt-grid">${d.videos.map(v => this.crCardHtml(v)).join('')}</div>`
            : `<div class="yt-empty">${ytIcon('film')}<h2>${ytEsc(CS('no_videos'))}</h2><p>${ytEsc(CS('no_videos_hint'))}</p><button class="yt-btn" data-act="cr-upload">${ytEsc(CS('upload_video'))}</button></div>`;
    };
    A.crCardHtml = function (v) {
        const vis = v.sponsor ? `<span class="cr-vis-badge cr-spon">${ytEsc(CS('dl_sponsored'))}</span>` : v.vis === 'public' ? '' : `<span class="cr-vis-badge">${ytEsc(CS(v.vis))}</span>`;
        return `<div class="yt-card" data-act="cr-open-own" data-id="${ytEsc(v.id)}">
            <div class="yt-thumb"><img src="${ytEsc(v.thumb)}" alt="">${vis}${v.kind === 'short' ? `<span class="cr-short-badge">${ytEsc(CS('short'))}</span>` : ''}<span class="yt-dur">${ytEsc(crDur(v.dur))}</span></div>
            <div class="yt-info"><div class="yt-vtext"><div class="yt-vtitle" title="${ytEsc(v.title)}">${ytEsc(v.title)}</div>
            <div class="yt-vmeta">${ytEsc(T('views', { n: ytCompact(v.views) }))} · ${ytEsc(ytAgo(v.at))}</div></div></div></div>`;
    };

    A.crWizard = function (main) {
        const acc = ytAccount();
        const hint = CrGroq.hasShared() ? CS('wz_key_have') : CS('wz_key_none');
        main.innerHTML = `<div class="yt-page"><div class="yt-settings"><h1>${ytEsc(CS('wz_title'))}</h1><p class="yt-sdesc">${ytEsc(CS('wz_sub'))}</p>
            <div class="yt-group"><h3>${ytIcon('user')} ${ytEsc(CS('wz_name'))}</h3>
                <input type="text" id="cr-wz-name" maxlength="50" value="${ytEsc(acc.display)}">
                <div class="yt-lbl" style="margin:12px 0 6px">${ytEsc(CS('wz_handle'))}</div>
                <input type="text" id="cr-wz-handle" maxlength="30" value="${ytEsc(String(acc.name || 'berke').toLowerCase().replace(/[^a-z0-9_.-]/g, '').slice(0, 30))}">
                <div class="yt-lbl" style="margin:12px 0 6px">${ytEsc(CS('wz_desc'))}</div>
                <input type="text" id="cr-wz-desc" maxlength="300" placeholder="${ytEsc(CS('wz_desc_ph'))}"></div>
            <div class="yt-group"><h3>${ytIcon('key')} ${ytEsc(CS('wz_key_title'))}</h3><p>${ytEsc(CS('wz_key_desc'))}</p>
                <input type="password" id="cr-wz-key" class="yt-mono" placeholder="gsk_…" autocomplete="off"><p style="margin-top:8px">${ytEsc(hint)}</p></div>
            <p class="yt-sdesc">${ytIcon('info', 'cr-inl')} ${ytEsc(CS('sim_note'))}</p>
            <div class="yt-btnrow"><button class="yt-btn" data-act="cr-wz-create">${ytEsc(CS('wz_create'))}</button></div>
            <div class="yt-status" id="cr-wz-status"></div></div></div>`;
    };
    A.crCreateChannel = async function () {
        const R = this.root, st = R.querySelector('#cr-wz-status');
        const show = (c, m) => { st.className = 'yt-status ' + c; st.textContent = m; };
        const name = R.querySelector('#cr-wz-name').value.trim(), handle = R.querySelector('#cr-wz-handle').value.trim().toLowerCase().replace(/^@/, '');
        const desc = R.querySelector('#cr-wz-desc').value.trim().slice(0, 300), key = R.querySelector('#cr-wz-key').value.trim();
        if (!name || name.length > 50) { show('yt-bad', CS('wz_bad_name')); return; }
        if (!/^[a-z0-9_.-]{3,30}$/.test(handle)) { show('yt-bad', CS('wz_bad_handle')); return; }
        if (key) {
            show('yt-info', CS('wz_testing'));
            const res = await CrGroq.test(key);
            if (!R.isConnected || this.view !== 'mychannel') return;
            if (res === 'badkey') { show('yt-bad', CS('wz_bad_key')); return; }
        }
        await CrGroq.save(key);
        const d = YtCreator.get();
        d.channel = { name, handle, desc, created: Date.now(), subs: 0, views: 0, watchMin: 0, mood: 1, monet: false, earned: 0, earnAcc: 0, hist: [], aiOn: true };
        d.lastTick = Date.now();
        YtCreator.save();
        this.toast(CS('wz_created'));
        this.go('studio', { tab: 'dashboard' }, true);
    };

    A.view_studio = function (main) {
        if (!YtCreator.has()) { this.go('mychannel', {}, true); return; }
        const ch = chOf();
        this.params.tab = this.params.tab || 'dashboard';
        const tabs = [['dashboard', 'layout'], ['content', 'film'], ['analytics', 'chart'], ['comments', 'msg'], ['promote', 'mega'], ['deals', 'coin'], ['settings', 'settings']];
        main.innerHTML = `<div class="yt-page cr-studio"><nav class="cr-snav"><div class="cr-schan" data-act="cr-mychannel">${chAvatar(ch)}<div><b>${ytEsc(ch.name)}</b><small>@${ytEsc(ch.handle)}</small></div></div>
            ${tabs.map(([k, ic]) => `<button class="cr-stab" data-act="cr-tab" data-tab="${k}">${ytIcon(ic)}<span>${ytEsc(CS('t_' + k))}${k === 'deals' && YtCreator.get().offers.length ? ` <em class="cr-badge">${YtCreator.get().offers.length}</em>` : ''}</span></button>`).join('')}</nav>
            <section class="cr-sbody" id="cr-sbody"></section></div>`;
        this.crRenderTab(false);
    };
    A.crRenderTab = function (keep) {
        const body = this.root.querySelector('#cr-sbody'); if (!body) return;
        const main = this.root.querySelector('#yt-main'), top = main ? main.scrollTop : 0;
        const tab = this.params.tab || 'dashboard';
        this.root.querySelectorAll('.cr-stab').forEach(b => b.classList.toggle('yt-active', b.dataset.tab === tab));
        const fn = this['crTab_' + tab];
        body.innerHTML = fn ? fn.call(this) : '';
        if (tab === 'comments') this._crSig = this.crCommentSig();
        if (keep && main) main.scrollTop = top;
        else if (main) main.scrollTop = 0;
        if (tab === 'promote') this.crPromoPaint();
    };
    A.crCommentSig = function () { return YtCreator.get().videos.reduce((a, v) => a + v.commentCount + v.comments.length + v.comments.filter(c => c.heart).length, 0); };

    const tile = (label, val, live, sub) => `<div class="cr-tile"><small>${ytEsc(label)}</small><b${live ? ` data-live="${live}"` : ''}>${val}</b>${sub ? `<span>${sub}</span>` : ''}</div>`;

    A.crTab_dashboard = function () {
        const d = YtCreator.get(), ch = d.channel, vids = d.videos;
        const last = vids[0], top = vids.slice().sort((a, b) => b.views - a.views).slice(0, 4);
        const recent = [];
        vids.forEach(v => v.comments.forEach(c => recent.push({ v, c })));
        recent.sort((a, b) => b.c.at - a.c.at);
        const h = ch.watchMin / 60;
        const pct = (x, m) => Math.min(100, Math.round(x / m * 100));
        const partner = ch.monet
            ? `<p>${ytEsc(CS('d_partner_on', { n: crN(ch.earned || 0) }))}</p>`
            : `<p>${ytEsc(CS('d_partner_desc'))}</p>
               <div class="cr-bar-l"><span>${ytEsc(CS('d_subs_l'))}</span><span>${crN(ch.subs)} / ${CR_MON_SUBS}</span></div><div class="cr-bar"><i style="width:${pct(ch.subs, CR_MON_SUBS)}%"></i></div>
               <div class="cr-bar-l"><span>${ytEsc(CS('d_hours_l'))}</span><span>${h.toFixed(1)} / ${CR_MON_HOURS}</span></div><div class="cr-bar"><i style="width:${pct(h, CR_MON_HOURS)}%"></i></div>`;
        const sum60 = (ch.hist || []).slice(-60).reduce((a, b) => a + b, 0);
        return `<div class="cr-head"><h1>${ytEsc(CS('d_title'))}</h1><button class="yt-btn" data-act="cr-upload">${ytIcon('upload')} ${ytEsc(CS('upload_video'))}</button></div>
            <div class="cr-tiles">${tile(CS('d_subs'), crN(ch.subs), 'subs')}${tile(CS('d_views'), crN(ch.views), 'views')}${tile(CS('d_hours'), h.toFixed(1), '')}${tile(CS('d_coin'), crN(bal()), 'coin')}</div>
            <div class="cr-cols">
              <div class="cr-card"><h3>${ytIcon('trend')} ${ytEsc(CS('d_realtime'))}</h3>${crChart(ch.hist, 400, 90)}<small class="cr-dim">${ytEsc(CS('d_last60', { n: Math.min(60, (ch.hist || []).length), v: crN(sum60) }))}</small></div>
              <div class="cr-card"><h3>${ytIcon('coin')} ${ytEsc(CS('d_partner'))}</h3>${partner}</div>
            </div>
            <div class="cr-cols">
              <div class="cr-card"><h3>${ytIcon('film')} ${ytEsc(CS('d_latest'))}</h3>${last ? `<div class="cr-last" data-act="cr-open-own" data-id="${ytEsc(last.id)}"><img src="${ytEsc(last.thumb)}" alt=""><div><b>${ytEsc(last.title)}</b><small>${ytEsc(crN(last.views))} · ${ytEsc(crN(last.likes))} ${ytIcon('up', 'cr-inl')} · ${ytEsc(crN(last.commentCount))} ${ytIcon('msg', 'cr-inl')}</small></div></div>${crChart(last.hist, 300, 56)}` : `<p class="cr-dim">${ytEsc(CS('no_videos_hint'))}</p>`}</div>
              <div class="cr-card"><h3>${ytIcon('trophy')} ${ytEsc(CS('d_top'))}</h3>${top.length ? top.map(v => `<div class="cr-mini" data-act="cr-open-own" data-id="${ytEsc(v.id)}"><img src="${ytEsc(v.thumb)}" alt=""><span>${ytEsc(v.title)}</span><b>${ytEsc(ytCompact(v.views))}</b></div>`).join('') : `<p class="cr-dim">${ytEsc(CS('d_none'))}</p>`}</div>
            </div>
            <div class="cr-card"><h3>${ytIcon('msg')} ${ytEsc(CS('d_recent_c'))}</h3>${recent.length ? recent.slice(0, 5).map(x => this.crCommentRow(x.v, x.c, false)).join('') : `<p class="cr-dim">${ytEsc(CS('m_none'))}</p>`}</div>
            <p class="cr-dim cr-note">${ytIcon('info', 'cr-inl')} ${ytEsc(CS('sim_note'))}</p>`;
    };

    A.crTab_content = function () {
        const vids = YtCreator.get().videos;
        return `<div class="cr-head"><h1>${ytEsc(CS('c_title'))}</h1><button class="yt-btn" data-act="cr-upload">${ytIcon('upload')} ${ytEsc(CS('upload_video'))}</button></div>
            ${vids.length ? `<div class="cr-list"><div class="cr-row cr-rowh"><span>${ytEsc(CS('c_video'))}</span><span>${ytEsc(CS('c_vis'))}</span><span>${ytEsc(CS('c_date'))}</span><span>${ytEsc(CS('c_views'))}</span><span>${ytEsc(CS('c_comments'))}</span><span>${ytEsc(CS('c_likes'))}</span><span></span></div>` +
            vids.map(v => `<div class="cr-row"><span class="cr-vcell" data-act="cr-open-own" data-id="${ytEsc(v.id)}"><img src="${ytEsc(v.thumb)}" alt=""><span><b>${ytEsc(v.title)}</b>${v.kind === 'short' ? ` <em class="cr-pill">${ytEsc(CS('short'))}</em>` : ''}${v.sponsor ? ` <em class="cr-pill cr-pill-ok">${ytEsc(CS('dl_sponsored'))} · ${ytEsc(v.sponsor)}</em>` : ''}<small>${ytEsc(crDur(v.dur))}</small></span></span>
                <span><select class="cr-vissel" data-id="${ytEsc(v.id)}">${['public', 'unlisted', 'private'].map(k => `<option value="${k}"${v.vis === k ? ' selected' : ''}>${ytEsc(CS(k))}</option>`).join('')}</select></span>
                <span data-l="${ytEsc(CS('c_date'))}">${ytEsc(ytAgo(v.at))}</span><span data-l="${ytEsc(CS('c_views'))}">${ytEsc(crN(v.views))}</span><span data-l="${ytEsc(CS('c_comments'))}">${ytEsc(crN(v.commentCount))}</span><span data-l="${ytEsc(CS('c_likes'))}">${ytEsc(crN(v.likes))}</span>
                <span class="cr-acts"><button class="yt-icon-btn" data-act="cr-edit" data-id="${ytEsc(v.id)}" title="${ytEsc(CS('c_edit'))}">${ytIcon('edit')}</button><button class="yt-icon-btn" data-act="cr-promote-v" data-id="${ytEsc(v.id)}" title="${ytEsc(CS('c_promote'))}">${ytIcon('mega')}</button><button class="yt-icon-btn" data-act="cr-analytics-v" data-id="${ytEsc(v.id)}" title="${ytEsc(CS('t_analytics'))}">${ytIcon('chart')}</button><button class="yt-icon-btn" data-act="cr-del" data-id="${ytEsc(v.id)}" title="${ytEsc(CS('c_delete'))}">${ytIcon('trash')}</button></span></div>`).join('') + `</div>`
            : `<div class="yt-empty">${ytIcon('film')}<h2>${ytEsc(CS('no_videos'))}</h2><p>${ytEsc(CS('no_videos_hint'))}</p></div>`}`;
    };

    A.crTab_analytics = function () {
        const d = YtCreator.get(), ch = d.channel, vid = this.params.av || 'all', v = vid === 'all' ? null : YtCreator.video(vid);
        const hist = v ? v.hist : ch.hist, views = v ? v.views : ch.views, likes = v ? v.likes : d.videos.reduce((a, x) => a + x.likes, 0);
        const cm = v ? v.commentCount : d.videos.reduce((a, x) => a + x.commentCount, 0), subs = v ? v.subsGained : ch.subs;
        const dis = v ? v.dislikes : d.videos.reduce((a, x) => a + x.dislikes, 0);
        const ratio = (likes + dis) ? Math.round(likes / (likes + dis) * 100) + '%' : '–';
        const wm = v ? v.watchMin : ch.watchMin, avg = views ? (wm / views) : 0;
        return `<div class="cr-head"><h1>${ytEsc(CS('a_title'))}</h1><select id="cr-asel" class="cr-sel"><option value="all">${ytEsc(CS('a_all'))}</option>${d.videos.map(x => `<option value="${ytEsc(x.id)}"${x.id === vid ? ' selected' : ''}>${ytEsc(x.title.slice(0, 60))}</option>`).join('')}</select></div>
            <div class="cr-tiles">${tile(CS('a_views'), crN(views))}${tile(CS('a_likes'), crN(likes))}${tile(CS('a_comments'), crN(cm))}${tile(CS('a_subs'), crN(subs))}</div>
            <div class="cr-card"><h3>${ytIcon('chart')} ${ytEsc(CS('a_chart', { n: Math.min(60, (hist || []).length) }))}</h3>${crChart(hist, 640, 160)}</div>
            <div class="cr-tiles">${tile(CS('a_ratio'), ratio)}${tile(CS('a_watch'), avg.toFixed(1) + ' ' + CS('min_u'))}${v ? tile(CS('a_luck'), ytEsc(CS('luck' + YtCreator.luck(v)))) : ''}</div>
            <p class="cr-dim cr-note">${ytIcon('info', 'cr-inl')} ${ytEsc(CS('luck_hint'))}</p>`;
    };

    A.crCommentRow = function (v, c, withActions) {
        const ch = chOf();
        return `<div class="yt-comment cr-crow"><div class="yt-avatar" style="background:${c.mine ? ytColor(ch.name) : ytColor(c.author)};color:#fff">${ytEsc((c.mine ? ch.name : c.author).replace('@', '').charAt(0).toUpperCase())}</div>
            <div class="yt-comment-body"><div class="yt-comment-user"><b>${ytEsc(c.mine ? ch.name : c.author)}</b>${c.mine ? `<span class="cr-pill">${ytEsc(CS('m_creator'))}</span>` : ''}<span class="yt-time">${ytEsc(ytAgo(c.at))}</span>${c.ai ? `<span class="cr-ai" title="Groq">${ytIcon('spark', 'cr-inl')}${ytEsc(CS('ai_badge'))}</span>` : ''}${withActions === false ? `<span class="yt-time">· ${ytEsc(v.title.slice(0, 40))}</span>` : ''}</div>
            <div class="yt-comment-text">${ytEsc(c.text)}</div>
            <div class="yt-comment-actions">${ytIcon('up', 'cr-inl')}${ytEsc(crN(c.likes || 0))}
                <button class="${c.heart ? 'cr-hearted' : ''}" data-act="cr-heart" data-v="${ytEsc(v.id)}" data-c="${ytEsc(c.id)}">${ytIcon('heart')}${ytEsc(CS('m_heart'))}</button>
                ${c.mine ? '' : `<button data-act="cr-reply" data-c="${ytEsc(c.id)}">${ytIcon('msg')}${ytEsc(CS('m_reply'))}</button>`}
                <button data-act="cr-cdel" data-v="${ytEsc(v.id)}" data-c="${ytEsc(c.id)}">${ytIcon('trash')}${ytEsc(T('delete'))}</button></div>
            ${c.reply ? `<div class="cr-reply">${chAvatar(ch)}<div><b>${ytEsc(ch.name)}</b> <span class="cr-pill">${ytEsc(CS('m_creator'))}</span> <span class="yt-time">${ytEsc(ytAgo(c.reply.at))}</span><div class="yt-comment-text">${ytEsc(c.reply.text)}</div></div></div>` : ''}
            <div class="cr-replybox" data-v="${ytEsc(v.id)}" data-c="${ytEsc(c.id)}" hidden><input type="text" class="cr-reply-in" maxlength="300" placeholder="${ytEsc(CS('m_reply_ph'))}"><button class="yt-btn" data-act="cr-reply-send">${ytEsc(CS('m_send'))}</button></div>
        </div></div>`;
    };
    A.crTab_comments = function () {
        const d = YtCreator.get(), all = [];
        d.videos.forEach(v => v.comments.forEach(c => all.push({ v, c })));
        all.sort((a, b) => b.c.at - a.c.at);
        const total = d.videos.reduce((a, v) => a + v.commentCount, 0);
        return `<div class="cr-head"><h1>${ytEsc(CS('m_title'))}</h1></div>
            <div class="cr-gstat ${CrGroq.statusClass()}">${ytIcon('spark', 'cr-inl')} ${ytEsc(CrGroq.statusText())}</div>
            ${all.length ? `<p class="cr-dim">${ytEsc(CS('m_total', { n: crN(total), s: Math.min(all.length, 60) }))}</p><div class="cr-card cr-clist">${all.slice(0, 60).map(x => this.crCommentRow(x.v, x.c, false)).join('')}</div>` : `<div class="yt-empty">${ytIcon('msg')}<h2>${ytEsc(CS('m_none'))}</h2></div>`}`;
    };
    A.crAfterCommentChange = function () {
        if (this.view === 'studio') this.crRenderTab(true);
        else if (this.view === 'ownwatch') this.crPaintOwn(true);
    };
    A.crSendReply = function (vid, cid, text) {
        text = (text || '').trim().slice(0, 300); if (!text) return;
        const v = YtCreator.video(vid), c = v && v.comments.find(x => x.id === cid);
        if (!c) return;
        c.reply = { text, at: Date.now() }; c.heart = true; YtCreator.save();
        this.crAfterCommentChange();
    };

    A.crTab_promote = function () {
        const d = YtCreator.get(), p = this.params.promo = this.params.promo || {};
        const vids = d.videos.filter(v => v.vis !== 'private');
        if (!vids.length) return `<div class="cr-head"><h1>${ytEsc(CS('p_title'))}</h1></div><div class="yt-empty">${ytIcon('mega')}<h2>${ytEsc(CS('p_novideo'))}</h2></div>`;
        if (!p.vid || !vids.find(v => v.id === p.vid)) p.vid = vids[0].id;
        p.goal = p.goal || 'views'; p.coins = p.coins || 100;
        const goals = [['views', 'eye'], ['likes', 'up'], ['subs', 'userplus'], ['comments', 'msg']];
        const lo = Math.floor(p.coins * CR_RATES[p.goal] * 0.8), hi = Math.ceil(p.coins * CR_RATES[p.goal] * 1.3);
        const rate = CR_RATES[p.goal];
        return `<div class="cr-head"><h1>${ytEsc(CS('p_title'))}</h1><div class="cr-coinbox">${ytIcon('coin')} <span data-live="coin">${ytEsc(crN(bal()))}</span> BerkeCoin</div></div>
            <p class="cr-dim">${ytEsc(CS('p_sub'))} ${ytEsc(CS('p_earn'))}</p>
            <div class="cr-card"><h3>${ytEsc(CS('p_video'))}</h3><select id="cr-pvid" class="cr-sel cr-wide">${vids.map(v => `<option value="${ytEsc(v.id)}"${v.id === p.vid ? ' selected' : ''}>${ytEsc(v.title.slice(0, 70))} (${ytEsc(CS(v.vis))})</option>`).join('')}</select>
            <h3 style="margin-top:18px">${ytEsc(CS('p_goal'))}</h3><div class="cr-chips">${goals.map(([k, ic]) => `<button class="yt-chip${p.goal === k ? ' yt-active' : ''}" data-act="cr-goal" data-goal="${k}">${ytIcon(ic, 'cr-inl')} ${ytEsc(CS('p_goal_' + k))}</button>`).join('')}</div>
            <h3 style="margin-top:18px">${ytEsc(CS('p_amount'))}</h3><div class="cr-chips">${[25, 100, 250, 1000].map(n => `<button class="yt-chip${p.coins === n ? ' yt-active' : ''}" data-act="cr-budget" data-coins="${n}">${ytIcon('coin', 'cr-inl')} ${n}</button>`).join('')}<input type="number" id="cr-pcustom" class="cr-num" min="10" max="5000" step="5" placeholder="${ytEsc(CS('p_custom'))}" value="${[25, 100, 250, 1000].includes(p.coins) ? '' : p.coins}"></div>
            <p class="cr-est">${ytEsc(CS('p_rate', { n: rate, u: CS('u_' + p.goal) }))} · <b>${ytEsc(CS('p_est', { a: crN(lo), b: crN(hi), u: CS('u_' + p.goal) }))}</b></p>
            <button class="yt-btn" data-act="cr-promo-go">${ytEsc(CS('p_go', { n: p.coins }))}</button></div>
            <div class="cr-card"><h3>${ytIcon('mega')} ${ytEsc(CS('p_camps'))}</h3><div id="cr-camps"></div></div>`;
    };
    A.crPromoPaint = function () { this.crRenderCamps(); };
    A.crRenderCamps = function () {
        const box = this.root.querySelector('#cr-camps'); if (!box) return;
        const d = YtCreator.get(), list = d.campaigns.slice().reverse().slice(0, 12);
        box.innerHTML = list.length ? list.map(c => {
            const v = YtCreator.video(c.vid), pct = Math.min(100, Math.round(c.delivered / c.total * 100));
            return `<div class="cr-camp"><div class="cr-camp-h"><span>${ytEsc(v ? v.title.slice(0, 50) : '—')}</span><em class="cr-pill${c.done ? ' cr-pill-ok' : ''}">${ytEsc(c.done ? CS('p_done') : CS('p_running'))}</em></div>
                <div class="cr-bar-l"><span>${ytEsc(CS('p_goal_' + c.goal))} · ${c.free ? ytEsc(c.label) + ' (' + ytEsc(CS('dl_sponsored')) + ')' : c.coins + ' BerkeCoin'}</span><span>${ytEsc(CS('p_delivered', { d: crN(c.delivered), t: crN(c.total) }))}</span></div><div class="cr-bar"><i style="width:${pct}%"></i></div></div>`;
        }).join('') : `<p class="cr-dim">${ytEsc(CS('p_none'))}</p>`;
        this.root.querySelectorAll('[data-live="coin"]').forEach(el => { el.textContent = crN(bal()); });
    };
    A.crPromoStart = function () {
        const p = this.params.promo || {}, v = YtCreator.video(p.vid), d = YtCreator.get();
        if (!v || v.vis === 'private') { this.toast(CS('p_novideo')); return; }
        const coins = Math.floor(+p.coins || 0);
        if (coins < 10) { this.toast(CS('p_min')); return; }
        if (typeof BerkeCoin === 'undefined' || !BerkeCoin.spend(coins)) { this.toast(CS('p_nobalance')); return; }
        const luck = 0.8 + Math.random() * 0.5;
        const total = Math.max(1, Math.round(coins * CR_RATES[p.goal] * luck));
        d.campaigns.push({ id: Math.random().toString(36).slice(2, 8), vid: v.id, goal: p.goal, coins, total, delivered: 0, ticks: 10 + Math.floor(Math.random() * 5), at: Date.now(), done: false });
        YtCreator.save();
        YtCreator.notify(CS('n_camp', { t: v.title }), 'mega', v.id);
        this.toast(CS('p_started'));
        if (['likes', 'comments'].includes(p.goal) && v.pool.length < 3) YtCreator.refill(v);
        this.crRenderTab(true);
    };

    A.crTab_deals = function () {
        const d = YtCreator.get(), now = Date.now(), offers = d.offers.filter(o => o.exp > now);
        const card = (o) => { const left = Math.max(0, Math.floor((o.exp - now) / 1000)); return `<div class="cr-offer"><div class="cr-brand" style="background:${ytEsc(o.color)}">${ytEsc(o.brand.charAt(0))}</div>
            <div class="cr-offer-b"><b>${ytEsc(CS('dl_offer', { b: o.brand }))}</b>
            <div class="cr-offer-r"><span>${ytIcon('coin', 'cr-inl')} ${ytEsc(CS('dl_pay'))}: <b>${crN(o.pay)} BerkeCoin</b></span><span>${ytIcon('spark', 'cr-inl')} ${ytEsc(CS('dl_boost'))}: <b>+${crN(o.views)}</b> ${ytEsc(CS('u_views'))}, <b>+${crN(o.likes)}</b> ${ytEsc(CS('u_likes'))}, <b>+${crN(o.comments)}</b> ${ytEsc(CS('u_comments'))}</span></div>
            <small class="cr-dim">${ytEsc(CS('dl_left', { m: Math.floor(left / 60), s: left % 60 }))}</small></div>
            <div class="cr-offer-a"><button class="yt-btn" data-act="cr-deal-accept" data-id="${ytEsc(o.id)}">${ytEsc(CS('dl_accept'))}</button><button class="yt-btn2" data-act="cr-deal-decline" data-id="${ytEsc(o.id)}">${ytEsc(CS('dl_decline'))}</button></div></div>`; };
        return `<div class="cr-head"><h1>${ytEsc(CS('dl_title'))}</h1></div><p class="cr-dim">${ytEsc(CS('dl_sub'))}</p>
            ${offers.length ? offers.map(card).join('') : `<div class="yt-empty">${ytIcon('coin')}<h2>${ytEsc(CS('dl_none', { n: CR_FAME_SUBS }))}</h2></div>`}
            <div class="cr-card" style="margin-top:16px"><h3>${ytIcon('check')} ${ytEsc(CS('dl_hist'))}</h3>${d.deals.length ? d.deals.map(x => { const v = YtCreator.video(x.vid); return `<div class="cr-mini"${v ? ` data-act="cr-open-own" data-id="${ytEsc(v.id)}"` : ''}><span class="cr-brand cr-brand-s" style="background:${ytEsc(x.color)}">${ytEsc(x.brand.charAt(0))}</span><span>${ytEsc(x.brand)} · ${ytEsc(v ? v.title : '—')}</span><b>+${crN(x.pay)}</b></div>`; }).join('') : `<p class="cr-dim">${ytEsc(CS('dl_hist_none'))}</p>`}</div>`;
    };

    A.crTab_settings = function () {
        const ch = chOf(), on = ch.aiOn !== false;
        return `<div class="cr-head"><h1>${ytEsc(CS('s_title'))}</h1></div>
            <div class="yt-group"><h3>${ytIcon('user')} ${ytEsc(CS('wz_name'))}</h3><input type="text" id="cr-s-name" maxlength="50" value="${ytEsc(ch.name)}">
                <div class="yt-lbl" style="margin:12px 0 6px">${ytEsc(CS('wz_handle'))}</div><input type="text" id="cr-s-handle" maxlength="30" value="${ytEsc(ch.handle)}">
                <div class="yt-lbl" style="margin:12px 0 6px">${ytEsc(CS('wz_desc'))}</div><input type="text" id="cr-s-desc" maxlength="300" value="${ytEsc(ch.desc || '')}">
                <div class="yt-btnrow"><button class="yt-btn" data-act="cr-set-save">${ytEsc(CS('s_save'))}</button></div></div>
            <div class="yt-group"><h3>${ytIcon('spark')} ${ytEsc(CS('s_ai'))}</h3><p>${ytEsc(CS('s_ai_desc'))}</p>
                <div class="yt-toggle"><div><div class="yt-lbl">${ytEsc(CS('s_ai'))}</div></div><button class="yt-switch${on ? ' yt-on' : ''}" data-act="cr-ai-toggle" aria-label="${ytEsc(CS('s_ai'))}"></button></div>
                <div class="cr-gstat ${CrGroq.statusClass()}" style="margin-top:12px">${ytEsc(CrGroq.statusText())}</div>
                <div class="yt-lbl" style="margin:14px 0 6px">${ytEsc(CS('s_key'))}</div>
                <input type="password" id="cr-s-key" class="yt-mono" placeholder="${ytEsc(CS('s_key_ph'))}" autocomplete="off" value="${ytEsc(CrGroq.own())}">
                <div class="yt-btnrow"><button class="yt-btn" data-act="cr-key-save">${ytEsc(CS('s_key_save'))}</button><button class="yt-btn2" data-act="cr-key-clear">${ytEsc(CS('s_key_clear'))}</button></div>
                <div class="yt-status" id="cr-key-status"></div></div>
            <div class="yt-group"><h3>${ytIcon('alert')} ${ytEsc(CS('s_danger'))}</h3><p>${ytEsc(CS('s_reset_desc'))}</p><div class="yt-btnrow"><button class="yt-btn2" data-act="cr-reset">${ytEsc(CS('s_reset'))}</button></div></div>`;
    };
    A.crSaveSettings = function () {
        const R = this.root, ch = chOf();
        const name = R.querySelector('#cr-s-name').value.trim(), handle = R.querySelector('#cr-s-handle').value.trim().toLowerCase().replace(/^@/, '');
        if (!name || name.length > 50) { this.toast(CS('wz_bad_name')); return; }
        if (!/^[a-z0-9_.-]{3,30}$/.test(handle)) { this.toast(CS('wz_bad_handle')); return; }
        ch.name = name; ch.handle = handle; ch.desc = R.querySelector('#cr-s-desc').value.trim().slice(0, 300);
        YtCreator.save(); this.toast(CS('s_saved')); this.view_studio(R.querySelector('#yt-main'));
    };
    A.crSaveKey = async function () {
        const R = this.root, inp = R.querySelector('#cr-s-key'), st = R.querySelector('#cr-key-status'), key = inp.value.trim();
        const show = (c, m) => { st.className = 'yt-status ' + c; st.textContent = m; };
        if (!key) { show('yt-bad', CS('wz_bad_key')); return; }
        show('yt-info', CS('wz_testing'));
        const res = await CrGroq.test(key);
        if (!R.isConnected) return;
        if (res === 'badkey') { show('yt-bad', CS('wz_bad_key')); return; }
        await CrGroq.save(key);
        CrGroq.nextTry = 0;
        show('yt-ok', CS('s_key_ok'));
        const v = YtCreator.get().videos.find(x => x.vis !== 'private'); if (v) YtCreator.refill(v);
    };
    A.crResetChannel = async function () {
        const ok = await osDialog({ icon: '⚠️', title: CS('s_reset'), message: CS('s_reset_confirm'), buttons: [{ label: T('cancel'), value: false }, { label: CS('s_reset'), value: true, variant: 'danger' }], cancelValue: false });
        if (!ok) return;
        const d = YtCreator.get(); d.channel = null; d.videos = []; d.campaigns = []; d.offers = []; d.deals = []; d.lastTick = 0; YtCreator.save();
        this.go('mychannel', {}, true);
    };
    A.crDeleteVideo = async function (id) {
        const v = YtCreator.video(id); if (!v) return;
        const ok = await osDialog({ icon: '🗑️', title: CS('c_delete'), message: CS('c_del_confirm', { t: v.title }), buttons: [{ label: T('cancel'), value: false }, { label: CS('c_delete'), value: true, variant: 'danger' }], cancelValue: false });
        if (!ok) return;
        const d = YtCreator.get(); d.videos = d.videos.filter(x => x.id !== id); d.campaigns.forEach(c => { if (c.vid === id) c.done = true; });
        YtCreator.save();
        if (this.view === 'ownwatch') { if (this.stack.length) this.back(); else this.go('studio', { tab: 'content' }, true); } else this.crRenderTab(true);
    };

    A.view_ownwatch = function (main) {
        const v = YtCreator.video(this.params.id), ch = chOf();
        if (!v || !ch) { this.go('mychannel', {}, true); return; }
        main.innerHTML = `<div class="yt-page"><div class="yt-watch cr-watch"><div style="min-width:0">
            <div class="yt-player cr-player" id="cr-player" data-act="cr-play"><img src="${ytEsc(v.thumb)}" alt=""><button class="cr-playbtn" aria-label="${ytEsc(CS('w_play'))}">${ytIcon('play')}</button>
              <div class="cr-pbar" hidden><i></i></div><div class="cr-ptime" hidden></div><div class="cr-simtag">${ytEsc(CS('w_sim'))}</div></div>
            <h1 class="yt-wtitle">${ytEsc(v.title)}</h1>
            <div class="yt-wrow"><div style="display:flex;align-items:center;min-width:0"><div class="yt-chinfo" data-act="cr-mychannel">${chAvatar(ch)}<div><b>${ytEsc(ch.name)}</b><small data-live="subs-txt"></small></div></div>
              <button class="yt-sub yt-on" data-act="cr-studio">${ytEsc(CS('w_edit'))}</button></div>
              <div class="yt-actions"><button class="yt-pill${v.liked ? ' yt-on' : ''}" data-act="cr-own-like" id="cr-likebtn">${ytIcon('up')}<span data-live="likes"></span></button>
                <button class="yt-pill" data-act="cr-promote-v" data-id="${ytEsc(v.id)}">${ytIcon('mega')}${ytEsc(CS('c_promote'))}</button>
                <button class="yt-pill" data-act="cr-analytics-v" data-id="${ytEsc(v.id)}">${ytIcon('chart')}${ytEsc(CS('w_analytics'))}</button></div></div>
            <div class="yt-desc"><strong data-live="meta"></strong><div class="yt-desc-text">${A.linkify.call(A, v.desc || T('no_desc'))}</div>${v.tags.length ? `<div class="cr-tags">${v.tags.map(t0 => `<span>#${ytEsc(t0)}</span>`).join('')}</div>` : ''}<small class="cr-dim">${ytEsc(CS('w_owner_hint'))}</small></div>
            <div class="yt-comments"><div class="yt-comments-head"><span data-live="ccount"></span></div>
              <div class="yt-comment-add"><div class="yt-avatar" style="background:${ytColor(ch.name)};color:#fff">${ytEsc(ch.name.trim().charAt(0).toUpperCase())}</div><div class="yt-fields"><input type="text" id="cr-cin" maxlength="300" placeholder="${ytEsc(CS('w_add'))}"></div></div>
              <div id="cr-clist"></div></div></div></div></div>`;
        this._crOwnSig = '';
        this.crPaintOwn();
    };
    A.crPaintOwn = function (force) {
        const v = YtCreator.video(this.params.id), ch = chOf(), R = this.root;
        if (!v || !ch) return;
        const set = (k, txt) => R.querySelectorAll(`[data-live="${k}"]`).forEach(e => { e.textContent = txt; });
        set('subs-txt', CS('subs_n', { n: ytCompact(ch.subs) }));
        set('likes', ytCompact(v.likes));
        set('meta', [CS('w_views', { n: crN(v.views) }), ytAgo(v.at)].join(' · '));
        set('ccount', CS('w_comments', { n: crN(v.commentCount) }));
        const sig = v.commentCount + ':' + v.comments.length + ':' + v.comments.filter(c => c.heart || c.reply).length;
        const ae = document.activeElement, typing = ae && R.contains(ae) && ae.tagName === 'INPUT' && ae.value;
        if ((force || sig !== this._crOwnSig) && !typing) {
            this._crOwnSig = sig;
            const list = R.querySelector('#cr-clist');
            if (list) list.innerHTML = v.comments.slice(0, 40).map(c => this.crCommentRow(v, c, true)).join('') || '';
        }
    };
    A.crOwnComment = function (text) {
        text = (text || '').trim().slice(0, 300); if (!text) return;
        const v = YtCreator.video(this.params.id); if (!v) return;
        v.comments.unshift({ id: Math.random().toString(36).slice(2, 9), author: '', text, at: Date.now(), likes: 0, mine: true, ai: false, heart: false, reply: null });
        v.commentCount++; YtCreator.save();
        const i = this.root.querySelector('#cr-cin'); if (i) i.value = '';
        this.crPaintOwn(true);
    };
    A.crPlayOwn = function () {
        const v = YtCreator.video(this.params.id), box = this.root.querySelector('#cr-player'); if (!v || !box) return;
        clearInterval(this._crTimer);
        const bar = box.querySelector('.cr-pbar'), fill = bar.firstElementChild, tm = box.querySelector('.cr-ptime'), btn = box.querySelector('.cr-playbtn');
        bar.hidden = false; tm.hidden = false; btn.hidden = true;
        let pos = 0; const dur = Math.max(5, v.dur);
        const step = () => {
            fill.style.width = Math.min(100, pos / dur * 100) + '%'; tm.textContent = crDur(pos) + ' / ' + crDur(dur);
            if (pos >= dur) { clearInterval(this._crTimer); this._crTimer = null; btn.hidden = false; btn.setAttribute('aria-label', CS('w_replay')); }
        };
        step();
        const speed = dur > 120 ? 30 : 1;
        this._crTimer = setInterval(() => { if (!box.isConnected) { clearInterval(this._crTimer); this._crTimer = null; return; } pos += speed; step(); }, 1000);
    };

    A.crTickUI = function () {
        if (!this.root || !this.root.isConnected) return;
        const v = this.view, R = this.root;
        const ae = document.activeElement, typing = ae && R.contains(ae) && /^(INPUT|TEXTAREA)$/.test(ae.tagName);
        if (v === 'studio') {
            const tab = this.params.tab;
            if (tab === 'content' && ae && ae.tagName === 'SELECT' && R.contains(ae)) return;
            if (tab === 'promote') this.crRenderCamps();
            else if (tab === 'comments') { if (!typing && this._crSig !== this.crCommentSig()) this.crRenderTab(true); }
            else if (tab === 'settings') {  }
            else if (!typing) this.crRenderTab(true);
        } else if (v === 'mychannel') { this.crPaintChannel(); }
        else if (v === 'ownwatch') { this.crPaintOwn(); }
    };

    A.crCloseModal = function () {
        const m = this.root && this.root.querySelector('.cr-modal-back'); if (m) m.remove();
        if (this.crUp && this.crUp.timer) clearInterval(this.crUp.timer);
        this.crUp = null;
    };
    A.crUploadOpen = function (editId) {
        if (!YtCreator.has()) return;
        this.crCloseModal();
        const d = YtCreator.get(), ev = editId ? YtCreator.video(editId) : null;
        if (!ev && d.videos.length >= CR_MAX_VIDEOS) { this.toast(CS('up_limit')); return; }
        this.crUp = ev ? { step: 2, edit: ev.id, title: ev.title, desc: ev.desc, tags: ev.tags.join(', '), vis: ev.vis, kind: ev.kind, dur: ev.dur, thumb: ev.thumb }
                       : { step: 1, title: '', desc: '', tags: '', vis: 'public', kind: 'auto', dur: 0, thumb: '' };
        this.root.insertAdjacentHTML('beforeend', `<div class="cr-modal-back"><div class="cr-modal" role="dialog" aria-modal="true"></div></div>`);
        this.root.querySelector('.cr-modal-back').addEventListener('mousedown', (e) => { if (e.target.classList.contains('cr-modal-back') && this.crUp && this.crUp.step !== 3) this.crCloseModal(); });
        this.crUpRender();
    };
    A.crUpRender = function () {
        const U = this.crUp, box = this.root.querySelector('.cr-modal'); if (!U || !box) return;
        const head = (t) => `<div class="cr-mh"><h2>${ytEsc(t)}</h2><button class="yt-icon-btn" data-act="cr-modal-close" aria-label="${ytEsc(T('cancel'))}">${ytIcon('x')}</button></div>`;
        if (U.step === 1) {
            box.innerHTML = head(CS('up_title')) + `<div class="cr-mb"><div class="cr-drop" id="cr-drop">${ytIcon('upload', 'cr-big')}<p>${ytEsc(CS('up_drop'))}</p>
                <input type="file" id="cr-file" accept="video/*" hidden><div class="yt-btnrow" style="justify-content:center"><button class="yt-btn" data-act="cr-up-pick">${ytEsc(CS('up_pick'))}</button><button class="yt-btn2" data-act="cr-up-demo">${ytEsc(CS('up_demo'))}</button></div></div>
                <p class="cr-dim">${ytIcon('info', 'cr-inl')} ${ytEsc(CS('up_note'))}</p></div>`;
            const f = box.querySelector('#cr-file'), drop = box.querySelector('#cr-drop');
            f.addEventListener('change', () => { if (f.files[0]) this.crUpFile(f.files[0]); });
            ['dragover', 'dragenter'].forEach(n => drop.addEventListener(n, (e) => { e.preventDefault(); drop.classList.add('cr-over'); }));
            ['dragleave', 'drop'].forEach(n => drop.addEventListener(n, (e) => { e.preventDefault(); drop.classList.remove('cr-over'); }));
            drop.addEventListener('drop', (e) => { const x = e.dataTransfer && e.dataTransfer.files[0]; if (x) this.crUpFile(x); });
        } else if (U.step === 2) {
            const edit = !!U.edit;
            box.innerHTML = head(edit ? CS('c_edit') : CS('up_details')) + `<div class="cr-mb cr-form">
                ${U.thumb ? `<img class="cr-thumbprev" src="${ytEsc(U.thumb)}" alt="">` : ''}
                <label>${ytEsc(CS('up_title_l'))}<input type="text" id="cr-u-title" maxlength="100" value="${ytEsc(U.title)}"></label>
                <label>${ytEsc(CS('up_desc_l'))}<textarea id="cr-u-desc" maxlength="2000" rows="4">${ytEsc(U.desc)}</textarea></label>
                <label>${ytEsc(CS('up_tags_l'))}<input type="text" id="cr-u-tags" maxlength="150" value="${ytEsc(U.tags)}"></label>
                <div class="cr-two"><label>${ytEsc(CS('up_vis'))}<select id="cr-u-vis">${['public', 'unlisted', 'private'].map(k => `<option value="${k}"${U.vis === k ? ' selected' : ''}>${ytEsc(CS(k))}</option>`).join('')}</select></label>
                ${edit ? '' : `<label>${ytEsc(CS('up_type'))}<select id="cr-u-kind"><option value="auto"${U.kind === 'auto' ? ' selected' : ''}>${ytEsc(CS('up_type_auto'))}</option><option value="video"${U.kind === 'video' ? ' selected' : ''}>${ytEsc(CS('up_type_video'))}</option><option value="short"${U.kind === 'short' ? ' selected' : ''}>${ytEsc(CS('up_type_short'))}</option></select></label>`}</div>
                <small class="cr-dim" id="cr-u-hint"></small><div class="yt-status" id="cr-u-status"></div>
                <div class="cr-mf">${edit ? '' : `<button class="yt-btn2" data-act="cr-up-back">${ytEsc(CS('up_back'))}</button>`}<button class="yt-btn2" data-act="cr-modal-close">${ytEsc(CS('up_cancel'))}</button><button class="yt-btn" data-act="${edit ? 'cr-up-save' : 'cr-up-publish'}">${ytEsc(edit ? CS('up_save') : CS('up_publish'))}</button></div></div>`;
            const vis = box.querySelector('#cr-u-vis'), hint = box.querySelector('#cr-u-hint');
            const h = () => { hint.textContent = vis.value === 'private' ? CS('vis_hint_private') : vis.value === 'unlisted' ? CS('vis_hint_unlisted') : ''; };
            vis.addEventListener('change', h); h();
            setTimeout(() => { const t0 = box.querySelector('#cr-u-title'); if (t0) t0.focus(); }, 30);
        }
    };
    A.crUpRead = function () {
        const U = this.crUp, R = this.root; if (!U) return;
        const g = (id) => { const e = R.querySelector(id); return e ? e.value : ''; };
        U.title = g('#cr-u-title').trim(); U.desc = g('#cr-u-desc').trim(); U.tags = g('#cr-u-tags'); U.vis = g('#cr-u-vis') || U.vis;
        if (R.querySelector('#cr-u-kind')) U.kind = g('#cr-u-kind');
    };
    A.crUpTags = function (s) { return Array.from(new Set(String(s || '').split(',').map(x => x.trim().replace(/^#/, '').slice(0, 30)).filter(Boolean))).slice(0, 15); };
    A.crUpFile = function (file) {
        const U = this.crUp; if (!U) return;
        U.title = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim().slice(0, 100);
        const finish = (thumb, dur) => {
            if (!this.crUp) return;
            U.dur = dur || (6 + Math.floor(Math.random() * 14)) * 60; U.thumb = thumb || crGenThumb(U.title || 'Video', false);
            U.step = 2; this.crUpRender();
        };
        if (!/^video\//.test(file.type || '')) { finish('', 0); return; }
        let url = '', done = false;
        const vEl = document.createElement('video');
        const end = (thumb, dur) => { if (done) return; done = true; try { URL.revokeObjectURL(url); } catch (e) {} vEl.removeAttribute('src'); finish(thumb, dur); };
        try { url = URL.createObjectURL(file); } catch (e) { end('', 0); return; }
        vEl.muted = true; vEl.preload = 'metadata'; vEl.playsInline = true;
        vEl.onloadedmetadata = () => { try { vEl.currentTime = Math.min(1, (vEl.duration || 2) / 3); } catch (e) { end('', Math.round(vEl.duration || 0)); } };
        vEl.onseeked = () => {
            try {
                const c = document.createElement('canvas'); c.width = 320; c.height = 180;
                const x = c.getContext('2d'), vw = vEl.videoWidth || 320, vh = vEl.videoHeight || 180, s = Math.max(320 / vw, 180 / vh);
                x.drawImage(vEl, (320 - vw * s) / 2, (180 - vh * s) / 2, vw * s, vh * s);
                end(c.toDataURL('image/jpeg', 0.65), Math.round(vEl.duration || 0));
            } catch (e) { end('', Math.round(vEl.duration || 0)); }
        };
        vEl.onerror = () => end('', 0);
        setTimeout(() => end('', Math.round(vEl.duration || 0)), 5000);
        vEl.src = url;
    };
    A.crUpSaveEdit = function () {
        this.crUpRead();
        const U = this.crUp, v = U && YtCreator.video(U.edit), st = this.root.querySelector('#cr-u-status');
        if (!v) { this.crCloseModal(); return; }
        if (!U.title) { st.className = 'yt-status yt-bad'; st.textContent = CS('up_title_req'); return; }
        v.title = U.title.slice(0, 100); v.desc = U.desc; v.tags = this.crUpTags(U.tags); v.vis = U.vis; v.seo = v.desc.length >= 40 && v.tags.length >= 3;
        YtCreator.save(); this.crCloseModal(); this.toast(CS('s_saved'));
        if (this.view === 'studio') this.crRenderTab(true); else if (this.view === 'ownwatch') this.render();
    };
    A.crUpPublish = function () {
        this.crUpRead();
        const U = this.crUp, st = this.root.querySelector('#cr-u-status');
        if (!U.title) { st.className = 'yt-status yt-bad'; st.textContent = CS('up_title_req'); return; }
        if (!U.dur) U.dur = (U.kind === 'short' ? 15 + Math.floor(Math.random() * 40) : (3 + Math.floor(Math.random() * 12)) * 60 + Math.floor(Math.random() * 60));
        const kind = U.kind === 'auto' ? (U.dur <= 60 ? 'short' : 'video') : U.kind;
        if (kind === 'short' && U.dur > 60) U.dur = 59;
        if (!U.thumb) U.thumb = crGenThumb(U.title, kind === 'short');
        U.step = 3; U.pct = 0;
        const box = this.root.querySelector('.cr-modal');
        box.innerHTML = `<div class="cr-mh"><h2>${ytEsc(CS('up_title'))}</h2></div><div class="cr-mb cr-prog"><img class="cr-thumbprev" src="${ytEsc(U.thumb)}" alt=""><b>${ytEsc(U.title)}</b>
            <div class="cr-bar cr-bar-lg"><i id="cr-upbar" style="width:0"></i></div><div class="cr-stage" id="cr-upstage">${ytEsc(CS('up_stage1'))}</div></div>`;
        const stages = [[0, 'up_stage1'], [45, 'up_stage2'], [75, 'up_stage3'], [92, 'up_stage4']];
        U.timer = setInterval(() => {
            const bar = this.root.querySelector('#cr-upbar'), sg = this.root.querySelector('#cr-upstage');
            if (!bar || !this.crUp) { clearInterval(U.timer); return; }
            U.pct = Math.min(100, U.pct + 2 + Math.random() * 5);
            bar.style.width = U.pct + '%';
            const s = stages.filter(x => U.pct >= x[0]).pop(); sg.textContent = CS(s[1]);
            if (U.pct >= 100) {
                clearInterval(U.timer);
                const v = YtCreator.makeVideo({ title: U.title.slice(0, 100), desc: U.desc, tags: this.crUpTags(U.tags), kind, vis: U.vis, dur: U.dur, thumb: U.thumb });
                YtCreator.save();
                YtCreator.notify(CS('n_pub', { t: v.title }), 'play', v.id);
                if (v.vis !== 'private') YtCreator.refill(v);
                box.innerHTML = `<div class="cr-mh"><h2>${ytEsc(CS('up_done'))}</h2><button class="yt-icon-btn" data-act="cr-modal-close" aria-label="${ytEsc(T('cancel'))}">${ytIcon('x')}</button></div><div class="cr-mb cr-prog"><img class="cr-thumbprev" src="${ytEsc(v.thumb)}" alt=""><b>${ytEsc(v.title)}</b><p class="cr-dim">${ytEsc(CS('up_done_sub'))}</p>
                    <div class="cr-mf"><button class="yt-btn2" data-act="cr-studio">${ytEsc(CS('up_goto_studio'))}</button><button class="yt-btn" data-act="cr-open-own" data-id="${ytEsc(v.id)}">${ytEsc(CS('up_watch'))}</button></div></div>`;
                this.crUp.step = 4;
                if (this.view === 'studio') this.crRenderTab(true); else if (this.view === 'mychannel') this.crPaintChannel();
            }
        }, 220);
    };
})();

function crGenThumb(title, short) {
    try {
        const c = document.createElement('canvas'); c.width = 320; c.height = 180;
        const x = c.getContext('2d'); let h = 0; for (const ch of String(title)) h = (h * 31 + ch.charCodeAt(0)) % 360;
        const g = x.createLinearGradient(0, 0, 320, 180); g.addColorStop(0, `hsl(${h},70%,45%)`); g.addColorStop(1, `hsl(${(h + 55) % 360},70%,30%)`);
        x.fillStyle = g; x.fillRect(0, 0, 320, 180);
        x.font = '56px sans-serif'; x.textAlign = 'left'; x.fillText(short ? '⚡' : '🎬', 16, 70);
        x.fillStyle = '#fff'; x.font = 'bold 22px sans-serif'; x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 4;
        const words = String(title).split(/\s+/); let line = '', y = 108; const lines = [];
        for (const w of words) { if (x.measureText((line + ' ' + w).trim()).width > 288 && line) { lines.push(line); line = w; } else line = (line + ' ' + w).trim(); }
        if (line) lines.push(line);
        lines.slice(0, 3).forEach(l => { x.fillText(l.slice(0, 28), 16, y); y += 28; });
        return c.toDataURL('image/jpeg', 0.7);
    } catch (e) { return ''; }
}

window.addEventListener('beforeunload', () => { try { if (YtCreator._d) YtCreator.save(); } catch (e) {} });
window.addEventListener('pagehide', () => { try { if (YtCreator._d) YtCreator.save(); } catch (e) {} });

(function () {
    const A = YoutubeApp;
    A.crBind = function () {
        const R = this.root;
        if (!R || R._crBound) return;
        R._crBound = true;
        R.addEventListener('change', (ev) => {
            const t0 = ev.target;
            if (t0.classList && t0.classList.contains('cr-vissel')) { const v = YtCreator.video(t0.dataset.id); if (v) { v.vis = t0.value; YtCreator.save(); } }
            else if (t0.id === 'cr-asel') { this.params.av = t0.value; this.crRenderTab(true); }
            else if (t0.id === 'cr-pvid') { this.params.promo = Object.assign(this.params.promo || {}, { vid: t0.value }); }
        });
        R.addEventListener('input', (ev) => {
            if (/^cr-u-/.test(ev.target.id || '')) { const st = R.querySelector('#cr-u-status'); if (st) st.className = 'yt-status'; }
            if (ev.target.id === 'cr-pcustom') {
                const n = Math.max(0, Math.min(5000, Math.floor(+ev.target.value || 0)));
                this.params.promo = Object.assign(this.params.promo || {}, { coins: n });
                const p = this.params.promo, rate = CR_RATES[p.goal || 'views'];
                const est = R.querySelector('.cr-est'), go = R.querySelector('[data-act="cr-promo-go"]');
                if (est) est.innerHTML = `${ytEsc(CS('p_rate', { n: rate, u: CS('u_' + (p.goal || 'views')) }))} · <b>${ytEsc(CS('p_est', { a: crN(Math.floor(n * rate * 0.8)), b: crN(Math.ceil(n * rate * 1.3)), u: CS('u_' + (p.goal || 'views')) }))}</b>`;
                if (go) go.textContent = CS('p_go', { n });
            }
        });
        R.addEventListener('keydown', (ev) => {
            const t0 = ev.target;
            if (ev.key === 'Enter') {
                if (t0.id === 'cr-cin') this.crOwnComment(t0.value);
                else if (t0.classList && t0.classList.contains('cr-reply-in')) { const b = t0.closest('.cr-replybox'); this.crSendReply(b.dataset.v, b.dataset.c, t0.value); }
                else if (t0.id === 'cr-u-title' && this.crUp && this.crUp.step === 2) this.crAct({ dataset: { act: this.crUp.edit ? 'cr-up-save' : 'cr-up-publish' } }, ev);
            } else if (ev.key === 'Escape' && this.crUp && this.crUp.step !== 3) { this.crCloseModal(); ev.stopPropagation(); }
        });
    };
})();

(function () {
    const _setup = window.setupYoutube;
    if (typeof _setup !== 'function') return;
    window.setupYoutube = function (win) {
        const r = _setup.apply(this, arguments);
        YoutubeApp.crBind();
        YtCreator.attach();
        return r;
    };
})();
