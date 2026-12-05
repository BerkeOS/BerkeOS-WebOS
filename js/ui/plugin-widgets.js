
        const PluginWidgets = {
            PRESETS: [
                {
                    id: 'preset-clock',
                    name: 'Dijital Saat',
                    icon: '🕐',
                    html: '<div style="font-family:monospace;text-align:center;padding-top:14px;">' +
                        '<div id="pwClockTime" style="font-size:28px;font-weight:700;letter-spacing:1px;">--:--:--</div>' +
                        '<div id="pwClockDate" style="font-size:11px;color:#9aa4b2;margin-top:4px;"></div></div>' +
                        '<script>function pwTick(){var d=new Date();document.getElementById("pwClockTime").textContent=d.toLocaleTimeString("tr-TR");document.getElementById("pwClockDate").textContent=d.toLocaleDateString("tr-TR",{weekday:"long",day:"numeric",month:"long"});}pwTick();setInterval(pwTick,1000);</script>'
                },
                {
                    id: 'preset-quote',
                    name: 'Günün Sözü',
                    icon: '💬',
                    html: '<div style="padding:6px 4px;">' +
                        '<div id="pwQuoteText" style="font-size:12.5px;line-height:1.5;font-style:italic;"></div>' +
                        '<button id="pwQuoteBtn" style="margin-top:10px;padding:4px 10px;background:rgba(0,212,255,0.15);border:1px solid rgba(0,212,255,0.2);border-radius:6px;color:#00D4FF;cursor:pointer;font-size:11px;">🔄 Yeni Söz</button></div>' +
                        '<script>' +
                        'var pwQuotes=["Basitlik, karmaşıklığın nihai halidir.","Bugün yapabileceğini yarına bırakma.","Kod yazmak kolaydır, iyi kod yazmak sanattır.","En iyi zaman, şimdi.","Küçük adımlar, büyük yolculuklar yapar."];' +
                        'function pwNewQuote(){document.getElementById("pwQuoteText").textContent="\\u201C"+pwQuotes[Math.floor(Math.random()*pwQuotes.length)]+"\\u201D";}' +
                        'pwNewQuote();document.getElementById("pwQuoteBtn").onclick=pwNewQuote;' +
                        '</script>'
                },
                {
                    id: 'preset-counter',
                    name: 'Hızlı Sayaç',
                    icon: '🔢',
                    html: '<div style="text-align:center;padding-top:6px;">' +
                        '<div id="pwCountVal" style="font-size:34px;font-weight:700;">0</div>' +
                        '<div style="display:flex;gap:8px;justify-content:center;margin-top:8px;">' +
                        '<button id="pwCountMinus" style="width:34px;height:34px;border-radius:8px;border:1px solid rgba(255,71,87,0.3);background:rgba(255,71,87,0.12);color:#ff8a94;font-size:16px;cursor:pointer;">−</button>' +
                        '<button id="pwCountPlus" style="width:34px;height:34px;border-radius:8px;border:1px solid rgba(76,217,123,0.3);background:rgba(76,217,123,0.15);color:#4CD97B;font-size:16px;cursor:pointer;">+</button>' +
                        '</div></div>' +
                        '<script>var pwN=0;var pwEl=document.getElementById("pwCountVal");document.getElementById("pwCountPlus").onclick=function(){pwN++;pwEl.textContent=pwN;};document.getElementById("pwCountMinus").onclick=function(){pwN--;pwEl.textContent=pwN;};</script>'
                },
                {
                    id: 'preset-todo',
                    name: 'Mini Yapılacaklar',
                    icon: '✅',
                    html: '<div id="pwTodoList" style="font-size:12px;"></div>' +
                        '<script>' +
                        'var pwItems=[{t:"BerkeOS\'u keşfet",d:false},{t:"Bir widget dene",d:false},{t:"Masaüstünü özelleştir",d:false}];' +
                        'function pwRenderTodo(){var el=document.getElementById("pwTodoList");el.innerHTML=pwItems.map(function(it,i){' +
                        'return "<div style=\\"display:flex;align-items:center;gap:8px;padding:4px 0;cursor:pointer;\\" onclick=\\"pwToggle("+i+")\\">" +' +
                        '"<span style=\\"width:14px;height:14px;border-radius:4px;border:1px solid #00D4FF;display:inline-flex;align-items:center;justify-content:center;font-size:10px;color:#00D4FF;\\">"+(it.d?"✓":"")+"</span>" +' +
                        '"<span style=\\"color:"+(it.d?"#666;text-decoration:line-through":"#ddd")+";\\">"+it.t+"</span></div>";' +
                        '}).join("");}' +
                        'function pwToggle(i){pwItems[i].d=!pwItems[i].d;pwRenderTodo();}' +
                        'pwRenderTodo();' +
                        '</script>'
                }
            ],

            installPreset: function(id) {
                const preset = this.PRESETS.find(p => p.id === id);
                if (!preset) return;
                this.add(preset.name, preset.html);
                showNotification(t('plugins.added_title', '🧩 Eklenti Eklendi'), preset.name + ' masaüstüne eklendi.', preset.icon || '🧩');
            },

            exportAll: function() {
                const list = this.load();
                if (!list.length) {
                    showNotification(t('plugins.export_empty_title', 'ℹ️ Boş'), t('plugins.export_empty_msg', 'Dışa aktarılacak widget yok.'), 'ℹ️');
                    return;
                }
                const payload = list.map(w => ({ name: w.name, html: w.html }));
                const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'berkeos_widgets_' + Date.now() + '.json';
                document.body.appendChild(a);
                a.click();
                a.remove();
                setTimeout(() => URL.revokeObjectURL(url), 2000);
                showNotification(t('plugins.exported_title', '📤 Dışa Aktarıldı'), t('plugins.exported_msg', 'Widget\'lar JSON olarak indirildi.'), '📤', true);
            },

            importFromFile: function(file) {
                if (!file) return;
                const reader = new FileReader();
                reader.onload = (e) => {
                    let parsed;
                    try { parsed = JSON.parse(e.target.result); } catch (err) {
                        showNotification(t('plugins.import_error_title', '❌ Geçersiz Dosya'), t('plugins.import_error_msg', 'Bu dosya geçerli bir widget JSON\'u değil.'), '❌');
                        return;
                    }
                    if (!Array.isArray(parsed)) {
                        showNotification(t('plugins.import_error_title', '❌ Geçersiz Dosya'), t('plugins.import_error_msg', 'Bu dosya geçerli bir widget JSON\'u değil.'), '❌');
                        return;
                    }
                    const list = this.load();
                    let added = 0;
                    parsed.forEach(item => {
                        if (item && typeof item.name === 'string' && typeof item.html === 'string' && item.html.length < 200000) {
                            list.push({ id: 'pw_' + Date.now() + '_' + (added++), name: item.name.slice(0, 80), html: item.html, enabled: true });
                        }
                    });
                    if (!added) {
                        showNotification(t('plugins.import_error_title', '❌ Geçersiz Dosya'), t('plugins.import_error_msg', 'Bu dosya geçerli bir widget JSON\'u değil.'), '❌');
                        return;
                    }
                    this.save(list);
                    this.renderAll();
                    renderPluginStoreSection();
                    showNotification(t('plugins.imported_title', '📥 İçe Aktarıldı'), added + ' widget eklendi.', '📥', true);
                };
                reader.onerror = () => showNotification(t('common.error', '❌ Hata'), t('plugins.import_read_error', 'Dosya okunamadı.'), '❌');
                reader.readAsText(file);
            },

            load: function() {
                try { return JSON.parse(localStorage.getItem('berkeos_plugin_widgets') || '[]'); }
                catch (e) { return []; }
            },
            save: function(list) {
                localStorage.setItem('berkeos_plugin_widgets', JSON.stringify(list));
            },
            add: function(name, html) {
                const list = this.load();
                list.push({ id: 'pw_' + Date.now(), name, html, enabled: true });
                this.save(list);
                this.renderAll();
            },
            remove: function(id) {
                const list = this.load().filter(w => w.id !== id);
                this.save(list);
                this.renderAll();
                renderPluginStoreSection();
            },
            toggle: function(id) {
                const list = this.load();
                const w = list.find(x => x.id === id);
                if (w) w.enabled = !w.enabled;
                this.save(list);
                this.renderAll();
                renderPluginStoreSection();
            },
            renderAll: function() {
                document.querySelectorAll('.plugin-widget-box').forEach(el => el.remove());
                const container = document.getElementById('desktop-widgets');
                if (!container) return;

                this.load().filter(w => w.enabled).forEach(w => {
                    const box = document.createElement('div');
                    box.className = 'plugin-widget-box';
                    box.style.cssText = 'width:220px;min-height:120px;background:rgba(0,0,0,0.25);border:1px solid rgba(255,255,255,0.08);border-radius:10px;overflow:hidden;margin-top:8px;';
                    const iframe = document.createElement('iframe');
                    iframe.sandbox = 'allow-scripts';
                    iframe.style.cssText = 'width:100%;height:120px;border:none;background:transparent;';
                    iframe.srcdoc = w.html;
                    box.appendChild(iframe);
                    container.appendChild(box);
                });

                BerkeOS.plugins.forEach(p => {
                    if (p.id === 'weather-widget') return;
                    if (p.render) {
                        const box = document.createElement('div');
                        if (p.id === 'weather-widget') {
                            box.className = 'plugin-widget-box widget-weather-card';
                            box.id = 'widget-weather-card';
                        } else {
                            box.className = 'plugin-widget-box';
                            box.style.cssText = 'width:220px;min-height:120px;background:rgba(0,0,0,0.25);border:1px solid rgba(255,255,255,0.08);border-radius:10px;padding:10px;color:#fff;margin-top:8px;';
                        }
                        box.innerHTML = p.render();
                        container.appendChild(box);
                    }
                });

                if (typeof applyWidgetVisibility === 'function') applyWidgetVisibility();
            }
        };

        function renderPluginStoreSection() {
            const el = document.getElementById('plugin-store-list');
            if (!el) return;
            const list = PluginWidgets.load();

            const galleryHtml = `
                <div style="margin-bottom:14px;">
                    <div style="font-size:11.5px;color:#9aa4b2;margin-bottom:6px;">🏪 ${t('plugins.gallery_title', 'Hazır Widget Galerisi')}</div>
                    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px;">
                        ${PluginWidgets.PRESETS.map(p => `
                            <div style="background:rgba(255,255,255,0.04);border-radius:10px;padding:10px;text-align:center;border:1px solid rgba(255,255,255,0.05);">
                                <div style="font-size:22px;">${p.icon}</div>
                                <div style="color:#ddd;font-size:11.5px;margin:4px 0 8px;">${p.name}</div>
                                <button onclick="PluginWidgets.installPreset('${p.id}')" style="padding:3px 10px;background:rgba(0,212,255,0.15);border:1px solid rgba(0,212,255,0.2);border-radius:6px;color:#00D4FF;cursor:pointer;font-size:10.5px;width:100%;">📥 ${t('plugins.install', 'Yükle')}</button>
                            </div>
                        `).join('')}
                    </div>
                </div>
                <div style="display:flex;gap:8px;margin-bottom:10px;">
                    <button onclick="PluginWidgets.exportAll()" style="flex:1;padding:6px 10px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.06);border-radius:6px;color:#ccc;cursor:pointer;font-size:11px;">📤 ${t('plugins.export', 'Dışa Aktar (JSON)')}</button>
                    <button onclick="document.getElementById('plugin-import-file').click()" style="flex:1;padding:6px 10px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.06);border-radius:6px;color:#ccc;cursor:pointer;font-size:11px;">📥 ${t('plugins.import', 'İçe Aktar (JSON)')}</button>
                    <input type="file" id="plugin-import-file" accept="application/json,.json" style="display:none;" onchange="PluginWidgets.importFromFile(this.files[0]); this.value='';">
                </div>
                <div style="font-size:11.5px;color:#9aa4b2;margin-bottom:6px;">🧩 ${t('plugins.installed_title', 'Yüklü Widgetlar')}</div>
            `;

            const listHtml = list.length === 0 ? `<div style="color:#666;font-size:12px;">${t('plugins.none_added', 'Henüz eklenti eklenmedi.')}</div>` :
                list.map(w => `
                    <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px;background:rgba(255,255,255,0.03);border-radius:8px;margin-bottom:6px;">
                        <span style="font-size:13px;color:#ddd;">🧩 ${w.name}</span>
                        <div style="display:flex;gap:6px;">
                            <button onclick="PluginWidgets.toggle('${w.id}')" style="padding:3px 10px;background:rgba(0,212,255,0.12);border:1px solid rgba(0,212,255,0.25);border-radius:6px;color:#00D4FF;cursor:pointer;font-size:11px;">${w.enabled ? 'Devre Dışı Bırak' : 'Etkinleştir'}</button>
                            <button onclick="PluginWidgets.remove('${w.id}')" style="padding:3px 10px;background:rgba(255,71,87,0.12);border:1px solid rgba(255,71,87,0.25);border-radius:6px;color:#ff8a94;cursor:pointer;font-size:11px;">Sil</button>
                        </div>
                    </div>
                `).join('');

            el.innerHTML = galleryHtml + listHtml;
        }

        function pluginStoreAddWidget() {
            const name = document.getElementById('plugin-widget-name');
            const html = document.getElementById('plugin-widget-html');
            if (!name || !html || !name.value.trim() || !html.value.trim()) {
                showNotification(t('plugins.missing_info_title', '⚠️ Eksik Bilgi'), t('plugins.missing_info_msg', 'İsim ve HTML kodu girin.'), '⚠️');
                return;
            }
            PluginWidgets.add(name.value.trim(), html.value);
            name.value = '';
            html.value = '';
            renderPluginStoreSection();
            showNotification(t('plugins.added_title', '🧩 Eklenti Eklendi'), t('plugins.added_msg', 'Widget masaüstüne eklendi.'), '🧩');
        }
