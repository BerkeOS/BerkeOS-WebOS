
        const Magnifier = {
            active: false,
            zoom: 2,
            _onMove: null,
            _onWheel: null,
            _onKey: null
        };

        function isMagnifierOn() {
            return Magnifier.active;
        }

        function toggleMagnifier() {
            if (Magnifier.active) {
                magnifierOff();
            } else {
                magnifierOn();
            }
        }

        function magnifierOn() {
            if (Magnifier.active) return;
            Magnifier.active = true;
            Magnifier.zoom = 2;

            document.body.style.transition = 'transform 0.05s linear';
            document.body.style.transformOrigin = '50% 50%';

            Magnifier._onMove = (e) => magnifierApply(e.clientX, e.clientY);
            Magnifier._onWheel = (e) => {
                if (!Magnifier.active) return;
                e.preventDefault();
                Magnifier.zoom = Math.min(6, Math.max(1.2, Magnifier.zoom + (e.deltaY < 0 ? 0.2 : -0.2)));
                magnifierApply(e.clientX, e.clientY);
            };
            Magnifier._onKey = (e) => {
                if (e.key === 'Escape') magnifierOff();
            };

            document.addEventListener('mousemove', Magnifier._onMove);
            document.addEventListener('wheel', Magnifier._onWheel, { passive: false });
            document.addEventListener('keydown', Magnifier._onKey);

            const icon = document.getElementById('magnifier-tray-icon');
            if (icon) icon.classList.add('active');

            showNotification('🔍 ' + t('appname.magnifier', 'Büyüteç'), t('magnifier.hint', 'Büyüteç açık — fare tekerleğiyle yakınlaştır/uzaklaştır, kapatmak için tekrar tıkla.'), '🔍');

            magnifierApply(window.innerWidth / 2, window.innerHeight / 2);
        }

        function magnifierApply(x, y) {
            const z = Magnifier.zoom;
            document.body.style.transformOrigin = `${x}px ${y}px`;
            document.body.style.transform = `scale(${z})`;
        }

        function magnifierOff() {
            if (!Magnifier.active) return;
            Magnifier.active = false;
            document.body.style.transform = 'none';
            document.body.style.transformOrigin = '';
            document.body.style.transition = '';

            if (Magnifier._onMove) document.removeEventListener('mousemove', Magnifier._onMove);
            if (Magnifier._onWheel) document.removeEventListener('wheel', Magnifier._onWheel, { passive: false });
            if (Magnifier._onKey) document.removeEventListener('keydown', Magnifier._onKey);
            Magnifier._onMove = Magnifier._onWheel = Magnifier._onKey = null;

            const icon = document.getElementById('magnifier-tray-icon');
            if (icon) icon.classList.remove('active');
        }
