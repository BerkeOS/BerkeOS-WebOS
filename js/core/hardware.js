
        const hardware = {
            cpu: { model: 'Intel Core i9-14900K', cores: 24, speed: '3.2 GHz - 6.0 GHz Turbo', usage: 34 },
            ram: { total: 32, used: 15, speed: 'DDR5-7200', usage: 47 },
            storage: { total: 2048, used: 696, type: 'NVMe SSD Gen4', usage: 34 },
            gpu: { model: 'NVIDIA RTX 5090', vram: 24, usage: 12 },
            network: { ip: '192.168.1.100', status: t('taskbar.connected', 'Bağlı') },
            battery: { level: 85, charging: true }
        };

        function detectRealGPU(maxLen) {
            try {
                const canvas = document.createElement('canvas');
                const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
                if (gl) {
                    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
                    if (dbg) {
                        const renderer = gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL);
                        if (renderer) return String(renderer).slice(0, maxLen || 60);
                    }
                }
            } catch (e) {  }
            return null;
        }

        function getBerkeOSUptime() {
            const ms = Date.now() - performance.timeOrigin;
            const totalMin = Math.floor(ms / 60000);
            const days = Math.floor(totalMin / 1440);
            const hours = Math.floor((totalMin % 1440) / 60);
            const mins = totalMin % 60;
            const parts = [];
            if (days) parts.push(days + (getCurrentLocale?.().startsWith('tr') ? ' gün' : 'd'));
            if (hours || days) parts.push(hours + (getCurrentLocale?.().startsWith('tr') ? ' saat' : 'h'));
            parts.push(mins + (getCurrentLocale?.().startsWith('tr') ? ' dakika' : 'm'));
            return parts.join(' ');
        }
