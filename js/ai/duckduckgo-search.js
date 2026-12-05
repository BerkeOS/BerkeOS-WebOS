
        const DuckDuckGoSearch = {
            cache: new Map(),

            search: async function(query) {
                if (!query || query.trim() === '') {
                    return { success: false, error: 'Arama sorgusu boş olamaz.' };
                }
                if (typeof Firewall !== 'undefined' && Firewall.isBlocked('assistant')) {
                    return { success: false, error: 'Güvenlik Duvarı: BerkeAI için ağ erişimi kapalı.' };
                }

                const cached = this.cache.get(query);
                if (cached && Date.now() - cached.time < 300000) return cached.data;

                const instantUrl = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`;

                let instantData = null;
                try {
                    const res = await fetch(instantUrl);
                    instantData = await res.json();
                } catch (e) {
                    try {
                        const proxied = `https://api.allorigins.win/raw?url=${encodeURIComponent(instantUrl)}`;
                        const res = await fetch(proxied);
                        instantData = await res.json();
                    } catch (e2) {
                        return { success: false, error: 'DuckDuckGo\'ya erişilemedi (ağ/CORS hatası).' };
                    }
                }

                const relatedTopics = (instantData.RelatedTopics || [])
                    .filter(t => t.Text && t.FirstURL)
                    .slice(0, 8)
                    .map(t => ({ text: t.Text, url: t.FirstURL }));

                const result = {
                    success: true,
                    query: query,
                    abstract: instantData.AbstractText || null,
                    heading: instantData.Heading || null,
                    abstractUrl: instantData.AbstractURL || null,
                    relatedTopics: relatedTopics
                };

                this.cache.set(query, { data: result, time: Date.now() });
                setTimeout(() => this.cache.delete(query), 300000);
                return result;
            },

            formatResults: function(result) {
                if (!result.success) return `❌ ${result.error}`;

                let out = `🦆 DUCKDUCKGO: "${result.query}"\n${'═'.repeat(50)}\n`;
                if (result.heading) out += `📌 ${result.heading}\n`;
                if (result.abstract) {
                    out += `📝 ${result.abstract}\n`;
                    if (result.abstractUrl) out += `🔗 ${result.abstractUrl}\n`;
                    out += `${'─'.repeat(50)}\n`;
                }
                if (result.relatedTopics.length > 0) {
                    out += `📚 İLGİLİ KONULAR\n`;
                    result.relatedTopics.forEach(t => { out += `  • ${t.text}\n    🔗 ${t.url}\n`; });
                } else if (!result.abstract) {
                    out += 'Bu sorgu için doğrudan bir özet bulunamadı. Farklı anahtar kelimeler deneyin.\n';
                }
                return out;
            }
        };
