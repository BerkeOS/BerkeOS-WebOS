
        const PowerManager = {
            _battery: null,
            _simTimer: null,
            _lowNotified: false,
            _usingReal: false,

            init: async function() {
                if (typeof navigator !== 'undefined' && typeof navigator.getBattery === 'function') {
                    try {
                        const battery = await navigator.getBattery();
                        this._battery = battery;
                        this._usingReal = true;
                        hardware.battery.real = true;
                        this._applyFromBattery();
                        battery.addEventListener('levelchange', () => this._applyFromBattery());
                        battery.addEventListener('chargingchange', () => this._applyFromBattery());
                        return;
                    } catch (e) {
                    }
                }
                hardware.battery.real = false;
                this._startSimulation();
            },

            _applyFromBattery: function() {
                hardware.battery.level = Math.round(this._battery.level * 100);
                hardware.battery.charging = this._battery.charging;
                if (typeof updateBattery === 'function') updateBattery();
                this._checkLowBattery();
            },

            _startSimulation: function() {
                if (this._simTimer) return;
                this._simTimer = setInterval(() => {
                    const b = hardware.battery;
                    if (b.charging) {
                        b.level = Math.min(100, b.level + 1);
                        if (b.level >= 100) b.charging = false;
                    } else {
                        b.level = Math.max(1, b.level - 1);
                        if (b.level <= 12 && Math.random() < 0.25) b.charging = true;
                    }
                    if (typeof updateBattery === 'function') updateBattery();
                    this._checkLowBattery();
                }, 45000);
            },

            _checkLowBattery: function() {
                const b = hardware.battery;
                if (b.level <= 20 && !b.charging) {
                    if (this._lowNotified) return;
                    this._lowNotified = true;
                    if (typeof showNotification !== 'function') return;
                    const alreadySaver = (typeof PowerModes !== 'undefined' && PowerModes.current === 'saver');
                    showNotification(
                        t('power.low_title', '🔋 Düşük Pil'),
                        t('power.low_desc', "Pil %{level}'e düştü. Enerji Tasarrufu moduna geçmek ister misiniz?", { level: b.level }),
                        '🔋',
                        false,
                        alreadySaver ? {} : {
                            actions: [
                                {
                                    label: t('power.low_action_saver', 'Enerji Tasarrufuna Geç'),
                                    onClick: function() {
                                        if (typeof PowerModes !== 'undefined') PowerModes.set('saver');
                                    }
                                }
                            ]
                        }
                    );
                } else if (b.level > 35 || b.charging) {
                    this._lowNotified = false;
                }
            }
        };

        window.PowerManager = PowerManager;
