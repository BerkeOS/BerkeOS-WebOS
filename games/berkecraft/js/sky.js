(function () {
  'use strict';
  const BC = window.BC = window.BC || {};

  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

  const ZEN_DAY = [0.30, 0.53, 0.92], HOR_DAY = [0.64, 0.79, 0.98];
  const ZEN_NIGHT = [0.008, 0.014, 0.055], HOR_NIGHT = [0.03, 0.045, 0.105];
  const SUNSET = [1.0, 0.52, 0.24];

  const Sky = {
    time: 0.04,
    days: 1,
    s: {},
    update: function (dt, dayLen) {
      this.time += dt / dayLen;
      while (this.time >= 1) { this.time -= 1; this.days++; }
      this.compute();
    },
    set: function (t) { this.time = ((t % 1) + 1) % 1; this.compute(); },
    compute: function () {
      const a = this.time * Math.PI * 2;
      const sun = norm([Math.cos(a), Math.sin(a), 0.22]);
      const moon = [-sun[0], -sun[1], -sun[2]];
      const elev = sun[1];
      const day = smooth(-0.14, 0.22, elev);
      const night = 1 - smooth(-0.22, 0.05, elev);
      const ss = Math.max(0, 1 - Math.abs(elev) / 0.32);
      let zen = mix(ZEN_NIGHT, ZEN_DAY, day), hor = mix(HOR_NIGHT, HOR_DAY, day);
      hor = mix(hor, SUNSET, ss * 0.55);
      zen = mix(zen, [0.35, 0.3, 0.55], ss * 0.18);
      const up = [0, 1, 0];
      const sR = norm(cross(up, sun)), sU = cross(sun, sR);
      const mR = norm(cross(up, moon)), mU = cross(moon, mR);
      this.s = {
        time: this.time, angle: a, sunDir: sun, moonDir: moon, sunRight: sR, sunUp: sU, moonRight: mR, moonUp: mU,
        day: day, night: night, sunset: ss, zenith: zen, horizon: hor, fog: hor
      };
      return this.s;
    },
    clock: function () {
      const h = (this.time * 24 + 6) % 24, hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
      return (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm;
    }
  };
  Sky.compute();
  BC.Sky = Sky;
})();
