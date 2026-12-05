
        async function startVoiceCommand() {
            if (window.BerkeAssistant && BerkeAssistant.open) { BerkeAssistant.open(); return; }
            const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (!SpeechRecognitionAPI) {
                showNotification('❌ Desteklenmiyor', 'Bu tarayıcı sesli komutu desteklemiyor.', '❌');
                return;
            }
            const allowed = await AppPermissions.request('voice', ['microphone']);
            if (!allowed.microphone) return;
            const micIcon = document.getElementById('mic-icon');
            if (micIcon) micIcon.style.background = 'rgba(255,71,87,0.25)';
            const recognition = new SpeechRecognitionAPI();
            const untrackMic = AppPermissions.track('voice', 'microphone', { stop: () => { try { recognition.abort(); } catch (e) {} } });
            recognition.lang = 'tr-TR';
            recognition.interimResults = false;
            recognition.maxAlternatives = 1;
            showNotification('🎤 Dinleniyor…', 'Komutunuzu söyleyin.', '🎤');
            recognition.onresult = (e) => {
                const transcript = e.results[0][0].transcript.trim();
                handleVoiceCommand(transcript);
            };
            recognition.onerror = () => {
                showNotification('❌ Hata', 'Ses tanınamadı.', '❌');
            };
            recognition.onend = () => {
                untrackMic();
                if (micIcon) micIcon.style.background = '';
            };
            recognition.start();
        }

        function handleVoiceCommand(transcript) {
            const t = transcript.toLowerCase();
            showNotification('🎤 Algılandı', '"' + transcript + '"', '🎤');
            const map = [
                [['not defteri'], () => openApp('notepad')],
                [['hesap makinesi'], () => openApp('calculator')],
                [['tarayıcı', 'browser'], () => openApp('browser')],
                [['dosya gezgini', 'gezgin'], () => openApp('explorer')],
                [['ayarlar'], () => openApp('settings')],
                [['müzik'], () => openApp('music')],
                [['terminal'], () => openApp('terminal')],
                [['görev yöneticisi'], () => openApp('taskmgr')],
                [['çöp kutusu'], () => openRecycleBin()],
                [['satranç'], () => openApp('chess')],
                [['sistem bilgisi'], () => showNotification('🖥️ Sistem Bilgisi', `${hardware.cpu.model} • ${hardware.ram.total}GB RAM • ${hardware.storage.total}GB Depolama`, '🖥️')],
                [['ekranı kilitle', 'uyku moduna al'], () => systemAction('sleep')],
                [['sistemi kapat'], () => systemAction('shutdown')],
                [['takvim'], () => openApp('calendar')],
                [['paint', 'boya'], () => openApp('paint')],
                [['sunum','slayt','presentation','slides'], () => openApp('presentation')],
                [['kod editörü', 'kod editoru'], () => openApp('codeeditor')],
                [['fotoğraf', 'fotograf', 'resim'], () => openApp('photoviewer')],
                [['yapışkan not', 'yapiskan not'], () => openApp('stickynotes')],
                [['mağaza', 'magaza', 'market'], () => openApp('dw')],
                [['ekran görüntüsü'], () => takeScreenshot()]
            ];
            for (const [keywords, action] of map) {
                if (keywords.some(k => t.includes(k))) { action(); return; }
            }
            if (typeof askBerkeAI === 'function') { askBerkeAI(transcript); return; }
            openAIWidget();
            setTimeout(() => {
                const input = document.getElementById('ai-input');
                if (input) {
                    input.value = transcript;
                    sendAIMessage();
                }
            }, 300);
        }
