
        const Firewall = {
            load: function() {
                try { return JSON.parse(localStorage.getItem('berkeos_firewall_blocked') || '[]'); }
                catch (e) { return []; }
            },
            isBlocked: function(appId) {
                return this.load().includes(appId);
            },
            toggle: function(appId) {
                let list = this.load();
                if (list.includes(appId)) list = list.filter(a => a !== appId);
                else list.push(appId);
                localStorage.setItem('berkeos_firewall_blocked', JSON.stringify(list));
                if (document.querySelector('.window[data-app="settings"]')) renderFirewallSection();
            }
        };

        function renderFirewallSection() {
            const el = document.getElementById('firewall-list');
            if (!el) return;
            const blocked = Firewall.load();
            const netApps = BerkeDW.apps
                .filter(a => ['browser', 'youtube', 'berkechat', 'berkesky'].includes(a.id) || a.id.startsWith('web_'))
                .concat([
                    { id: 'assistant', icon: '🤖', name: 'BerkeAI' },
                    { id: 'localimage', icon: '🎨', name: t('perm.app_localimage', 'Görsel Üretim (kendi sunucun)') },
                    { id: 'ocr', icon: '🔤', name: t('perm.app_ocr', 'OCR (motor/dil verisi indirme)') },
                    { id: 'photosearch', icon: '🖼️', name: t('perm.app_photosearch', 'BerkeAI Foto Arama (Gemini)') },
                    { id: 'weather', icon: '🌤️', name: t('perm.app_weather', 'Hava Durumu') },
                    { id: 'news', icon: '📰', name: t('perm.app_news', 'Haberler (Widget Paneli)') },
                    { id: 'apod', icon: '🚀', name: t('perm.app_apod', 'NASA Günün Fotoğrafı') },
                    { id: 'museum', icon: '🏛️', name: t('perm.app_museum', 'Müze Duvar Kağıdı') },
                    { id: 'lockcover', icon: '🖼️', name: t('perm.app_lockcover', 'Kilit Ekranı Fotoğrafı') },
                    { id: 'unsplash', icon: '📷', name: t('perm.app_unsplash', 'Unsplash Duvar Kağıdı') }
                ]);
            el.innerHTML = netApps.map(a => `
                <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px;background:rgba(255,255,255,0.03);border-radius:8px;margin-bottom:6px;">
                    <span style="font-size:13px;color:#ddd;">${a.icon} ${a.name}</span>
                    <button onclick="Firewall.toggle('${a.id}')" style="padding:4px 12px;border-radius:6px;border:1px solid ${blocked.includes(a.id) ? 'rgba(255,71,87,0.3)' : 'rgba(76,217,123,0.3)'};background:${blocked.includes(a.id) ? 'rgba(255,71,87,0.12)' : 'rgba(76,217,123,0.12)'};color:${blocked.includes(a.id) ? '#ff8a94' : '#4CD97B'};cursor:pointer;font-size:11.5px;">
                        ${blocked.includes(a.id) ? '🚫 ' + t('firewall.blocked', 'Engelli') : '✅ ' + t('firewall.allowed', 'İzinli')}
                    </button>
                </div>
            `).join('');
        }
