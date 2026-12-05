(function () {
  'use strict';
  const BC = window.BC = window.BC || {};

  const Input = {
    keys: {}, mouse: [false, false, false], dx: 0, dy: 0, wheel: 0,
    enabled: false,
    locked: false,
    touchMode: false,
    stick: { x: 0, y: 0 }, tJump: false, tSneak: false,
    onKey: null, onLockChange: null, onMouseDown: null, onLockError: null,
    canvas: null,
    dragLook: false,

    init: function (canvas) {
      this.canvas = canvas;
      this.touchMode = ('ontouchstart' in window) && window.matchMedia && matchMedia('(pointer: coarse)').matches;

      addEventListener('keydown', e => {
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
        if (this.keys[e.code] && e.repeat) { if (this.enabled) e.preventDefault(); return; }
        this.keys[e.code] = true;
        if (this.enabled && /^(Space|Tab|F3|F5|ArrowUp|ArrowDown|ArrowLeft|ArrowRight|Slash)$/.test(e.code) && !(e.code === 'F5' && e.ctrlKey)) e.preventDefault();
        if (this.enabled && e.ctrlKey && (e.code === 'KeyW' || e.code === 'KeyS')) e.preventDefault();
        if (this.onKey) this.onKey(e.code, e);
      });
      addEventListener('keyup', e => { this.keys[e.code] = false; });
      addEventListener('blur', () => { this.keys = {}; this.mouse = [false, false, false]; });

      canvas.addEventListener('mousedown', e => {
        if (!this.enabled) return;
        if (!this.locked && !this.dragLook && !this.touchMode) { this.lock(); return; }
        this.mouse[e.button] = true;
        if (this.onMouseDown) this.onMouseDown(e.button, e);
        e.preventDefault();
      });
      addEventListener('mouseup', e => { this.mouse[e.button] = false; });
      canvas.addEventListener('contextmenu', e => e.preventDefault());
      addEventListener('mousemove', e => {
        if (!this.enabled) return;
        if (this.locked || this.dragLook) { this.dx += e.movementX || 0; this.dy += e.movementY || 0; }
      });
      canvas.addEventListener('wheel', e => { if (this.enabled) { this.wheel += Math.sign(e.deltaY); e.preventDefault(); } }, { passive: false });

      document.addEventListener('pointerlockchange', () => {
        const was = this.locked;
        this.locked = document.pointerLockElement === canvas;
        if (was && !this.locked) { this.mouse = [false, false, false]; }
        if (this.onLockChange) this.onLockChange(this.locked, was);
      });
      document.addEventListener('pointerlockerror', () => { if (this.onLockError) this.onLockError(); });

      if (this.touchMode) this.initTouch();
    },

    lock: function () {
      if (this.touchMode) return;
      try {
        const p = this.canvas.requestPointerLock();
        if (p && p.catch) p.catch(() => { if (this.onLockError) this.onLockError(); });
      } catch (e) { if (this.onLockError) this.onLockError(); }
    },
    unlock: function () { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {} },

    take: function () { const r = { dx: this.dx, dy: this.dy, wheel: this.wheel }; this.dx = this.dy = this.wheel = 0; return r; },
    down: function (code) { return !!this.keys[code]; },

    initTouch: function () {
      const root = document.getElementById('touch'); if (!root) return;
      root.classList.remove('hidden');
      const pad = document.getElementById('t-stick'), knob = document.getElementById('t-knob');
      let stickId = null, lookId = null, lx = 0, ly = 0, cx = 0, cy = 0;
      const R = 52;
      pad.addEventListener('touchstart', e => {
        const t = e.changedTouches[0]; stickId = t.identifier;
        const r = pad.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2;
        mv(t); e.preventDefault(); e.stopPropagation();
      }, { passive: false });
      const mv = t => {
        let dx = t.clientX - cx, dy = t.clientY - cy; const m = Math.hypot(dx, dy);
        if (m > R) { dx = dx / m * R; dy = dy / m * R; }
        knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
        this.stick.x = dx / R; this.stick.y = dy / R;
      };
      addEventListener('touchmove', e => {
        for (const t of e.changedTouches) {
          if (t.identifier === stickId) mv(t);
          else if (t.identifier === lookId) { this.dx += (t.clientX - lx) * 1.4; this.dy += (t.clientY - ly) * 1.4; lx = t.clientX; ly = t.clientY; }
        }
        if (this.enabled) e.preventDefault();
      }, { passive: false });
      const end = e => {
        for (const t of e.changedTouches) {
          if (t.identifier === stickId) { stickId = null; knob.style.transform = ''; this.stick.x = this.stick.y = 0; }
          if (t.identifier === lookId) lookId = null;
        }
      };
      addEventListener('touchend', end); addEventListener('touchcancel', end);
      this.canvas.addEventListener('touchstart', e => {
        for (const t of e.changedTouches) if (lookId === null) { lookId = t.identifier; lx = t.clientX; ly = t.clientY; }
        e.preventDefault();
      }, { passive: false });
      const hold = (id, on, off) => {
        const el = document.getElementById(id);
        el.addEventListener('touchstart', e => { on(); e.preventDefault(); e.stopPropagation(); }, { passive: false });
        el.addEventListener('touchend', e => { if (off) off(); e.preventDefault(); e.stopPropagation(); }, { passive: false });
        el.addEventListener('touchcancel', () => { if (off) off(); });
      };
      hold('t-jump', () => { this.tJump = true; this.keys.Space = true; }, () => { this.tJump = false; this.keys.Space = false; });
      hold('t-break', () => { this.mouse[0] = true; if (this.onMouseDown) this.onMouseDown(0); }, () => { this.mouse[0] = false; });
      hold('t-place', () => { this.mouse[2] = true; if (this.onMouseDown) this.onMouseDown(2); }, () => { this.mouse[2] = false; });
      hold('t-fly', () => { if (this.onKey) this.onKey('KeyF'); }, null);
      hold('t-inv', () => { if (this.onKey) this.onKey('KeyE'); }, null);
      hold('t-pause', () => { if (this.onKey) this.onKey('Escape'); }, null);
    }
  };
  BC.Input = Input;
})();
