// Draws the three places on a low-resolution canvas (1 canvas pixel = 1 art pixel).
(function () {
  'use strict';
  const D = window.DATA, C = window.CORE, A = window.ATLAS.s;
  const cv = document.getElementById('scene'), g = cv.getContext('2d');
  const S = { W: 195, H: 420, k: 2, place: 'bistro', top: 50, bottom: 34, fx: [], act: {}, frame: null, still: matchMedia('(prefers-reduced-motion: reduce)').matches };
  const LT = window.LIGHT(S, g), lamp = LT.lamp, shadow = LT.shadow;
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
  const tile = (n, x, y, w, h) => { const a = A[n], q = a[2]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); for (let j = y; j < y + h; j += q) for (let i = x; i < x + w; i += q) g.drawImage(img.atlas, a[0], a[1], q, q, i, j, q, q); g.restore(); };
  function pig(id, cx, foot, anim, left, off, hat) {
    const [row, n, fps] = ANIM[anim], f = Math.floor((T + (off || 0)) * (S.still ? 2 : fps)) % n;
    g.save(); g.translate(Math.round(cx), Math.round(foot)); if (left) g.scale(-1, 1);
    g.drawImage(img[id], f * 64, row * 64, 64, 64, -32, -59, 64, 64); LT.edge(img[id], f * 64, row * 64, -32, -59, left, cx, foot - 14);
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
  const GLYPH = { '+': [0, 2, 7, 2, 0], 0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 7, 1, 7], 4: [5, 5, 7, 1, 1], 5: [7, 4, 7, 1, 7], 6: [7, 4, 7, 5, 7], 7: [7, 1, 1, 2, 2], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 7] };
  function badge(x, y, txt) {
    x = Math.round(x); y = Math.round(y); const w = txt.length * 4 + 3;
    g.fillStyle = '#47281c'; g.fillRect(x, y, w, 9); g.fillStyle = '#6f4328'; g.fillRect(x + 1, y + 1, w - 2, 7); g.fillStyle = '#ffd166';
    for (let i = 0; i < txt.length; i++) { const bm = GLYPH[txt[i]]; if (!bm) continue; for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if (bm[r] & (4 >> c)) g.fillRect(x + 2 + i * 4 + c, y + 2 + r, 1, 1); }
  }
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
  S.sky = now => { const m = S.s && S.s.light && S.s.light.time; if (m && m !== 'auto' && D.LIGHT_MODES[m]) return { a: m, b: m, t: 0 }; const d = day(now); for (let i = 1; i < KEYS.length; i++) if (d <= KEYS[i][0]) { const a = KEYS[i - 1], b = KEYS[i]; return { a: a[1], b: b[1], t: (d - a[0]) / (b[0] - a[0]) }; } };
  const AMB = { inside: { day: [255, 250, 240], evening: [226, 186, 168], night: [124, 110, 158], morning: [255, 236, 214] }, garden: { day: [255, 255, 255], evening: [244, 196, 170], night: [158, 164, 206], morning: [255, 238, 214] } };
  function light(sky, where) { const q = AMB[where]; S.amb = q[sky.a].map((v, i) => v + (q[sky.b][i] - v) * sky.t).reduce((a, b) => a + b) / 765; const grey = where === 'garden' ? [.24, .17, .1] : [.12, .09, .05]; LT.apply(q[sky.a].map((v, i) => Math.round((v + (q[sky.b][i] - v) * sky.t) * (1 - grey[i] * (WX.w * .7 + WX.wet * .3))))); }
  // ---- weather: w goes slowly from 0 to 1 while it gets cloudy, wet while it rains ----
  const WX = S.weather = { w: 0, wet: 0, type: 'clear' };
  function weather(now, dt) {
    const t = S.weatherIs || C.weather(now), go = (v, to) => v + Math.max(-dt / 4, Math.min(dt / 4, to - v)); if (!WX.on) { WX.on = 1; WX.w = t === 'clear' ? 0 : 1; WX.wet = t === 'rain' ? 1 : 0; }
    WX.type = t; WX.w = go(WX.w, t === 'clear' ? 0 : 1); WX.wet = go(WX.wet, t === 'rain' ? 1 : 0);
  }
  const drop = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  function rain() {
    const n = Math.round(46 * WX.wet); g.fillStyle = 'rgba(200,220,228,.62)';
    for (let i = 0; i < n; i++) { const v = T * (.8 + drop(i, 1) * .3) + drop(i, 2), k = Math.floor(v), f = v - k, x = drop(i, k) * (S.W + 60), y0 = S.H * (.3 + drop(i, k + 9) * .7), y = -10 + f / .82 * (y0 + 10), px = Math.round(x - y * .16); if (f < .82) { g.fillRect(px + 1, Math.round(y) - 7, 1, 4); g.fillRect(px, Math.round(y) - 3, 1, 4); } else { const r = 1 + Math.floor((f - .82) * 16), q = Math.round(x - y0 * .16); g.fillRect(q - r, Math.round(y0), 1, 1); g.fillRect(q + r, Math.round(y0), 1, 1); g.fillRect(q, Math.round(y0) - (r < 2 ? 1 : 0), 1, 1); } }
  }
  // a window with the sky of the hour, and drops running down the glass when it rains
  const pane = (sky, x, y) => { spr(windowSpr(sky), x, y); glass(x, y); };
  const glass = (x, y) => {
    if (WX.w <= 0) return; const ix = Math.round(x) + 4, iy = Math.round(y) + 5, w = 24, h = 19;
    g.fillStyle = `rgba(84,104,120,${(.34 * WX.w).toFixed(2)})`; g.fillRect(ix, iy, w, h); if (WX.wet <= 0) return; g.fillStyle = 'rgba(214,230,236,.75)';
    for (let i = 0; i < Math.round(6 * WX.wet); i++) { const v = T * (.5 + drop(i, 3) * .5) + drop(i, 4), k = Math.floor(v); g.fillRect(Math.round(ix + drop(i, k) * (w - 1)), Math.round(iy + (v - k) * (h - 3)), 1, 3); }
  };
  const windowSpr = sky => 'window_sun_' + (sky.t > .5 ? sky.b : sky.a);

  // ---- particles ----
  S.burst = (x, y, kind, n) => { for (let i = 0; i < (n || 8); i++) S.fx.push({ x, y, vx: (Math.random() - .5) * 50, vy: -20 - Math.random() * 45, life: (kind === 'note' ? 1.8 : .7) + Math.random() * .5, t: 0, kind }); };
  const COL = { spark: ['#f6e2a0', '#fbf0d9', '#e9c871'], dirt: ['#6f4328', '#97a569', '#9b6238'], heart: ['#d9594a', '#f2b5a0'], coin: ['#ffd166', '#f6e2a0'], dust: ['#efdcb8', '#d9c096'], note: ['#fbf0d9', '#ffd166'], drop: ['#cfe3e4', '#8fb0b5', '#fbf0d9'] };
  function particles(dt) {
    S.fx = S.fx.filter(p => (p.t += dt) < p.life);
    for (const p of S.fx) { p.x += p.vx * dt; p.y += p.vy * dt; if (p.kind === 'note') { p.vy = -16; p.vx = Math.sin(p.t * 5 + p.life * 9) * 12; } else p.vy += 90 * dt; const c = COL[p.kind]; g.fillStyle = c[Math.floor(p.x * 7) % c.length] || c[0]; const x = Math.round(p.x), y = Math.round(p.y); if (p.kind === 'heart') { g.fillRect(x - 2, y - 1, 2, 2); g.fillRect(x + 1, y - 1, 2, 2); g.fillRect(x - 2, y, 5, 2); g.fillRect(x - 1, y + 2, 3, 1); g.fillRect(x, y + 3, 1, 1); } else if (p.kind === 'note') { g.fillRect(x + 2, y - 5, 1, 6); g.fillRect(x + 3, y - 5, 2, 1); g.fillRect(x + 4, y - 4, 1, 2); g.fillRect(x, y, 3, 2); } else g.fillRect(x, y, 2, 2); }
  }
  function steam(x, y, n) { if (S.still) return; for (let i = 0; i < n; i++) { const t = (T * .45 + i / n) % 1; g.fillStyle = `rgba(251,240,217,${.55 * (1 - t)})`; const r = 2 + t * 4; g.fillRect(Math.round(x + Math.sin(t * 7 + i * 2) * 4 - r / 2), Math.round(y - t * 26), Math.round(r), Math.round(r)); } }

  // flagstones with a soft grassy edge
  function paved(x, y, w, h) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); if (w <= 0 || h <= 0) return;
    g.fillStyle = 'rgba(47,66,52,.35)'; g.fillRect(x - 1, y - 1, w + 2, h + 3); tile('path_flat', x, y, w, h);
    g.fillStyle = '#6f7f45'; for (let i = 0; i < w; i += 3) { const q = (i * 7 + x) % 5; if (q < 3) { g.fillRect(x + i, y, 2, q); g.fillRect(x + i, y + h - q, 2, q); } }
    for (let i = 0; i < h; i += 3) { const q = (i * 5 + y) % 4; if (q < 3) { g.fillRect(x, y + i, q, 2); g.fillRect(x + w - q, y + i, q, 2); } }
  }

  // a lamp that can be on or off; the lit sprite may have frames
  const lampSpr = (n, x, base, on, off) => { const o = n.replace(/_on$/, ''), k = on ? n : A[o] ? o : n, f = on && A[o] ? A[n][2] / A[o][2] : 1; mid(k, x, base, f > 1 ? Math.floor(T * 7 + off) % f : 0, f); };
  const lampTop = n => ({ torch_on: 24 })[n] || 9;

  // ---- places ----
  const P = {};
  P.garden = {
    lawn() { return Math.round(S.H * .3) + 22; }, // pigs can stand anywhere from here down
    tops() { const hz = Math.round(S.H * .3) - 14, x = S.W / 2 + 62; return [[x - 22, x + 22, hz - 8]]; },
    layout() { const top = Math.round(S.H * .3), rows = 4, gap = Math.min(50, Math.floor((S.H - S.bottom - 30 - top - 34) / rows)); this.rows = gap; return Array.from({ length: 12 }, (_, i) => { const cx = S.W / 2 + (i % 3 - 1) * 61; return { x: cx - 28, y: top + 34 + Math.floor(i / 3) * gap, w: 56, h: 30, cx }; }); },
    draw(s, now, sky) {
      const hz = Math.round(S.H * .3) - 14, oy = hz - 52, ox = Math.round((S.W - 256) / 2), bgs = [[img['garden_' + sky.a], 1], [img['garden_' + sky.b], sky.t]];
      for (const [im, a] of bgs) { if (!a) continue; g.globalAlpha = a; g.drawImage(im, 0, 1, 256, 1, ox, 0, 256, oy + 2); g.drawImage(im, ox, oy); for (let y = oy + 144, k = 0; y < S.H; y += 74, k++) { g.save(); if (k % 2 === 0) { g.translate(0, y + 74); g.scale(1, -1); g.drawImage(im, 0, 70, 256, 74, ox, 0, 256, 74); } else g.drawImage(im, 0, 70, 256, 74, ox, y, 256, 74); g.restore(); } }
      g.globalAlpha = 1;
      if (ox > 0) for (const right of [false, true]) { g.save(); g.translate(right ? S.W : 2 * ox, 0); if (right) g.translate(S.W - 2 * ox, 0); g.scale(-1, 1); if (right) g.drawImage(cv, S.W - 2 * ox, 0, ox, S.H, S.W - 2 * ox, 0, ox, S.H); else g.drawImage(cv, ox, 0, ox, S.H, ox, 0, ox, S.H); g.restore(); } // wider than the picture: mirror its edges
      const night = (sky.a === 'night' ? 1 - sky.t : 0) + (sky.b === 'night' ? sky.t : 0), mx = S.W / 2;
      const L = this.layout(), nx = C.nextPlot(s), yard = L[0].y - 9, end = L[11].y + 38;
      // the path: from the gate straight down to a paved yard, seen from above just like the beds that stand on it
      paved(mx - 13, hz + 13, 26, yard - hz - 13); paved(mx - 13, end, 26, S.H - end); paved(mx - 94, yard, 188, end - yard);
      mid('barn_hay', mx + 62, hz + 26); mid('tree_small', mx - 78, hz + 24); mid('scarecrow', mx - 40, hz + 30);
      if (S.H - S.bottom - end > 14) { mid('wheelbarrow', mx + 62, end + 26); }
      L.forEach((r, i) => {
        const p = s.plots[i];
        if (!p.open) { if (i !== nx) return; g.globalAlpha = .45; spr('bed', r.x, r.y); g.globalAlpha = 1; spr('i_x_plus', r.cx - 8, r.y + 7); return; }
        shadow(r.cx, r.y + 29, 28); spr('bed', r.x, r.y);
        if (!p.crop) return;
        const gr = C.growth(p, now), st = gr >= 1 ? 3 : Math.min(2, Math.floor(gr * 3)), n = `crop_${p.crop}_${st}`, a = A[n];
        for (let k = 0; k < 3; k++) { const b = gr >= 1 && !S.still ? Math.round(Math.max(0, Math.sin(T * 4 - k * .7 + i)) * 1.6) : 0; spr(n, r.x + 5 + k * 15, r.y + 21 - a[3] - b + (k % 2 ? 3 : 0)); }
        if (gr < 1) bar(r.cx - 17, r.y + 24, 34, gr, '#97a569'); else if (!S.still && Math.floor(T * 3 + i) % 4 === 0) spr('i_sparkle', r.x + 38, r.y - 8);
      });
      const lit = night > .02 || sky.a === 'evening' || sky.b === 'evening' || sky.a === 'morning' && sky.t < .5, post = s.decor.path, seats = this.posts(L);
      seats.forEach(([px, py], k) => { const onK = lit && !s.dark['path_' + k]; shadow(px, py, 6); lampSpr(post, px, py, onK, px); if (onK) lamp(px, py - lampTop(post), post.replace('_on', '')); });
      const yd = s.decor.yard, [yx, yy] = this.yard(L), fire = lit && !s.dark.yard; if (yd === 'campfire_base') { shadow(yx, yy, 17); mid(yd, yx, yy + 2); if (fire) { mid('campfire_flame', yx, yy - 6, Math.floor(T * 9) % (A.campfire_flame[2] / 32), A.campfire_flame[2] / 32); lamp(yx, yy - 14, 'campfire'); } } else if (yd === 'brazier_on') { shadow(yx, yy, 8); lampSpr(yd, yx, yy, fire, 3); if (fire) lamp(yx, yy - 11, 'brazier'); } else mid(yd, yx, yy);
      if (lit) lamp(mx + 62, hz + 12, 'barn');
      lamp(mx, (L[0].y + end) / 2, 'moon');
      return () => { // above the darkness
        if (lit && !S.still) seats.forEach(([px, py], idx) => { if (s.dark['path_' + idx]) return; for (let k = 0; k < 2; k++) { const t = T * (2.1 + k * .7) + px + k * 3; g.fillStyle = k ? '#efdcb8' : '#fbf0d9'; g.fillRect(Math.round(px + Math.sin(t) * (7 + k * 4)), Math.round(py - lampTop(post) + Math.cos(t * 1.6) * 6), 1 + (Math.floor(T * 12 + k) % 2), 1); } }); // moths
        if (night > .2) for (let i = 0; i < 16; i++) { const x = (i * 53 + Math.sin(T * .5 + i) * 14) % S.W, y = hz + 20 + (i * 71) % (S.H - hz - 60) + Math.cos(T * .7 + i * 2) * 9, a = (Math.sin(T * 2 + i * 1.7) + 1) / 2 * night; g.fillStyle = `rgba(246,226,120,${a})`; g.fillRect(Math.round(x), Math.round(y), 2, 2); g.fillStyle = `rgba(246,226,120,${a * .25})`; g.fillRect(Math.round(x) - 2, Math.round(y) - 2, 6, 6); }
        else if (!S.still) for (let i = 0; i < 3; i++) { const x = (T * 9 + i * 90) % (S.W + 30) - 15, y = hz + 40 + i * 70 + Math.sin(T * 1.5 + i) * 16, o = Math.floor(T * 8 + i) % 2; g.fillStyle = ['#fbf0d9', '#f2b5a0', '#e9c871'][i]; g.fillRect(Math.round(x), Math.round(y), o ? 2 : 1, 3); g.fillRect(Math.round(x) + 3, Math.round(y), o ? 2 : 1, 3); g.fillStyle = '#3a1d17'; g.fillRect(Math.round(x) + 2, Math.round(y), 1, 3); }
      };
    },
    posts(L) { const m = S.W / 2, y = L[0].y - 11, e = L[11].y + 44; return [[m - 19, y], [m + 19, y], [m - 20, e], [m + 20, e]]; },
    yard(L) { return [S.W / 2 - 62, L[11].y + 62]; },
    hit(x, y) { const L = this.layout(), i = L.findIndex(r => x >= r.x - 2 && x <= r.x + r.w + 2 && y >= r.y - 8 && y <= r.y + this.rows - 9); if (i >= 0) return { type: 'plot', i, x: L[i].cx, y: L[i].y + 8 }; const seats = this.posts(L), pi = seats.findIndex(q => Math.abs(x - q[0]) < 11 && y < q[1] + 6 && y > q[1] - 26), q = this.yard(L); return pi >= 0 ? { type: 'lamp', slot: 'path_' + pi, x: seats[pi][0], y: seats[pi][1] - 14 } : Math.abs(x - q[0]) < 20 && Math.abs(y - q[1] + 10) < 20 && /^(campfire|brazier)/.test(S.s.decor.yard) ? { type: 'lamp', slot: 'yard', x: q[0], y: q[1] - 14 } : null; }
  };
  // Pigs move to the music: [x, y, turned round, animation]
  S.dance = id => {
    const m = S.still ? null : window.MUSIC.beat(); if (!m) return null; const b = m.b + id.length * .13, n = Math.floor(b);
    if (m.dance === 'sway') return [Math.round(Math.sin(Math.PI * b / 2) * 2), 0, false, 'idle'];
    if (m.dance === 'bob') return [0, -Math.round(Math.abs(Math.sin(Math.PI * b / 2)) * 3), n % 16 > 7, 'idle'];
    if (m.dance === 'slow') return [Math.round(Math.sin(Math.PI * b / 4) * 2), 0, false, 'idle'];
    return [0, -Math.round(Math.abs(Math.sin(Math.PI * b)) * 3), n % 4 > 1, n % 32 > 27 ? 'pop' : 'happy'];
  };
  let beatAt = -1;
  S.notes = (x, y) => { const m = S.still ? null : window.MUSIC.beat(); if (!m) return; const n = Math.floor(m.b / 2); if (n !== beatAt) { beatAt = n; S.burst(x, y, 'note', 1); } };
  // walking of helpers: eases towards a target, plays `busy` when there
  const pos = {};
  function go(id, x, y, busy, sp) {
    const p = pos[id] || (pos[id] = { x, y, left: false }), dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy), v = (sp || 46) * S.dt;
    if (d > 1.5) { p.x += dx / d * Math.min(v, d); p.y += dy / d * Math.min(v, d); if (Math.abs(dx) > 1) p.left = dx < 0; }
    const j = S.place === 'bistro' && d <= 1.5 ? S.dance(id) : null; if (j) return pig(id, p.x + j[0], p.y + j[1], j[3], p.left !== j[2], 0, true);
    pig(id, p.x, p.y, d > 1.5 ? 'walk' : busy || 'idle', p.left, 0, true);
  }

  P.kitchen = {
    tops() { const L = this.layout().st; return ['pot', 'board'].map(k => [L[k].cx - 20, L[k].cx + 20, L[k].base - 20]); },
    layout() { const wall = Math.round(S.H * .33), room = S.H - S.bottom - 12 - wall, q = Math.floor(room / 3), c = S.W / 2; return { wall, st: { oven: { cx: c - 56, base: wall + 30, bx: c + 34 }, pot: { cx: c + 56, base: wall + 30 + q, bx: c - 34 }, board: { cx: c - 56, base: wall + 30 + q * 2, bx: c + 34 } }, q }; },
    draw(s, now, sky) {
      const L = this.layout(), w = L.wall, c = S.W / 2;
      tile('wallpaper_peach', 0, 0, S.W, w); tile('wallpaper_sky', 0, w - 32, S.W, 32); g.fillStyle = '#9b6238'; g.fillRect(0, w - 34, S.W, 3); g.fillStyle = '#47281c'; g.fillRect(0, w - 31, S.W, 1);
      tile('floor_tiles_checker', 0, w, S.W, S.H - w); g.fillStyle = 'rgba(58,29,23,.3)'; g.fillRect(0, w, S.W, 4); g.fillStyle = '#6f4328'; g.fillRect(0, w - 3, S.W, 4); g.fillStyle = '#3a1d17'; g.fillRect(0, w + 1, S.W, 1);
      for (let y = 0; y < L.st.oven.base - 56; y += 60) spr('chimney', L.st.oven.cx - 10, L.st.oven.base - 116 - y);
      pane(sky, c - 16, w - 72); spr('shelf_jars', c + 26, w - 74); spr('pans', c + 26, w - 44); spr('menu_board', c - 22, w - 36 + 0);
      mid('rug_stripes', c + 8, L.st.pot.base - L.q / 2 + 6); mid('veg_basket', c + 72, L.st.board.base + 6); mid('sack', c + 74, L.st.oven.base + 2); mid('hay_basket', c - 82, L.st.pot.base + 2);
      for (const at of ['oven', 'pot', 'board']) {
        const q = L.st[at], st = s.stations[at], open = C.stationOpen(s, at), busy = st.jobs.some(j => C.jobProgress(j, now) < 1);
        shadow(q.cx, q.base, 30); if (!open) g.globalAlpha = .55; mid('station_' + at + (at !== 'board' && (busy || at === 'oven' && open) ? '_on' : ''), q.cx, q.base + 1); g.globalAlpha = 1;
        if (!open) { spr('i_padlock', q.cx - 8, q.base - 34); continue; }
        if (at === 'oven') lamp(q.cx, q.base - 22, 'oven'); if (at === 'pot' && busy) { steam(q.cx - 4, q.base - 46, 5); lamp(q.cx, q.base - 8, 'stove'); }
        const n = C.slots(s, at);
        for (let i = 0; i < n; i++) {
          const x = q.bx + (i - (n - 1) / 2) * 30, y = q.base - 14, j = st.jobs[i], p = j ? C.jobProgress(j, now) : 0, up = p >= 1 && !S.still ? Math.round(Math.abs(Math.sin(T * 4 + i)) * 3) : 0;
          if (!j) { g.globalAlpha = .75; bubble(x, y, 26, 24, '#efdcb8'); g.globalAlpha = 1; spr('i_x_plus', x - 8, y - 20); continue; }
          bubble(x, y - up, 28, 28, p >= 1 ? '#f6e2a0' : '#fbf0d9'); spr('dish_' + j.dish, x - 11, y - 26 - up); if (p < 1) bar(x - 11, y - 6, 22, p, '#e98c42'); else spr('i_check', x + 2, y - 14 - up);
        }
      }
      if (!s.dark.main_kitchen) { lamp(c + 8, L.st.pot.base - 24, 'ceiling'); lamp(c, L.st.board.base - 10, 'ceiling'); }
      const act = S.act.cook, on = act && T - act.t < 4 ? act.at : ['board', 'pot', 'oven'].find(k => s.stations[k].jobs.some(j => C.jobProgress(j, now) < 1)) || (s.staff.ned ? 'pot' : 'board'), q = L.st[on];
      const pigHere = (id, pl) => !window.DESKTOP.strict(id) || window.DESKTOP.where(id) === pl;
      const cooks = window.CORE.onDuty(s, 'kitchen');
      if (cooks.length) {
        cooks.filter(id => pigHere(id, 'kitchen')).forEach((id, k) => {
          const o = S.act[id] && S.act[id].at && T - S.act[id].t < 4 ? S.act[id].at : on, z = L.st[o];
          go(id, z.cx + (z.bx > z.cx ? 1 : -1) * (42 + k * 30), z.base + 13 + k * 6, act && T - act.t < 1.2 ? 'happy' : 'idle', 75);
        });
      } else if (pigHere('kuki', 'kitchen') && !s.duty.kuki) {
        go('kuki', q.cx + (q.bx > q.cx ? 42 : -42), q.base + 13, act && T - act.t < 1.2 ? 'happy' : 'idle', 80);
      }
    },
    hit(x, y) { const L = this.layout(); for (const at in L.st) { const q = L.st[at]; if (y > q.base - 58 && y < q.base + 16) return { type: 'station', at, x: q.cx, y: q.base - 30 }; } return null; }
  };

  P.bistro = {
    tops(s) { const c = S.W / 2, y = S.H - S.bottom - 40; return this.layout().t.filter((_, i) => s.tables[i].open).map(q => [q.cx - 20, q.cx + 20, q.y - 16]).concat([[c - 67, c + 67, y + 2]]); }, // where a thrown pig can land
    radio: s => s.music.player !== 'player_jukebox' || s.decor.hearth !== 'player_jukebox_on', // the chosen player stands on the counter
    LIT: { hearth: /^(fireplace|player_jukebox)_on$/, corner: /^lamp_/, lights: /^(fairy_lights_on|pendant)$/, candle: /./ },
    layout() { const wall = Math.round(S.H * .33), bottom = S.H - S.bottom - 42, q = Math.floor((bottom - wall - 6) / 3), c = S.W / 2; return { wall, bottom, q, t: Array.from({ length: 6 }, (_, i) => { const r = i >> 1, l = i % 2 === 0; return { l, cx: l ? c - 78 : c + 78, px: l ? c - 42 : c + 42, y: wall + (r + 1) * q - 2, x0: l ? 0 : c, x1: l ? c : S.W }; }) }; },
    draw(s, now, sky) {
      const L = this.layout(), w = L.wall, c = S.W / 2, dc = s.decor;
      tile(dc.wallpaper, 0, 0, S.W, w); g.fillStyle = '#9b6238'; g.fillRect(0, w - 20, S.W, 2); tile('trim_baseboard', 0, w - 8, S.W, 8); tile(dc.floor, 0, w, S.W, S.H - w); g.fillStyle = 'rgba(58,29,23,.28)'; g.fillRect(0, w, S.W, 4);
      // a soft shade on the floor keeps the pigs readable
      g.fillStyle = 'rgba(71,40,28,.14)'; g.fillRect(0, w, S.W, S.H - w);
      const dx = c - 74; spr('door', dx - 20, w - 57); pane(sky, c - 50, w - 58); pane(sky, c + 42, w - 58);
      spr('frame', c - 11, w - 86); if (S.frame) g.drawImage(S.frame, c - 7, w - 82, 26, 20); else mid('i_brush', c + 6, w - 63);
      spr(dc.wall, c + 78, w - 52);
      const hearth = this.LIT.hearth.test(dc.hearth), burn = hearth && (dc.hearth === 'player_jukebox_on' ? window.MUSIC.playing : !s.dark.hearth); lampSpr(dc.hearth, c + 7, w + 4, burn, 0); if (burn && dc.hearth === 'player_jukebox_on') S.notes(c + 7, w - 34); if (burn) lamp(c + 7, w - 13, dc.hearth.replace('_on', ''));
      const cf = this.LIT.corner.test(dc.corner), tall = { lamp_arc_on: [-9, 34], lamp_mushroom_on: [0, 14] }[dc.corner] || [0, 24]; lampSpr(dc.corner, c + 84 - (dc.corner === 'lamp_arc_on' ? 6 : 0), w + 6, cf && !s.dark.corner, 0); if (cf && !s.dark.corner) lamp(c + 84 + tall[0], w + 6 - tall[1], dc.corner.replace('_on', ''));
      const up = !s.dark.lights;
      if (dc.lights === 'fairy_lights_on') for (let x = c - 120; x < S.W; x += 48) { if (up) spr('fairy_lights_on', x, w - 96, Math.floor(T * 2) % 4, 4); else spr('fairy_lights', x, w - 96); if (up) for (const q of [8, 24, 40]) lamp(x + q, w - 88, 'fairy_lights'); }
      if (dc.lights === 'bunting') for (let x = c - 120; x < S.W; x += 40) spr('bunting', x, w - 98);
      if (dc.lights === 'pendant') [c - 60, c, c + 60].forEach((x, k) => { g.fillStyle = '#3a1d17'; g.fillRect(x - 1, 0, 1, w - 108); spr('pendant', x - 12, w - 108); if (!s.dark['lights_' + k]) lamp(x, w - 88, 'pendant'); });
      if (!s.dark.main_bistro) lamp(c, w + L.q * 1.4, 'ceiling');
      if (dc.rug !== 'none') { const a = A[dc.rug]; g.drawImage(img.atlas, a[0], a[1], a[2], a[3], c - a[2], Math.round(w + L.q * 1.5) - a[3], a[2] * 2, a[3] * 2); }
      const list = [];
      L.t.forEach((q, i) => {
        const t = s.tables[i], next = s.tables.findIndex(x => !x.open) === i;
        if (!t.open) { if (next) list.push([q.y, () => { g.globalAlpha = .4; mid('table_wood', q.cx, q.y); g.globalAlpha = 1; spr(s.level >= D.TABLE_LEVEL[i] ? 'i_x_plus' : 'i_padlock', q.cx - 8, q.y - 26); }]); return; }
        list.push([q.y - 3, () => { mid(dc.cushion, q.px, q.y + 4); }]);
        list.push([q.y + 1, () => {
          shadow(q.cx, q.y + 1, 16); mid(dc.table, q.cx, q.y + 2); g.fillStyle = '#ffd166';
          if (t.phase === 'eat') spr('dish_' + t.dish, q.cx - 11, q.y - 38); else lampSpr(dc.candle, q.cx, q.y - 18 + (A[dc.candle][3] > 16 ? 2 : 0), !s.dark['candle_' + i], i);
          if (!s.dark['candle_' + i] && t.phase !== 'eat') lamp(q.cx, q.y - 24, dc.candle.replace('_on', ''));
        }]);
        if (t.phase === 'empty') return;
        let x = q.px, y = q.y, an = 'idle', left = q.l;
        const door = [dx + 6, w + 8], path = p => { const seg = [[door[0], door[1]], [c, w + 16], [c, q.y], [q.px, q.y]]; const len = seg.slice(1).map((b, k) => Math.hypot(b[0] - seg[k][0], b[1] - seg[k][1])); let d = p * len.reduce((a, b) => a + b, 0); for (let k = 0; k < 3; k++) { if (d <= len[k] || k === 2) { const f = len[k] ? Math.min(1, d / len[k]) : 1; return [seg[k][0] + (seg[k + 1][0] - seg[k][0]) * f, seg[k][1] + (seg[k + 1][1] - seg[k][1]) * f, seg[k + 1][0] - seg[k][0]]; } d -= len[k]; } };
        if (t.phase === 'in') { const p = path(Math.min(1, t.e / D.WALK)); x = p[0]; y = p[1]; an = 'walk'; left = p[2] < 0; }
        if (t.phase === 'out') { if (t.e < .7 && !t.sad) an = 'happy'; else { const p = path(Math.max(0, 1 - (t.e - (t.sad ? 0 : .7)) / (D.LEAVE - .7))); x = p[0]; y = p[1]; an = 'walk'; left = p[2] > 0; } }
        if (t.phase === 'eat') an = 'eat';
        list.push([t.phase === 'in' || t.phase === 'out' ? y : q.y + 1.5, () => { shadow(x, y, 20); pig(t.guest, x, y, an, left, i * .4); }]);
        if (t.phase === 'wait') list.push([999, () => {
          const have = s.stock[t.dish] > 0, up = have && !S.still ? Math.round(Math.abs(Math.sin(T * 4 + i)) * 2) : 0, bx = q.l ? q.cx + 5 : q.cx - 5, by = q.y - 27 - up;
          bubble(bx, by, 30, 29, have ? '#e3eab4' : '#fbf0d9'); spr('dish_' + t.dish, bx - 11, by - 27); const p = Math.max(0, t.left / t.max); bar(bx - 11, by - 7, 22, Math.min(1, p), p > .5 ? '#97a569' : p > .25 ? '#e9c871' : '#b8604a');
        }]);
      });
      const nu = C.atDoor(s); if (nu) list.push([w + 12, () => { shadow(dx + 4, w + 12, 18); pig(nu, dx + 4, w + 12, 'happy'); bubble(dx + 4, w - 30, 24, 20, '#fbf0d9'); spr('i_heart', dx - 4, w - 49); }]);
      const here = id => !window.DESKTOP.strict(id) || window.DESKTOP.where(id) === 'bistro';
      const onDuty = d => window.CORE.onDuty(s, d).filter(here);
      onDuty('serve').forEach((id, k) => { const a = S.act[id], r = a && a.table != null && T - a.t < 2.2 ? L.t[a.table] : null, side = [0, -1, 1, -2, 2][k], tx = (r ? c + (r.l ? -8 : 8) : c) + side * 26, ty = r ? r.y + 5 : L.bottom + 4; list.push([pos[id] ? pos[id].y : ty, () => { go(id, tx, ty, 'idle', 110); }]); });
      onDuty('door').forEach((id, k) => list.push([w + 14 + k, () => { go(id, c + 44 + k * 28, w + 16, 'happy'); }]));
      list.sort((a, b) => a[0] - b[0]).forEach(x => x[1]());
      // counter with the finished dishes
      const cy = S.H - S.bottom - 40, cx0 = Math.round(c - 67), hasRadio = this.radio(s);
      g.fillStyle = 'rgba(36,24,36,.25)'; g.fillRect(cx0 - 4, cy + 36, 142, 5);
      onDuty('till').map((id, k) => [id, k]).reverse().forEach(([id, k]) => pig(id, c + 72, cy + 20 - k * 22, 'idle', true, 0, true));
      spr('display_case', cx0, cy);
      const allDs = Object.keys(D.DISHES).filter(d => s.stock[d] > 0);
      const maxShow = hasRadio ? 4 : 5, step = hasRadio ? 22 : 24, x0 = cx0 + (hasRadio ? 6 : 7);
      const ds = allDs.slice(-maxShow), extra = allDs.length - ds.length;
      ds.forEach((d, i) => { const x = x0 + i * step; spr('dish_' + d, x, cy - 1); bar(x + 2, cy + 19, 18, Math.min(1, s.stock[d] / D.STOCK_CAP), s.stock[d] >= D.STOCK_CAP ? '#ffd166' : '#97a569'); });
      g.fillStyle = '#f6e2a0'; g.fillRect(cx0 + 4, cy + 2, 126, 1); g.fillStyle = '#c8963e'; g.fillRect(cx0 + 4, cy + 3, 126, 1);
      if (extra > 0) badge(hasRadio ? cx0 + 101 : cx0 + 107, hasRadio ? cy + 6 : cy + 5, '+' + extra);
      if (hasRadio) { const n = s.music.player + '_on', live = window.MUSIC.playing; lampSpr(n, c + 48, cy + 2, live, 0); if (live) S.notes(c + 48, cy - 14); }
      lamp(c, cy + 6, 62, '255,220,160');
    },
    hit(x, y) { const L = this.layout(), cy = S.H - S.bottom - 40; const c0 = S.W / 2; if (Math.abs(x - c0 - 48) < 18 && y > cy - 14 && y < cy + 12 && this.radio(S.s)) return { type: 'music' }; if (y > cy) return { type: 'counter', x, y: cy }; for (let i = 0; i < L.t.length; i++) { const t = S.s.tables[i], q = L.t[i]; if (t.open && t.phase === 'wait') { const bx = q.l ? q.cx + 5 : q.cx - 5, by = q.y - 27; if (x >= bx - 18 && x <= bx + 18 && y >= by - 32 && y <= by + 4) return { type: 'table', i, x: q.cx, y: q.y - 26 }; } } const i = L.t.findIndex(q => x >= q.x0 && x < q.x1 && y <= q.y + 6 && y > q.y - L.q + 6); if (i >= 0) return { type: 'table', i, x: L.t[i].cx, y: L.t[i].y - 26 }; if (x >= c0 - 94 && x <= c0 - 54 && y > L.wall - 57 && y < L.wall - 2) return { type: 'door' }; const c = S.W / 2, dc = S.s.decor, w = L.wall, on = k => this.LIT[k].test(dc[k]); if (x > c + 66 && y > w - 34 && y < w + 10 && on('corner')) return { type: 'lamp', slot: 'corner', x: c + 84, y: w - 24 }; if (Math.abs(x - c - 7) < 24 && y > w - 46 && y < w + 8 && on('hearth')) return { type: 'lamp', slot: 'hearth', x: c + 7, y: w - 40 }; if (y > w - 108 && y < w - 78 && on('lights')) { if (dc.lights === 'pendant') { const ps = [c - 60, c, c + 60], pk = ps.findIndex(px => Math.abs(x - px) < 22); if (pk >= 0) return { type: 'lamp', slot: 'lights_' + pk, x: ps[pk], y: w - 88 }; } else if (Math.abs(x - c) > 16) return { type: 'lamp', slot: 'lights', x, y: w - 88 }; } if (y < L.wall && y > L.wall - 90 && x > c - 14 && x < c + 26) return y < L.wall - 54 ? { type: 'frame', x, y } : { type: 'decor' }; if (y < L.wall) return { type: 'decor' }; return null; },
    spot(i) { const q = this.layout().t[i]; return [q.cx, q.y - 26]; }
  };
  S.places = P;
  // shared with room-scene.js
  S.kit = { g, A, img, spr, mid, shadow, tile, pig, lamp, bubble, windowSpr, glass, time: () => T };

  S.resize = () => {
    const box = cv.parentElement.getBoundingClientRect(), dpr = window.devicePixelRatio || 1, k = Math.max(1, Math.floor(box.width * dpr / 184)) / dpr;
    S.k = k; S.W = Math.ceil(box.width / k); S.H = Math.ceil(box.height / k);
    cv.width = S.W; cv.height = S.H; LT.resize(); cv.style.width = S.W * k + 'px'; cv.style.height = S.H * k + 'px'; g.imageSmoothingEnabled = false;
  };
  S.render = (s, now, dt) => {
    S.s = s;     T += dt; S.dt = dt; LT.begin(T); weather(now, dt); g.clearRect(0, 0, S.W, S.H);
    const sky = S.sky(now), after = P[S.place].draw(s, now, sky); light(sky, S.place === 'garden' ? 'garden' : 'inside'); if (S.place === 'garden' && WX.wet > 0) rain(); if (after) after(); particles(dt);
  };
  S.time = () => T;
  S.pigCanvas = (id, el, anim, hat) => { const c = el.getContext('2d'), [row, n, fps] = ANIM[anim || 'idle'], f = Math.floor(T * fps) % n; c.imageSmoothingEnabled = false; c.clearRect(0, 0, 64, 64); c.drawImage(img[id], f * 64, row * 64, 64, 64, 0, 0, 64, 64); if (hat && !/pop|sleep|front/.test(anim)) { const [h, dy] = HATS[id], a = A[h], b = headY(id, row, f); c.drawImage(img.atlas, a[0], a[1], a[2], a[3], Math.round(b[0] - a[2] / 2), b[1] - a[3] + 4 + dy, a[2], a[3]); } };
  S.img = img;
  window.SCENE = S;
})();
