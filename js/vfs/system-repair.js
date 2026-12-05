
        const SystemRepair = {
            restoreCriticalPaths: function() {
                if (!VirtualFS.root.children['Windows']) {
                    VirtualFS.root.children['Windows'] = { type: 'folder', children: {} };
                }
                const win = VirtualFS.root.children['Windows'];
                if (!win.children['system32']) {
                    win.children['system32'] = { type: 'folder', children: {} };
                }
                const sys32 = win.children['system32'];
                if (!sys32.children['drivers']) {
                    sys32.children['drivers'] = { type: 'folder', children: {} };
                }
                if (!sys32.children['config']) {
                    sys32.children['config'] = {
                        type: 'folder',
                        children: {
                            'system.log': {
                                type: 'file',
                                content: `[System] ${t('sysrepair.repaired_log', 'Onarıldı')}: ${new Date().toISOString()}\n[System] ${t('sysrepair.reactive_log', 'BerkeOS v7 Ultimate yeniden aktif')}`,
                                size: '60 B',
                                created: new Date().toISOString(),
                                modified: new Date().toISOString(),
                                permissions: 'rw-------'
                            }
                        }
                    };
                }

                if (!VirtualFS.root.children['Program Files']) {
                    VirtualFS.root.children['Program Files'] = { type: 'folder', children: {} };
                }
                const pf = VirtualFS.root.children['Program Files'];
                if (!pf.children['BerkeOS']) {
                    pf.children['BerkeOS'] = { type: 'folder', children: {} };
                }
                if (!pf.children['BerkeOS'].children['config.json']) {
                    pf.children['BerkeOS'].children['config.json'] = {
                        type: 'file',
                        content: JSON.stringify({ version: '7.0.0', restored: true }, null, 2),
                        size: '60 B',
                        created: new Date().toISOString(),
                        modified: new Date().toISOString(),
                        permissions: 'rw-r--r--'
                    };
                }

                if (!VirtualFS.root.children['Sistem']) {
                    VirtualFS.root.children['Sistem'] = { type: 'folder', children: {} };
                }
                const sis = VirtualFS.root.children['Sistem'];
                if (!sis.children['Çekirdek']) sis.children['Çekirdek'] = { type: 'folder', children: {} };
                if (!sis.children['Sürücüler']) sis.children['Sürücüler'] = { type: 'folder', children: {} };
                const cekirdek = sis.children['Çekirdek'];
                const suruculer = sis.children['Sürücüler'];
                const kernelFiles = {
                    'kernel.bin': 'BerkeOS Kernel v7.2',
                    'hal.dll': 'Hardware Abstraction Layer'
                };
                const driverFiles = {
                    'display.drv': 'Display Driver v1.0',
                    'network.drv': 'Network Driver v1.0',
                    'audio.drv': 'Audio Driver v1.0',
                    'input.drv': 'Input Driver v1.0'
                };
                for (const [name, content] of Object.entries(kernelFiles)) {
                    if (!cekirdek.children[name]) {
                        cekirdek.children[name] = { type: 'file', content, size: VirtualFS.formatSize(content.length), created: new Date().toISOString(), modified: new Date().toISOString(), permissions: 'r--r--r--', systemFile: true };
                    }
                }
                for (const [name, content] of Object.entries(driverFiles)) {
                    if (!suruculer.children[name]) {
                        suruculer.children[name] = { type: 'file', content, size: VirtualFS.formatSize(content.length), created: new Date().toISOString(), modified: new Date().toISOString(), permissions: 'r--r--r--', systemFile: true };
                    }
                }

                VirtualFS._checkCriticalPaths();
                VirtualFS.scheduleSave();

                const panic = document.getElementById('kernel-panic-overlay');
                if (panic) panic.remove();
                const desktop = document.getElementById('desktop');
                const taskbar = document.getElementById('taskbar');
                const recoveryActive = document.getElementById('recovery-screen')?.classList.contains('active');
                if (desktop && desktop.style.display === 'none' && !recoveryActive) {
                    desktop.style.display = 'block';
                }
                if (taskbar && taskbar.style.display === 'none' && !recoveryActive) {
                    taskbar.style.display = 'flex';
                }
            }
        };
