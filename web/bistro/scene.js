// Draws the three places on a low-resolution canvas (1 canvas pixel = 1 art pixel).
(function () {
  'use strict';
  const D = window.DATA, C = window.CORE, A = window.ATLAS.s;
  const cv = document.getElementById('scene'), g = cv.getContext('2d');
  const lm = document.createElement('canvas'), lg = lm.getContext('2d');
  const S = { W: 195, H: 420, k: 2, place: 'bistro', top: 50, bottom: 34, fx: [], act: {}, frame: null, still: matchMedia('(prefers-reduced-motion: reduce)').matches };
  const img = {}, need = { atlas: 'assets/atlas.png' };
  for (const n of ['day', 'evening', 'night', 'morning']) need['garden_' + n] = `assets/garden_${n}.png`;
  for (const p of ['kuki', 'ned', 'glen', 'james', 'racuch', 'cuy'].concat(Object.keys(D.GUESTS))) need[p] = `assets/pigs/${p}.png`;
  S.load = onP => { let n = 0; const all = Object.keys(need); return Promise.all(all.map(k => new Promise((ok, no) => { const i = new Image(); i.onload = () => { img[k] = i; onP(++n / all.length); ok(); }; i.onerror = () => no(new Error(need[k])); i.src = need[k]; }))); };

  // pig sheet rows: [row, frames, fps]
  const ANIM = { idle: [0, 16, 8], walk: [1, 8, 10], eat: [2, 10, 10], happy: [3, 8, 10], sleep: [4, 16, 5], pop: [5, 12, 14], front: [6, 12, 8] };
  const HATS = { cuy: ['hat_chef', 0], ned: ['hat_chef', 0], kuki: ['hat_straw', 3], glen: ['hat_bow', 0], james: ['hat_cap', 2], racuch: ['hat_party', 0] };
  let T = 0;
  const spr = (n, x, y, f, frames) => { const a = A[n]; if (!a) return; const w = frames ? a[2] / frames : a[2]; g.drawImage(img.atlas, a[0] + (f || 0) * w, a[1], w, a[3], Math.round(x), Math.round(y), w, a[3]); };
  const mid = (n, cx, base, f, frames) => { const a = A[n], w = frames ? a[2] / frames : a[2]; spr(n, cx - w / 2, base - a[3], f, frames); };
  const shadow = (cx, y, r) => { g.fillStyle = 'rgba(36,24,36,.22)'; g.beginPath(); g.ellipse(Math.round(cx), Math.round(y), r, Math.max(2, r / 5), 0, 0, 7); g.fill(); };
  const tile = (n, x, y, w, h) => { const a = A[n], q = a[2]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); for (let j = y; j < y + h; j += q) for (let i = x; i < x + w; i += q) g.drawImage(img.atlas, a[0], a[1], q, q, i, j, q, q); g.restore(); };
  function pig(id, cx, foot, anim, left, off, hat) {
    const [row, n, fps] = ANIM[anim], f = Math.floor((T + (off || 0)) * (S.still ? 2 : fps)) % n;
    g.save(); g.translate(Math.round(cx), Math.round(foot)); if (left) g.scale(-1, 1);
    g.drawImage(img[id], f * 64, row * 64, 64, 64, -32, -59, 64, 64);
    if (hat && HATS[id]) {
      const [h, dy] = HATS[id], a = A[h], b = anim === 'pop' || anim === 'sleep' || anim === 'front' ? null : headY(id, row, f);
      if (b) { if (h === 'hat_bow') g.drawImage(img.atlas, a[0], a[1], a[2], a[3], b[0] - 32 - 22, b[1] - 59 + 14, a[2], a[3]); else g.drawImage(img.atlas, a[0], a[1], a[2], a[3], Math.round(b[0] - 32 - a[2] / 2), b[1] - 59 - a[3] + 4 + dy, a[2], a[3]); }
    }
    g.restore();
  }
  // Top of the head in each frame, read once from the pixels so that hats stay on.
  const heads = {};
  function headY(id, row, f) {
    const k = id + row + '_' + f; if (heads[k]) return heads[k];
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img[id], f * 64, row * 64, 64, 64, 0, 0, 64, 64); const d = x.getImageData(36, 0, 14, 64).data;
    for (let y = 0; y < 64; y++) { let n = 0; for (let i = 0; i < 14; i++) if (d[(y * 14 + i) * 4 + 3] > 200) n++; if (n >= 4) return heads[k] = [42, y]; }
    return heads[k] = [42, 30];
  }
  const ring = (cx, cy, r, p, col) => { g.lineWidth = 2; g.strokeStyle = '#47281c'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); g.strokeStyle = col; g.beginPath(); g.arc(cx, cy, r, -1.57, -1.57 + 6.283 * p); g.stroke(); };
  const bar = (x, y, w, p, col) => { x = Math.round(x); y = Math.round(y); g.fillStyle = '#3a1d17'; g.fillRect(x, y, w, 5); g.fillStyle = '#fbf0d9'; g.fillRect(x + 1, y + 1, w - 2, 3); g.fillStyle = col; g.fillRect(x + 1, y + 1, Math.round((w - 2) * p), 3); };
  function bubble(cx, base, w, h, col) {
    const x = Math.round(cx - w / 2), y = Math.round(base - h);
    g.fillStyle = '#47281c'; g.fillRect(x + 2, y, w - 4, h); g.fillRect(x, y + 2, w, h - 4); g.fillRect(cx - 3, y + h, 6, 2); g.fillRect(cx - 1, y + h + 2, 3, 2);
    g.fillStyle = col || '#fbf0d9'; g.fillRect(x + 2, y + 1, w - 4, h - 2); g.fillRect(x + 1, y + 2, w - 2, h - 4); g.fillRect(cx - 2, y + h - 1, 4, 2);
    return [x, y];
  }

  // ---- light ----
  S.dayStart = Date.now(); // every visit starts in the morning light
  const day = now => Math.max(0, now - S.dayStart) / 1000 / D.DAY_SECONDS % 1;
  const KEYS = [[0, 'day'], [.42, 'day'], [.5, 'evening'], [.6, 'evening'], [.68, 'night'], [.86, 'night'], [.92, 'morning'], [.96, 'morning'], [1, 'day']];
  S.sky = now => { const d = day(now); for (let i = 1; i < KEYS.length; i++) if (d <= KEYS[i][0]) { const a = KEYS[i - 1], b = KEYS[i]; return { a: a[1], b: b[1], t: (d - a[0]) / (b[0] - a[0]) }; } };
  const AMB = { inside: { day: [255, 250, 240], evening: [240, 200, 176], night: [146, 128, 172], morning: [255, 236, 214] }, garden: { day: [255, 255, 255], evening: [244, 196, 170], night: [176, 180, 214], morning: [255, 238, 214] } };
  let lamps = [];
  const lamp = (x, y, r, c) => lamps.push([x, y, r, c || '255,196,110']);
  function light(sky, where) {
    const q = AMB[where], m = q[sky.a].map((v, i) => Math.round(v + (q[sky.b][i] - v) * sky.t));
    const dark = 1 - (m[0] + m[1] + m[2]) / 765;
    lg.globalCompositeOperation = 'source-over'; lg.fillStyle = `rgb(${m})`; lg.fillRect(0, 0, S.W, S.H); lg.globalCompositeOperation = 'lighter';
    for (const [x, y, r, c] of lamps) { const fl = S.still ? 1 : 1 + Math.sin(T * 5 + x) * .03, a = Math.min(.8, dark * 1.9), z = lg.createRadialGradient(x, y, 1, x, y, r * fl); z.addColorStop(0, `rgba(${c},${a})`); z.addColorStop(.5, `rgba(${c},${a * .42})`); z.addColorStop(1, `rgba(${c},0)`); lg.fillStyle = z; lg.fillRect(x - r * 1.1, y - r * 1.1, r * 2.2, r * 2.2); }
    g.globalCompositeOperation = 'multiply'; g.drawImage(lm, 0, 0); g.globalCompositeOperation = 'source-over';
    return dark;
  }
  function glow(dark) { if (dark < .06) return; g.globalCompositeOperation = 'lighter'; for (const [x, y, r, c] of lamps) { const z = g.createRadialGradient(x, y, 0, x, y, r * .5); z.addColorStop(0, `rgba(${c},${dark * .5})`); z.addColorStop(1, `rgba(${c},0)`); g.fillStyle = z; g.fillRect(x - r, y - r, r * 2, r * 2); } g.globalCompositeOperation = 'source-over'; }
  const windowSpr = sky => 'window_sun_' + (sky.t > .5 ? sky.b : sky.a);

  // ---- particles ----
  S.burst = (x, y, kind, n) => { for (let i = 0; i < (n || 8); i++) S.fx.push({ x, y, vx: (Math.random() - .5) * 50, vy: -20 - Math.random() * 45, life: .7 + Math.random() * .5, t: 0, kind }); };
  const COL = { spark: ['#f6e2a0', '#fbf0d9', '#e9c871'], dirt: ['#6f4328', '#97a569', '#9b6238'], heart: ['#d9594a', '#f2b5a0'], coin: ['#ffd166', '#f6e2a0'], dust: ['#efdcb8', '#d9c096'], drop: ['#cfe3e4', '#8fb0b5', '#fbf0d9'] };
  function particles(dt) {
    S.fx = S.fx.filter(p => (p.t += dt) < p.life);
    for (const p of S.fx) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 90 * dt; const c = COL[p.kind]; g.fillStyle = c[Math.floor(p.x * 7) % c.length] || c[0]; const x = Math.round(p.x), y = Math.round(p.y); if (p.kind === 'heart') { g.fillRect(x - 2, y - 1, 2, 2); g.fillRect(x + 1, y - 1, 2, 2); g.fillRect(x - 2, y, 5, 2); g.fillRect(x - 1, y + 2, 3, 1); g.fillRect(x, y + 3, 1, 1); } else g.fillRect(x, y, 2, 2); }
  }
  function steam(x, y, n) { if (S.still) return; for (let i = 0; i < n; i++) { const t = (T * .45 + i / n) % 1; g.fillStyle = `rgba(251,240,217,${.55 * (1 - t)})`; const r = 2 + t * 4; g.fillRect(Math.round(x + Math.sin(t * 7 + i * 2) * 4 - r / 2), Math.round(y - t * 26), Math.round(r), Math.round(r)); } }

  // ---- places ----
  const P = {};
  P.garden = {
    layout() { const top = Math.round(S.H * .3), rows = 4, gap = Math.min(50, Math.floor((S.H - S.bottom - 30 - top - 34) / rows)); this.rows = gap; return Array.from({ length: 12 }, (_, i) => { const cx = S.W / 2 + (i % 3 - 1) * 61; return { x: cx - 28, y: top + 34 + Math.floor(i / 3) * gap, w: 56, h: 30, cx }; }); },
    draw(s, now, sky) {
      const hz = Math.round(S.H * .3) - 14, oy = hz - 52, ox = Math.round((S.W - 256) / 2), bgs = [[img['garden_' + sky.a], 1], [img['garden_' + sky.b], sky.t]];
      for (const [im, a] of bgs) { if (!a) continue; g.globalAlpha = a; g.drawImage(im, 0, 1, 256, 1, ox, 0, 256, oy + 2); g.drawImage(im, ox, oy); for (let y = oy + 144, k = 0; y < S.H; y += 74, k++) { g.save(); if (k % 2 === 0) { g.translate(0, y + 74); g.scale(1, -1); g.drawImage(im, 0, 70, 256, 74, ox, 0, 256, 74); } else g.drawImage(im, 0, 70, 256, 74, ox, y, 256, 74); g.restore(); } }
      g.globalAlpha = 1;
      const night = (sky.a === 'night' ? 1 - sky.t : 0) + (sky.b === 'night' ? sky.t : 0);
      mid('barn_hay', S.W / 2 + 62, hz + 26); mid('tree_small', S.W / 2 - 78, hz + 24); mid('scarecrow', S.W / 2 - 46, hz + 34); mid('flowerbed_tulip', S.W / 2 - 14, hz + 14); mid('wheelbarrow', S.W / 2 + 18, hz + 34);
      const L = this.layout(), nx = C.nextPlot(s);
      L.forEach((r, i) => {
        const p = s.plots[i];
        if (!p.open) { if (i !== nx) return; g.globalAlpha = .45; spr('bed', r.x, r.y); g.globalAlpha = 1; spr('i_x_plus', r.cx - 8, r.y + 7); return; }
        shadow(r.cx, r.y + 29, 28); spr('bed', r.x, r.y);
        lamp(r.cx, r.y + 14, 34);
        if (!p.crop) return;
        const gr = C.growth(p, now), st = gr >= 1 ? 3 : Math.min(2, Math.floor(gr * 3)), n = `crop_${p.crop}_${st}`, a = A[n];
        for (let k = 0; k < 3; k++) { const b = gr >= 1 && !S.still ? Math.round(Math.max(0, Math.sin(T * 4 - k * .7 + i)) * 1.6) : 0; spr(n, r.x + 5 + k * 15, r.y + 21 - a[3] - b + (k % 2 ? 3 : 0)); }
        if (gr < 1) bar(r.cx - 17, r.y + 24, 34, gr, '#97a569'); else if (!S.still && Math.floor(T * 3 + i) % 4 === 0) spr('i_sparkle', r.x + 38, r.y - 8);
      });
      const last = L[11];
      mid('lantern_garden_on', S.W / 2 - 30, last.y + 46, Math.floor(T * 6) % 4, 4); mid('lantern_garden_on', S.W / 2 + 31, L[2].y + 2, Math.floor(T * 6 + 2) % 4, 4);
      lamp(S.W / 2 - 30, last.y + 38, 55); lamp(S.W / 2 + 31, L[2].y - 6, 55); lamp(S.W / 2 + 62, hz + 10, 30);
      if (s.staff.kuki) { const a = S.act.kuki, r = a && T - a.t < 2.6 ? L[a.plot] : null; const tx = r ? r.cx - 6 : S.W / 2 + Math.sin(T * .22) * 52, ty = r ? r.y + 36 : L[0].y - 2; go('kuki', tx, ty, 'eat'); }
      return () => { // above the darkness
        if (night > .2) for (let i = 0; i < 16; i++) { const x = (i * 53 + Math.sin(T * .5 + i) * 14) % S.W, y = hz + 20 + (i * 71) % (S.H - hz - 60) + Math.cos(T * .7 + i * 2) * 9, a = (Math.sin(T * 2 + i * 1.7) + 1) / 2 * night; g.fillStyle = `rgba(246,226,120,${a})`; g.fillRect(Math.round(x), Math.round(y), 2, 2); g.fillStyle = `rgba(246,226,120,${a * .25})`; g.fillRect(Math.round(x) - 2, Math.round(y) - 2, 6, 6); }
        else if (!S.still) for (let i = 0; i < 3; i++) { const x = (T * 9 + i * 90) % (S.W + 30) - 15, y = hz + 40 + i * 70 + Math.sin(T * 1.5 + i) * 16, o = Math.floor(T * 8 + i) % 2; g.fillStyle = ['#fbf0d9', '#f2b5a0', '#e9c871'][i]; g.fillRect(Math.round(x), Math.round(y), o ? 2 : 1, 3); g.fillRect(Math.round(x) + 3, Math.round(y), o ? 2 : 1, 3); g.fillStyle = '#3a1d17'; g.fillRect(Math.round(x) + 2, Math.round(y), 1, 3); }
      };
    },
    hit(x, y) { const L = this.layout(), i = L.findIndex(r => x >= r.x - 2 && x <= r.x + r.w + 2 && y >= r.y - 8 && y <= r.y + this.rows - 9); return i < 0 ? null : { type: 'plot', i, x: L[i].cx, y: L[i].y + 8 }; }
  };
  // walking of helpers: eases towards a target, plays `busy` when there
  const pos = {};
  function go(id, x, y, busy, sp) {
    const p = pos[id] || (pos[id] = { x, y, left: false }), dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy), v = (sp || 46) * S.dt;
    if (d > 1.5) { p.x += dx / d * Math.min(v, d); p.y += dy / d * Math.min(v, d); if (Math.abs(dx) > 1) p.left = dx < 0; }
    pig(id, p.x, p.y, d > 1.5 ? 'walk' : busy || 'idle', p.left, 0, true);
  }

  P.kitchen = {
    layout() { const wall = Math.round(S.H * .33), room = S.H - S.bottom - 12 - wall, q = Math.floor(room / 3), c = S.W / 2; return { wall, st: { oven: { cx: c - 56, base: wall + 30, bx: c + 34 }, pot: { cx: c + 56, base: wall + 30 + q, bx: c - 34 }, board: { cx: c - 56, base: wall + 30 + q * 2, bx: c + 34 } }, q }; },
    draw(s, now, sky) {
      const L = this.layout(), w = L.wall, c = S.W / 2;
      tile('wallpaper_peach', 0, 0, S.W, w); tile('wallpaper_sky', 0, w - 32, S.W, 32); g.fillStyle = '#9b6238'; g.fillRect(0, w - 34, S.W, 3); g.fillStyle = '#47281c'; g.fillRect(0, w - 31, S.W, 1);
      tile('floor_tiles_checker', 0, w, S.W, S.H - w); g.fillStyle = 'rgba(58,29,23,.3)'; g.fillRect(0, w, S.W, 4); g.fillStyle = '#6f4328'; g.fillRect(0, w - 3, S.W, 4); g.fillStyle = '#3a1d17'; g.fillRect(0, w + 1, S.W, 1);
      for (let y = 0; y < L.st.oven.base - 56; y += 60) spr('chimney', L.st.oven.cx - 10, L.st.oven.base - 116 - y);
      spr(windowSpr(sky), c - 16, w - 72); spr('shelf_jars', c + 26, w - 74); spr('pans', c + 26, w - 44); spr('menu_board', c - 22, w - 36 + 0);
      mid('rug_stripes', c + 8, L.st.pot.base - L.q / 2 + 6); mid('veg_basket', c + 72, L.st.board.base + 6); mid('sack', c + 74, L.st.oven.base + 2); mid('hay_basket', c - 82, L.st.pot.base + 2);
      for (const at of ['oven', 'pot', 'board']) {
        const q = L.st[at], st = s.stations[at], open = C.stationOpen(s, at), busy = st.jobs.some(j => C.jobProgress(j, now) < 1);
        shadow(q.cx, q.base, 30); if (!open) g.globalAlpha = .55; mid('station_' + at + (at !== 'board' && (busy || at === 'oven' && open) ? '_on' : ''), q.cx, q.base + 1); g.globalAlpha = 1;
        if (!open) { spr('i_padlock', q.cx - 8, q.base - 34); continue; }
        if (at === 'oven') lamp(q.cx, q.base - 22, 60, '255,150,70'); if (at === 'pot' && busy) { steam(q.cx - 4, q.base - 46, 5); lamp(q.cx, q.base - 8, 34, '255,150,70'); }
        const n = C.slots(s, at);
        for (let i = 0; i < n; i++) {
          const x = q.bx + (i - (n - 1) / 2) * 30, y = q.base - 14, j = st.jobs[i], p = j ? C.jobProgress(j, now) : 0, up = p >= 1 && !S.still ? Math.round(Math.abs(Math.sin(T * 4 + i)) * 3) : 0;
          if (!j) { g.globalAlpha = .75; bubble(x, y, 26, 24, '#efdcb8'); g.globalAlpha = 1; spr('i_x_plus', x - 8, y - 20); continue; }
          bubble(x, y - up, 28, 28, p >= 1 ? '#f6e2a0' : '#fbf0d9'); spr('dish_' + j.dish, x - 11, y - 26 - up); if (p < 1) bar(x - 11, y - 6, 22, p, '#e98c42'); else spr('i_check', x + 2, y - 14 - up);
        }
      }
      lamp(c, w - 56, 40, '255,214,150'); lamp(c + 8, L.st.pot.base - 10, 90, '255,206,140'); lamp(c, L.st.board.base - 10, 90, '255,206,140');
      const act = S.act.cook, on = act && T - act.t < 4 ? act.at : ['board', 'pot', 'oven'].find(k => s.stations[k].jobs.some(j => C.jobProgress(j, now) < 1)) || 'board', q = L.st[on];
      go('cuy', q.cx + (q.bx > q.cx ? 42 : -42), q.base + 13, act && T - act.t < 1.2 ? 'happy' : 'idle', 80);
      if (s.staff.ned) { const o = S.act.ned && T - S.act.ned.t < 4 ? S.act.ned.at : 'pot', z = L.st[o]; go('ned', z.cx + (z.bx > z.cx ? 66 : -66), z.base + 26, 'idle', 60); }
    },
    hit(x, y) { const L = this.layout(); for (const at in L.st) { const q = L.st[at]; if (y > q.base - 58 && y < q.base + 16) return { type: 'station', at, x: q.cx, y: q.base - 30 }; } return null; }
  };

  P.bistro = {
    layout() { const wall = Math.round(S.H * .33), bottom = S.H - S.bottom - 42, q = Math.floor((bottom - wall - 6) / 3), c = S.W / 2; return { wall, bottom, q, t: Array.from({ length: 6 }, (_, i) => { const r = i >> 1, l = i % 2 === 0; return { l, cx: l ? c - 78 : c + 78, px: l ? c - 42 : c + 42, y: wall + (r + 1) * q - 2, x0: l ? 0 : c, x1: l ? c : S.W }; }) }; },
    draw(s, now, sky) {
      const L = this.layout(), w = L.wall, c = S.W / 2, dc = s.decor;
      tile(dc.wallpaper, 0, 0, S.W, w); g.fillStyle = '#9b6238'; g.fillRect(0, w - 20, S.W, 2); tile('trim_baseboard', 0, w - 8, S.W, 8); tile(dc.floor, 0, w, S.W, S.H - w); g.fillStyle = 'rgba(58,29,23,.28)'; g.fillRect(0, w, S.W, 4);
      // a soft shade on the floor keeps the pigs readable
      g.fillStyle = 'rgba(71,40,28,.14)'; g.fillRect(0, w, S.W, S.H - w);
      const dx = c - 74; spr('door', dx - 20, w - 57); spr(windowSpr(sky), c - 50, w - 58); spr(windowSpr(sky), c + 42, w - 58);
      spr('frame', c - 11, w - 86); if (S.frame) g.drawImage(S.frame, c - 7, w - 82, 26, 20); else mid('i_brush', c + 6, w - 63);
      spr(dc.wall, c + 78, w - 52);
      const hearth = { fireplace_on: 4, player_jukebox_on: 4 }[dc.hearth]; mid(dc.hearth, c + 7, w + 4, hearth ? Math.floor(T * 7) % 4 : 0, hearth); if (dc.hearth === 'fireplace_on') lamp(c + 7, w - 12, 75, '255,150,70'); if (dc.hearth === 'player_jukebox_on') lamp(c + 7, w - 14, 40, '255,170,150');
      const cf = { lamp_floor_on: 1, lamp_mushroom_on: 1, lamp_star_on: 1 }[dc.corner]; mid(dc.corner, c + 84, w + 6); if (cf) lamp(c + 84, w - 16, 55);
      if (dc.lights === 'fairy_lights_on') for (let x = c - 120; x < S.W; x += 48) { spr('fairy_lights_on', x, w - 96, Math.floor(T * 2) % 4, 4); lamp(x + 24, w - 88, 34); }
      if (dc.lights === 'bunting') for (let x = c - 120; x < S.W; x += 40) spr('bunting', x, w - 98);
      if (dc.lights === 'pendant') for (const x of [c - 60, c, c + 60]) { g.fillStyle = '#3a1d17'; g.fillRect(x - 1, 0, 1, w - 108); spr('pendant', x - 12, w - 108); lamp(x, w - 88, 60); }
      lamp(c - 34, w - 42, 26, '255,190,120'); lamp(c, w + L.q * 1.4, 120, '255,206,140');
      if (dc.rug !== 'none') { const a = A[dc.rug]; g.drawImage(img.atlas, a[0], a[1], a[2], a[3], c - a[2], Math.round(w + L.q * 1.5) - a[3], a[2] * 2, a[3] * 2); }
      const list = [];
      L.t.forEach((q, i) => {
        const t = s.tables[i], next = s.tables.findIndex(x => !x.open) === i;
        if (!t.open) { if (next) list.push([q.y, () => { g.globalAlpha = .4; mid('table_wood', q.cx, q.y); g.globalAlpha = 1; spr(s.level >= D.TABLE_LEVEL[i] ? 'i_x_plus' : 'i_padlock', q.cx - 8, q.y - 26); }]); return; }
        list.push([q.y - 3, () => { mid(dc.cushion, q.px, q.y + 4); }]);
        list.push([q.y + 1, () => {
          shadow(q.cx, q.y + 1, 16); mid(dc.table, q.cx, q.y + 2); g.fillStyle = '#ffd166';
          if (t.phase === 'eat') spr('dish_' + t.dish, q.cx - 11, q.y - 38); else spr('candle_on', q.cx - 8, q.y - 34, Math.floor(T * 6 + i) % 4, 4);
          lamp(q.cx, q.y - 22, 30);
        }]);
        if (t.phase === 'empty') return;
        let x = q.px, y = q.y, an = 'idle', left = q.l;
        const door = [dx + 6, w + 8], path = p => { const seg = [[door[0], door[1]], [c, w + 16], [c, q.y], [q.px, q.y]]; const len = seg.slice(1).map((b, k) => Math.hypot(b[0] - seg[k][0], b[1] - seg[k][1])); let d = p * len.reduce((a, b) => a + b, 0); for (let k = 0; k < 3; k++) { if (d <= len[k] || k === 2) { const f = len[k] ? Math.min(1, d / len[k]) : 1; return [seg[k][0] + (seg[k + 1][0] - seg[k][0]) * f, seg[k][1] + (seg[k + 1][1] - seg[k][1]) * f, seg[k + 1][0] - seg[k][0]]; } d -= len[k]; } };
        if (t.phase === 'in') { const p = path(Math.min(1, t.e / D.WALK)); x = p[0]; y = p[1]; an = 'walk'; left = p[2] < 0; }
        if (t.phase === 'out') { if (t.e < .7 && !t.sad) an = 'happy'; else { const p = path(Math.max(0, 1 - (t.e - (t.sad ? 0 : .7)) / (D.LEAVE - .7))); x = p[0]; y = p[1]; an = 'walk'; left = p[2] > 0; } }
        if (t.phase === 'eat') an = 'eat';
        list.push([y, () => { shadow(x, y, 20); pig(t.guest, x, y, an, left, i * .4); }]);
        if (t.phase === 'wait') list.push([999, () => {
          const have = s.stock[t.dish] > 0, up = have && !S.still ? Math.round(Math.abs(Math.sin(T * 4 + i)) * 2) : 0, bx = q.l ? q.cx + 5 : q.cx - 5, by = q.y - 27 - up;
          bubble(bx, by, 30, 29, have ? '#e3eab4' : '#fbf0d9'); spr('dish_' + t.dish, bx - 11, by - 27); const p = Math.max(0, t.left / C.patience(s)); bar(bx - 11, by - 7, 22, Math.min(1, p), p > .5 ? '#97a569' : p > .25 ? '#e9c871' : '#b8604a');
        }]);
      });
      if (s.staff.glen) { const a = S.act.glen, r = a && T - a.t < 2.2 ? L.t[a.table] : null, tx = r ? c + (r.l ? -8 : 8) : c, ty = r ? r.y + 5 : L.bottom + 4; list.push([pos.glen ? pos.glen.y : ty, () => { go('glen', tx, ty, 'idle', 110); }]); }
      if (s.staff.racuch) list.push([w + 14, () => { go('racuch', c + 44, w + 16, 'happy'); }]);
      list.sort((a, b) => a[0] - b[0]).forEach(x => x[1]());
      // counter with the finished dishes
      const cy = S.H - S.bottom - 40, cx0 = Math.round(c - 67);
      g.fillStyle = 'rgba(36,24,36,.25)'; g.fillRect(cx0 - 4, cy + 36, 142, 5);
      if (s.staff.james) pig('james', c + 72, cy + 20, 'idle', true, 0, true);
      spr('display_case', cx0, cy);
      const ds = Object.keys(D.DISHES).filter(d => s.stock[d] > 0).slice(-6);
      ds.forEach((d, i) => { const x = cx0 + 6 + i * 21; spr('dish_' + d, x, cy - 3); for (let k = 0; k < Math.min(5, s.stock[d]); k++) { g.fillStyle = '#47281c'; g.fillRect(x + 3 + k * 3, cy + 20, 2, 2); } });
      lamp(c, cy + 6, 70, '255,220,160');
    },
    hit(x, y) { const L = this.layout(), cy = S.H - S.bottom - 40; if (y > cy) return { type: 'counter', x, y: cy }; const i = L.t.findIndex(q => x >= q.x0 && x < q.x1 && y <= q.y + 6 && y > q.y - L.q + 6); if (i >= 0) return { type: 'table', i, x: L.t[i].cx, y: L.t[i].y - 26 }; const c = S.W / 2; if (y < L.wall && y > L.wall - 90 && x > c - 14 && x < c + 26) return y < L.wall - 54 ? { type: 'frame', x, y } : { type: 'decor' }; if (y < L.wall) return { type: 'decor' }; return null; },
    spot(i) { const q = this.layout().t[i]; return [q.cx, q.y - 26]; }
  };
  S.places = P;
  // shared with room-scene.js
  S.kit = { g, A, img, spr, mid, shadow, tile, pig, lamp, bubble, windowSpr, time: () => T };

  S.resize = () => {
    const box = cv.parentElement.getBoundingClientRect(), dpr = window.devicePixelRatio || 1, k = Math.max(1, Math.floor(box.width * dpr / 184)) / dpr;
    S.k = k; S.W = Math.ceil(box.width / k); S.H = Math.ceil(box.height / k);
    cv.width = lm.width = S.W; cv.height = lm.height = S.H; cv.style.width = S.W * k + 'px'; cv.style.height = S.H * k + 'px'; g.imageSmoothingEnabled = false;
  };
  S.render = (s, now, dt) => {
    T += dt; S.dt = dt; lamps = []; g.clearRect(0, 0, S.W, S.H);
    const sky = S.sky(now), after = P[S.place].draw(s, now, sky), dark = light(sky, S.place === 'garden' ? 'garden' : 'inside'); glow(dark); if (after) after(); particles(dt);
  };
  S.time = () => T;
  S.pigCanvas = (id, el, anim) => { const c = el.getContext('2d'), [row, n, fps] = ANIM[anim || 'idle'], f = Math.floor(T * fps) % n; c.imageSmoothingEnabled = false; c.clearRect(0, 0, 64, 64); c.drawImage(img[id], f * 64, row * 64, 64, 64, 0, 0, 64, 64); };
  S.img = img;
  window.SCENE = S;
})();
