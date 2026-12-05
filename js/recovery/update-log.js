
        const UpdateLog = {
            seedIfEmpty: async function() {
                const existing = await BerkeDB.get('update_log');
                if (existing && existing.length) return existing;
                const seed = [
                    { id: 3, title: 'Sürücü Güncellemesi: display.drv v1.3', date: new Date(Date.now() - 86400000 * 2).toISOString() },
                    { id: 2, title: 'Güvenlik Güncellemesi KB6002', date: new Date(Date.now() - 86400000 * 9).toISOString() },
                    { id: 1, title: 'BerkeOS v7 Ultimate Kümülatif Güncelleme', date: new Date(Date.now() - 86400000 * 20).toISOString() }
                ];
                await BerkeDB.set('update_log', seed);
                return seed;
            },
            list: async function() {
                return this.seedIfEmpty();
            },
            undoLast: async function(count) {
                let log = await this.list();
                log = log.sort((a, b) => new Date(b.date) - new Date(a.date));
                const removed = log.slice(0, count);
                const remaining = log.slice(count);
                await BerkeDB.set('update_log', remaining);
                return removed;
            }
        };
