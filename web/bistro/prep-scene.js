// The pictures of cooking by hand: one small animated scene per step. Drawing only, the rules are in core.js.
'use strict';
(() => {
  const D = window.DATA, A = window.ATLAS.s, W = 184, H = 84, FLOOR = 62;
  const img = new Image(); img.src = 'assets/atlas.png';
  // the lane of the rhythm games: where the knife is, and how far apart the notes look
  const HIT = .22, SPREAD = 1.6, lane = (v, x) => HIT + (v - x) * SPREAD;
  const INK = '#4a2a22', WOOD = '#b9793f', WOOD2 = '#8a5630', STEEL = '#c9d2d6', STEEL2 = '#8d989f', POT = '#a1463c', POT2 = '#7c322c', CREAM = '#fbefd8', WATER = '#7fc4dc', GOLD = '#ffd166', DOUGH = '#f0d9a8', DOUGH2 = '#d4b47a';
  let c, bits = [], shake = 0, chop = 0, last = 0;

  const box = (x, y, w, h, fill, line) => { c.fillStyle = line || INK; c.fillRect(Math.round(x) - 1, Math.round(y) - 1, Math.round(w) + 2, Math.round(h) + 2); c.fillStyle = fill; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const px = (x, y, w, h, fill) => { c.fillStyle = fill; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const oval = (x, y, rx, ry, fill, line) => { // a pixel ellipse, row by row
    for (let i = -ry - 1; i <= ry + 1; i++) { const w = Math.round((rx + 1) * Math.sqrt(Math.max(0, 1 - (i * i) / ((ry + 1) * (ry + 1))))); px(x - w, y + i, w * 2, 1, line || INK); }
    for (let i = -ry; i <= ry; i++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (i * i) / (ry * ry || 1)))); px(x - w, y + i, w * 2, 1, fill); }
  };
  const sprite = (name, x, y, k, from, to) => { // centred on x, standing on y; from and to cut it in pieces
    const a = A[name]; if (!a || !img.complete) return; k = k || 1; from = from || 0; to = to == null ? 1 : to;
    c.drawImage(img, a[0] + a[2] * from, a[1], a[2] * (to - from), a[3], Math.round(x - a[2] * k / 2 + a[2] * k * from), Math.round(y - a[3] * k), a[2] * (to - from) * k, a[3] * k);
  };
  const burst = (x, y, color, n, up) => { for (let i = 0; i < n; i++) bits.push({ x, y, vx: (Math.random() - .5) * 90, vy: -Math.random() * (up || 80) - 10, t: .5 + Math.random() * .4, color, s: 1 + (Math.random() < .4) }); };
  const veg = d => Object.keys(D.DISHES[d].need).map(v => 'i_' + v);

  // where to hit: two brackets on the board
  const target = x => { for (const s of [-1, 1]) { px(x + s * 13 - 1, 60, 2, 9, INK); px(x + (s < 0 ? -13 : 8), 68, 5, 2, INK); } };
  function room(at) {
    px(0, 0, W, H, at === 'oven' ? '#c98d6b' : at === 'pot' ? '#d9b183' : '#cfd8b0');
    for (let x = 0; x < W; x += 16) for (let y = 0; y < FLOOR; y += 12) { px(x + (y / 12 % 2 ? 8 : 0), y, 1, 12, 'rgba(74,42,34,.14)'); px(x, y, 16, 1, 'rgba(74,42,34,.14)'); }
    px(0, FLOOR, W, H - FLOOR, WOOD); px(0, FLOOR, W, 2, '#d69a5c'); px(0, FLOOR - 1, W, 1, INK); for (let x = 12; x < W; x += 34) px(x, FLOOR + 6, 1, H - FLOOR - 8, WOOD2);
  }

  const SCENES = {
    Wash(o) {
      const { p, t } = o, g = p.g, x = g ? g.x : 0, clean = g ? Math.min(1, g.in / D.PREP.heat.len / D.PREP.heat.gold) : 0;
      box(100, 6, 8, 20, STEEL); box(84, 6, 24, 7, STEEL); box(84, 13, 7, 5, STEEL2);
      const wide = Math.round(1 + x * 9); if (p.count <= 0 && !p.wait) { px(88 - wide / 2, 19, wide, 34, WATER); px(88 - wide / 2 + (t * 40 % 3), 19, 1, 34, '#d7f0f8'); if (Math.random() < x) burst(88, 50, WATER, 1, 40); }
      box(48, 46, 96, 20, STEEL); px(52, 48, 88, 14, WATER);
      veg(p.d).forEach((v, i, l) => { const vx = 96 + (i - (l.length - 1) / 2) * 24, vy = 60 + Math.sin(t * 5 + i * 2) * (1 + x * 3); sprite(v, vx, vy, 2); for (let k = 0; k < Math.round(5 * (1 - clean)); k++) px(vx - 7 + (k * 5) % 15, vy - 14 + (k * 7) % 11, 2, 2, '#5d3b22'); if (clean > .6 && (t * 3 + i) % 1 < .5) sprite('i_sparkle', vx + 9, vy - 12, 1); });
      px(52, 58, 88, 4, 'rgba(127,196,220,.75)');
    },
    Simmer(o) {
      const { p, t } = o, g = p.g, x = g ? g.x : 0, off = g ? g.x - window.CORE.heatMid(g) : 0, far = g && Math.abs(off) > g.zone / 2 && g.t > D.PREP.heat.grace;
      box(46, 68, 92, 12, STEEL2); for (let i = 0; i < 3; i++) oval(72 + i * 20, 74, 3, 3, '#3b2c2c');
      for (let i = 0; i < 9; i++) { const h = Math.max(0, x * 15 * (.7 + .3 * Math.sin(t * 14 + i * 2.3))); if (h < 1) continue; const fx = 62 + i * 7; px(fx, 66 - h, 5, h, '#e8632c'); px(fx + 1, 66 - h * .6, 3, h * .6, GOLD); }
      box(58, 22, 68, 30, POT); px(58, 44, 68, 8, POT2); box(46, 28, 11, 6, POT2); box(127, 28, 11, 6, POT2); px(60, 53, 3, 13, INK); px(121, 53, 3, 13, INK);
      const soup = far && off > 0 ? '#8a5a2a' : far ? '#d9a878' : '#f08a3c'; oval(92, 22, 32, 5, soup);
      for (let i = 0; i < 3 + x * 12; i++) { const u = (t * (.6 + x * 2) + i * .37) % 1; oval(64 + (i * 23) % 56, 22 - u * 3, u < .7 ? 1 + (i % 2) : 3, u < .7 ? 1 : 2, '#ffd9a0', soup); }
      for (let i = 0; i < 6; i++) { const u = (t * .5 + i / 6) % 1, smoke = far && off > 0; c.globalAlpha = (1 - u) * (smoke ? .8 : x * .7); oval(70 + (i * 17) % 48 + Math.sin(u * 7 + i) * 4, 16 - u * 18, 3 + u * 3, 2 + u * 2, smoke ? '#4a403c' : '#fff', 'transparent'); c.globalAlpha = 1; }
    },
    Chop(o) {
      const { p, t } = o, g = p.g, kx = HIT * W;
      box(8, 58, 168, 12, DOUGH); px(8, 66, 168, 4, DOUGH2);
      if (g) g.notes.forEach((v, i) => {
        const names = veg(p.d), name = names[i % names.length], x = lane(v, p.x) * W, cut = g.hit.includes(i);
        if (cut) { const fall = Math.min(1, Math.max(0, (p.x - v) * 9)); sprite(name, x - 3 - fall * 7, 64 + fall * 4, 2, 0, .5); sprite(name, x + 3 + fall * 7, 64 + fall * 4, 2, .5, 1); }
        else sprite(name, x, 62 - Math.abs(Math.sin(t * 8 + i)) * (x > kx ? 2 : 0), 2);
      });
      const y = 24 + chop * 26; box(kx - 1, y - 8, 5, 12, WOOD2); box(kx - 2, y + 4, 7, 20, STEEL); px(kx - 2, y + 4, 2, 20, CREAM);
      target(kx);
    },
    Knead(o) {
      const { p } = o, g = p.g, kx = HIT * W;
      box(8, 58, 168, 12, WOOD2); px(8, 58, 168, 3, '#d69a5c');
      if (g) g.notes.forEach((v, i) => {
        const x = lane(v, p.x) * W, done = g.hit.includes(i);
        if (x < -20 || x > W + 20) return;
        if (done) { oval(x, 58, 14, 4, DOUGH); px(x - 8, 56, 5, 1, DOUGH2); } else { oval(x, 52, 10, 10, DOUGH); px(x - 6, 46, 4, 3, CREAM); px(x + 1, 55, 6, 2, DOUGH2); }
      });
      target(kx); const y = 24 + chop * 20; oval(kx, y, 9, 8, '#e3a15a'); for (let i = -1; i <= 1; i++) oval(kx + i * 6, y + 9, 2, 3, '#f4b9a8'); box(kx - 5, -2, 10, y - 6, '#e3a15a');
    },
    Season(o) { vessel(o, 'pot'); },
    Shape(o) { vessel(o, 'tray'); },
    Plate(o) { vessel(o, 'plate'); },
    Bake(o) {
      const { p, t } = o, off = p.kind === 'stop' ? p.x - p.mid : 0;
      box(36, 4, 112, 76, '#a5533f'); for (let y = 10; y < 78; y += 9) { px(36, y, 112, 1, POT2); for (let x = 40 + (y % 18 ? 0 : 9); x < 146; x += 18) px(x, y, 1, 9, POT2); }
      box(52, 14, 80, 48, '#3b1f1a'); const glow = c.createRadialGradient(92, 52, 4, 92, 52, 46); glow.addColorStop(0, '#f6a23c'); glow.addColorStop(1, 'rgba(59,31,26,0)'); px(52, 14, 80, 48, glow);
      for (let i = 0; i < 9; i++) { const h = 3 + Math.abs(Math.sin(t * 9 + i * 1.7)) * 6; px(56 + i * 8, 62 - h, 5, h, '#e8632c'); px(57 + i * 8, 62 - h / 2, 3, h / 2, GOLD); }
      px(56, 50, 72, 2, STEEL2);
      // pale while the marker is left of the green, golden on it, dark past it
      c.filter = off < -D.PREP.good / 2 ? `saturate(${1 + off}) brightness(1.3)` : off > D.PREP.good / 2 ? `brightness(${Math.max(.3, 1 - off * 1.3)}) sepia(.6)` : 'none';
      sprite('dish_' + p.d, 92, 50, 1); c.filter = 'none';
      if (off > D.PREP.good) for (let i = 0; i < 4; i++) { const u = (t * .8 + i / 4) % 1; c.globalAlpha = 1 - u; oval(76 + i * 11, 30 - u * 30, 3 + u * 4, 3, '#3b302c', 'transparent'); c.globalAlpha = 1; }
      box(50, 68, 84, 5, STEEL);
    }
  };
  // where the chosen vegetables land: a pot to season, a tray to shape on, a plate
  function vessel(o, kind) {
    const { p, t } = o, g = p.g, in_ = p.thrown || [];
    if (kind === 'pot') { box(54, 44, 76, 34, POT); px(54, 70, 76, 8, POT2); box(42, 50, 11, 6, POT2); box(131, 50, 11, 6, POT2); oval(92, 44, 37, 6, '#f08a3c'); }
    else if (kind === 'tray') { box(30, 52, 124, 22, STEEL); px(34, 56, 116, 14, STEEL2); oval(92, 62, 40, 9, DOUGH); }
    else { oval(92, 62, 52, 15, CREAM); oval(92, 61, 40, 10, '#e9dcc0', '#c9b894'); }
    const lip = kind === 'pot' ? 46 : 68;
    in_.forEach((q, i) => {
      const u = Math.min(1, (t - q.t) * 3.2), tx = 92 + ((i * 29) % 56) - 28, ty = lip - (i % 3) * 3;
      if (kind === 'pot' && u >= 1) { oval(tx, ty - 1, 5, 2, '#ffd9a0', '#f08a3c'); return; }
      sprite('i_' + q.v, 92 + (tx - 92) * u, 84 + (ty - 84) * u - Math.sin(u * Math.PI) * 44, 2);
    });
    if (g && p.count <= 0 && g.at >= g.seq.length) sprite('dish_' + p.d, 92, lip + 2, 1);
  }

  window.PREPSCENE = {
    W, H, HIT, SPREAD, lane,
    reset() { bits = []; shake = 0; chop = 0; },
    tap(hit) { chop = 1; if (hit) burst(HIT * W, 54, hit, 12); },
    add(p, v, ok) { const t = last / 1000; if (ok) { (p.thrown = p.thrown || []).push({ v, t }); burst(92, 46, GOLD, 5); } else { shake = .3; burst(92, 46, '#8c4237', 10); } },
    verdict(n) { if (n === 2) { burst(92, 40, GOLD, 26, 130); burst(92, 40, CREAM, 10, 100); } else if (n === 1) burst(92, 40, '#c9d79a', 14); else { shake = .45; burst(92, 40, '#5d4a44', 16, 50); } },
    draw(canvas, p, name, ms) {
      const dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms;
      c = canvas.getContext('2d'); c.imageSmoothingEnabled = false; chop = Math.max(0, chop - dt * 7); shake = Math.max(0, shake - dt);
      c.save(); if (shake && !matchMedia('(prefers-reduced-motion:reduce)').matches) c.translate(Math.round((Math.random() - .5) * 6), Math.round((Math.random() - .5) * 4));
      room(D.DISHES[p.d].at); SCENES[name]({ p, t: ms / 1000 });
      bits = bits.filter(b => (b.t -= dt) > 0); for (const b of bits) { b.vy += 220 * dt; b.x += b.vx * dt; b.y += b.vy * dt; px(b.x, b.y, b.s + 1, b.s + 1, b.color); }
      c.restore();
    }
  };
})();
