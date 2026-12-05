
        const TaskbarPeek = {
            HOVER_DELAY_MS: 380,
            HIDE_DELAY_MS: 150,
            PREVIEW_W: 220,

            _showTimer: null,
            _hideTimer: null,
            _panel: null,

            attach: function(btn, appId, appName, appIcon) {
                btn.addEventListener('mouseenter', () => {
                    clearTimeout(this._hideTimer);
                    clearTimeout(this._showTimer);
                    this._showTimer = setTimeout(() => this._show(appId, appName, appIcon, btn), this.HOVER_DELAY_MS);
                });
                btn.addEventListener('mouseleave', () => {
                    clearTimeout(this._showTimer);
                    this._scheduleHide();
                });
            },

            _scheduleHide: function() {
                clearTimeout(this._hideTimer);
                this._hideTimer = setTimeout(() => {
                    if (this._panel && this._panel.matches(':hover')) return;
                    this._hide();
                }, this.HIDE_DELAY_MS);
            },

            _show: function(appId, appName, appIcon, btn) {
                const win = document.querySelector(`.window[data-app="${appId}"]`);
                if (!win) return;
                this._hide();

                const actualW = win.offsetWidth || parseInt(win.style.width) || 700;
                const actualH = win.offsetHeight || parseInt(win.style.height) || 500;
                const scale = this.PREVIEW_W / actualW;
                const thumbH = Math.max(70, Math.round(actualH * scale));

                const clone = win.cloneNode(true);
                clone.removeAttribute('id');
                clone.classList.remove('minimized');
                clone.style.setProperty('display', 'flex', 'important');
                clone.style.position = 'absolute';
                clone.style.top = '0';
                clone.style.left = '0';
                clone.style.margin = '0';
                clone.style.width = actualW + 'px';
                clone.style.height = actualH + 'px';
                clone.style.transform = `scale(${scale})`;
                clone.style.transformOrigin = 'top left';
                clone.style.pointerEvents = 'none';
                clone.style.transition = 'none';

                const panel = document.createElement('div');
                panel.className = 'taskbar-peek glass';

                const header = document.createElement('div');
                header.className = 'taskbar-peek-header';
                header.innerHTML = `${appIconHtml(appId, appIcon, 14)} <span>${Security.escapeHtml(appName)}</span>`;

                const thumbWrap = document.createElement('div');
                thumbWrap.className = 'taskbar-peek-thumb';
                thumbWrap.style.height = thumbH + 'px';
                thumbWrap.appendChild(clone);

                panel.appendChild(header);
                panel.appendChild(thumbWrap);
                document.body.appendChild(panel);

                const btnRect = btn.getBoundingClientRect();
                const panelW = this.PREVIEW_W + 12;
                let left = btnRect.left + btnRect.width / 2 - panelW / 2;
                left = Math.max(8, Math.min(window.innerWidth - panelW - 8, left));
                panel.style.left = left + 'px';
                panel.style.bottom = (window.innerHeight - btnRect.top + 10) + 'px';

                panel.addEventListener('mouseenter', () => clearTimeout(this._hideTimer));
                panel.addEventListener('mouseleave', () => this._scheduleHide());
                panel.addEventListener('click', () => {
                    this._hide();
                    btn.click();
                });

                this._panel = panel;
            },

            _hide: function() {
                if (this._panel) { this._panel.remove(); this._panel = null; }
            }
        };

        window.TaskbarPeek = TaskbarPeek;
