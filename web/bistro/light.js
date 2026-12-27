// How light behaves on the canvas: lamps with their own colour, reach and flicker, stepped falloff,
// shadows that point away from the nearest lamp and a lit edge on the pigs. The numbers are D.LIGHTS in data.js.
(function () {
  'use strict';
  const D = window.DATA, BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], STEPS = 7;
  window.LIGHT = (S, g) => {
    const lm = document.createElement('canvas'), lg = lm.getContext('2d'), ec = document.createElement('canvas'), eg = ec.getContext('2d'); ec.width = ec.height = 64;
    const masks = {}; let lamps = [], last = [], dark = 0, T = 0;
    const X = { get dark() { return dark; } };
    X.resize = () => { lm.width = S.W; lm.height = S.H; };
    X.begin = t => { T = t; last = lamps; lamps = []; };
    const mix = (a, b, t) => { const p = a.split(','), q = b.split(','); return p.map((v, i) => Math.round(+v + (q[i] - v) * t)).join(); };

    // One lamp: a name from D.LIGHTS, or a plain reach in pixels with a colour.
    X.lamp = (x, y, kind, c) => {
      const opt = S.s && S.s.light, isMain = kind === 'ceiling' || kind === 'room';
      const l = D.LIGHTS[kind] || { c: c || '255,196,110', r: kind, k: .8, f: .02 }, h = Math.round(x * 3 + y) % 97;
      const calm = (S.still || (opt && opt.flicker === false)) ? 0 : 1;
      let k = l.k, dx = 0, col = l.c;
      if (isMain && opt && D.LIGHT_TONES[opt.tone]) col = D.LIGHT_TONES[opt.tone][1];
      if (isMain) k *= (opt ? opt.dim : 1); else if (kind !== 'moon') k *= (opt ? opt.glow : 1);
      if (l.pulse) k *= 1 + Math.sin(T * l.pulse + h) * l.f * calm;
      else { const n = (Math.sin(T * 11 + h) + Math.sin(T * 17.3 + h * 2) + Math.sin(T * 6.1 + h * 3)) / 3; k *= 1 + n * l.f * 1.4 * calm; if (l.f > .08) dx = Math.round(n * calm); }
      if (l.to) col = mix(l.c, l.to, calm ? Math.round((Math.sin(T * .35 + h) + 1) * 5) / 10 : .3);
      lamps.push({ x: Math.round(x) + dx, y: Math.round(y), r: l.r, k, c: col, cone: l.cone || '', warm: l.warm || 0 });
    };
    // The light is painted once per lamp type: rings with a dithered edge, like the rest of the pixel art.
    function mask(l) {
      const id = l.c + '|' + l.r + l.cone; if (masks[id]) return masks[id];
      const r = l.r, n = r * 2 + 1, m = document.createElement('canvas'), x = m.getContext('2d'), im = x.createImageData(n, n), [cr, cg, cb] = l.c.split(',').map(Number); m.width = m.height = n;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const a = i - r, b = j - r, d = Math.hypot(a, b); if (d >= r) continue;
        let v = 1 - d * d / r / r; v *= v;
        if (l.cone === 'shade' && d > 5) { const up = Math.abs(b) / d, q = Math.max(0, Math.min(1, (up - .3) / .4)); v *= .35 + .65 * q; } // a lampshade lets light out above and below
        if (l.cone === 'fire' && d > 5) v *= b > 0 ? 1 : 1 - .45 * -b / d; // a fireplace shines into the room
        const o = (j * n + i) * 4; im.data[o] = cr; im.data[o + 1] = cg; im.data[o + 2] = cb; im.data[o + 3] = Math.min(STEPS, Math.floor(v * STEPS + (BAYER[(j & 3) * 4 + (i & 3)] + .5) / 16)) / STEPS * 255;
      }
      x.putImageData(im, 0, 0); return masks[id] = m;
    }
    // Everything drawn so far is multiplied by the light that reaches it.
    X.apply = amb => {
      dark = 1 - (amb[0] + amb[1] + amb[2]) / 765; const warm = Math.min(1, lamps.reduce((a, l) => a + l.warm * l.k, 0)) * Math.min(1, dark * 2.4);
      lg.globalCompositeOperation = 'source-over'; lg.fillStyle = `rgb(${Math.min(255, amb[0] + Math.round(warm * 34))},${amb[1] + Math.round(warm * 10)},${amb[2]})`; lg.fillRect(0, 0, S.W, S.H);
      if (dark > .02) { lg.globalCompositeOperation = 'lighter'; for (const l of lamps) { lg.globalAlpha = Math.min(1, dark * 1.9 * l.k); lg.drawImage(mask(l), l.x - l.r, l.y - l.r); } lg.globalAlpha = 1; }
      g.globalCompositeOperation = 'multiply'; g.drawImage(lm, 0, 0);
      if (dark > .06) { g.globalCompositeOperation = 'lighter'; for (const l of lamps) { const r = Math.round(l.r * .45); g.globalAlpha = Math.min(.5, dark * .5 * l.k); g.drawImage(mask(l), l.x - r, l.y - r, r * 2, r * 2); } g.globalAlpha = 1; }
      g.globalCompositeOperation = 'source-over';
    };
    // Lamps that shine on a point, strongest first (from the last frame, because this one is still being drawn).
    const near = (x, y) => { const o = []; for (const l of last) { const dx = x - l.x, dy = y - l.y, d = Math.hypot(dx, dy); if (d > 9 && d < l.r) o.push({ l, dx: dx / d, dy: dy / d, s: l.k * (1 - d / l.r) }); } return o.sort((a, b) => b.s - a.s); };
    X.shadow = (cx, y, r) => {
      cx = Math.round(cx); y = Math.round(y); const h = Math.max(2, r / 5);
      g.fillStyle = 'rgba(36,24,36,.22)'; g.beginPath(); g.ellipse(cx, y, r, h, 0, 0, 7); g.fill();
      if (dark < .06) return;
      for (const q of near(cx, y).slice(0, 2)) { const len = r * (.45 + .5 * (1 - Math.min(1, q.s))), sx = Math.abs(q.dx) * len, sy = Math.abs(q.dy) * len * .35; g.fillStyle = `rgba(30,18,34,${Math.min(.34, q.s * dark * 1.5)})`; g.beginPath(); g.ellipse(Math.round(cx + q.dx * len), Math.round(y + q.dy * len * .35), r * .8 + sx * .5, h + sy * .6, 0, 0, 7); g.fill(); }
    };
    // The side of a sprite that faces the lamp catches its colour. Draws in the caller's (possibly mirrored) space.
    X.edge = (im, sx, sy, x, y, left, wx, wy) => {
      if (dark < .08) return; const q = near(wx, wy)[0]; if (!q || q.s < .08) return;
      const ux = Math.round(-q.dx * 1.4) * (left ? -1 : 1), uy = Math.round(-q.dy * 1.4); if (!ux && !uy) return;
      eg.globalCompositeOperation = 'source-over'; eg.clearRect(0, 0, 64, 64); eg.drawImage(im, sx, sy, 64, 64, 0, 0, 64, 64);
      eg.globalCompositeOperation = 'destination-out'; eg.drawImage(im, sx, sy, 64, 64, -ux, -uy, 64, 64);
      eg.globalCompositeOperation = 'source-in'; eg.fillStyle = `rgb(${q.l.c})`; eg.fillRect(0, 0, 64, 64);
      g.globalAlpha = Math.min(.85, q.s * dark * 3); g.drawImage(ec, x, y); g.globalAlpha = 1;
    };
    return X;
  };
})();
