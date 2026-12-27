// The rooms on the screen: drawing, touch and the decorating mode. The rules are in rooms.js.
(function () {
  'use strict';
  const S = window.SCENE, D = window.DATA, C = window.CORE, R = C.R, F = D.FURNITURE, K = S.kit, { g, A, img } = K;
  const $ = q => document.querySelector(q), M = { id: 'kuki', edit: false }, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let api, L = null, cam = 0, sel = null, press = null, ghost = null, zz = 0;
  M.start = a => { api = a; };

  // ---- from room space to the screen ----
  const wall = () => Math.round(S.H * .37), deep = () => (S.H - S.bottom - 8 - wall()) / 100;
  const X = x => Math.round(x - cam), Y = d => Math.round(wall() + d * deep());
  const maxCam = () => R.width(L.room) - S.W, look = c => { cam = maxCam() <= 0 ? Math.round(maxCam() / 2) : clamp(c, 0, maxCam()); };
  const away = () => window.DESKTOP.strict(M.id) ? window.DESKTOP.where(M.id) !== 'room' : (window.DESKTOP.on && window.DESKTOP.onScreen(M.id));
  const isOff = i => F[i.id].use === 'music' ? !window.MUSIC.playing : i.l && F[i.id].light, name = (i, sky) => i.id === 'window' ? K.windowSpr(sky || S.sky(Date.now())) : isOff(i) ? i.id.replace(/_on$/, '') : i.id;
  const frames = i => isOff(i) ? 1 : F[i.id].n || 1;
  function rect(i) { const a = A[name(i)], w = a[2] / frames(i), h = a[3], b = R.body(L, i), y = F[i.id].kind === 'wall' ? Math.max(wall() - i.d, Math.min(98 / S.k + h, wall() - 12)) : Y(i.d) + 1 - b.z; return [X(i.x) - w / 2, y - h, w, h]; }

  M.enter = () => {
    const s = api.s; if (!C.team(s).includes(M.id)) M.id = 'kuki'; const room = C.room(s, M.id);
    if (!L || L.room !== room || L.id !== M.id) { L = R.live(s, M.id); sel = null; const p = L.pigs[0]; [p.x, p.d] = R.free(L, p.x, p.d); }
    look(R.width(room) / 2 - S.W / 2); barSig = '';
    if (away()) { const w = window.DESKTOP.where(M.id); api.toast(D.STAFF[M.id].name + (w === 'desktop' ? ' is out on your screen' : ' is in the ' + w), 'i_pig_head'); }
  };
  M.leave = () => { M.edit = false; sel = null; ghost = null; if (press && press.pig) press.pig.held = false; if (press && press.item) R.body(L, press.item).held = false; press = null; };
  M.react = (id, a) => { const p = L && L.id === id && L.pigs.find(q => q.id === id); if (p && !p.held && !p.path) { p.act = a; p.left = 2; hearts(p); } };
  // A trick on demand, wherever the pig is right now.
  M.trick = (id, t) => {
    const p = L && L.pigs.find(q => q.id === id); if (!p || p.held || away()) return false;
    p.on = null; p.hidden = false; p.fly = false; p.path = null; p.then = null; p.chase = null; p.spin = 0;
    if (t === 'spin') { p.act = 'idle'; p.left = 2; p.spin = 1.5; p.vz = 90; } else if (t === 'stand') { p.act = 'front'; p.left = 2.6; } else if (t === 'popcorn') { p.act = 'hop'; p.left = 2.6; p.vz = 230; }
    else { const way = p.x > R.width(L.room) / 2 ? -1 : 1; if (R.walk(L, p, p.x + way * 85, p.d)) p.vz = 270; else { p.act = 'hop'; p.left = .5; p.vz = 270; } }
    api.snd.wheek(); setTimeout(() => hearts(p), 900); return true;
  };
  const hearts = p => { if (S.place === 'room') S.burst(X(p.x), Y(p.d) - p.z - 30, 'heart', 7); };

  // ---- drawing ----
  const avg = {};
  function average(n) { if (avg[n]) return avg[n]; const a = A[n], t = document.createElement('canvas'); t.width = t.height = 16; const y = t.getContext('2d'); y.drawImage(img.atlas, a[0], a[1], 16, 16, 0, 0, 16, 16); const d = y.getImageData(0, 0, 16, 16).data, m = [0, 0, 0]; for (let i = 0; i < d.length; i++) if (i % 4 < 3) m[i % 4] += d[i] / 256; return avg[n] = `rgb(${m.map(Math.round)})`; }
  const pics = {};
  function picture(s, i) { const id = s.art[i.a] && s.art[i.a].done ? i.a : s.framed; if (!id || !s.art[id] || !s.art[id].done) return null; if (pics[id]) return pics[id]; const im = window.COLORING.framed(id); if (!im) return null; const c = document.createElement('canvas'), x = c.getContext('2d'), h = Math.min(im.height, im.width * 24 / 30); c.width = 30; c.height = 24; x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, (im.height - h) / 2, im.width, h, 0, 0, 30, 24); return pics[id] = c; }
  function item(s, i, sky, wob) {
    const f = F[i.id], a = A[name(i, sky)], n = frames(i), w = a[2] / n, b = R.body(L, i), [x, y] = rect(i), fr = n > 1 && !S.still ? Math.floor(K.time() * 7 + i.u) % n : 0, sq = b.hit > 0 && f.kind !== 'toy' ? 2 : 0;
    if (i.id === 'window_round') { g.fillStyle = { day: '#a9cfd6', morning: '#e9c9a0', evening: '#d98a5e', night: '#3b3a5c' }[sky.t > .5 ? sky.b : sky.a]; g.beginPath(); g.ellipse(x + 18, y + 19, 14, 16, 0, 0, 7); g.fill(); }
    g.save(); g.translate(Math.round(x + w / 2 + (wob || 0)), Math.round(y + a[3]));
    if (f.kind === 'toy') { g.translate(0, -f.r); g.rotate(Math.round(b.a / (Math.PI / 8)) * Math.PI / 8); g.translate(0, f.r); }
    if (i.f) g.scale(-1, 1);
    g.drawImage(img.atlas, a[0] + fr * w, a[1], w, a[3], -w / 2 - sq / 2, -a[3] + sq, w + sq, a[3] - sq); g.restore(); if (i.id === 'window') K.glass(x, y);
    if (i.id === 'frame_big') { const p = picture(s, i); if (p) g.drawImage(p, Math.round(x) + 5, Math.round(y) + 5); else K.spr('i_brush', x + 12, y + 9); }
    if (f.light && !isOff(i)) K.lamp(X(i.x), y + a[3] - f.light, i.id.replace('_on', ''));
  }
  // The front edge of beds and of the bath is drawn again over the pig.
  const RIM = { sleep: 9, bath: 25 };
  function rim(i) { const f = F[i.id], h = i.id === 'sig_glen' ? 19 : i.id === 'hammock' ? 0 : i.id === 'bed_wood' || i.id === 'bed_canopy' ? 0 : RIM[f.use]; if (!h) return; const a = A[i.id], [x, y] = rect(i); g.save(); g.translate(Math.round(x + a[2] / 2), Math.round(y)); if (i.f) g.scale(-1, 1); g.drawImage(img.atlas, a[0], a[1] + a[3] - h, a[2], h, -a[2] / 2, a[3] - h, a[2], h); g.restore(); }
  function small(n, cx, cy, size, fr) { const a = A[n], w = a[2] / (fr || 1), k = Math.min(1, size / w, size / a[3]); g.drawImage(img.atlas, a[0], a[1], w, a[3], Math.round(cx - w * k / 2), Math.round(cy - a[3] * k / 2), Math.round(w * k), Math.round(a[3] * k)); }
  const wishIcon = w => w.k === 'snack' ? ['i_' + w.v] : w.k === 'pet' ? ['i_heart'] : w.k === 'play' ? ['ball'] : [w.v === 'window' ? 'window_sun_day' : w.v, F[w.v].n];
  const wishAt = () => { const p = L.pigs.find(q => q.id === L.id && !q.guest); return p && !p.held && api.s.wish[L.id] && !M.edit ? [clamp(X(p.x), 20, S.W - 20), Math.max(74, Y(p.d) - p.z - 38)] : null; };

  S.places.room = {
    layout() { return { wall: wall(), items: L ? L.room.items.map(i => ({ u: i.u, id: i.id, r: rect(i) })) : [], pigs: L ? L.pigs.map(p => ({ id: p.id, guest: !!p.guest, x: X(p.x), y: Y(p.d) - p.z })) : [], wish: L && wishAt() }; },
    draw(s, now, sky) {
      const w = wall(), r = L.room, T = K.time(), x0 = -Math.round(((cam % 16) + 16) % 16), W = R.width(r), night = (sky.a === 'night' ? 1 - sky.t : 0) + (sky.b === 'night' ? sky.t : 0);
      K.tile(r.wallpaper, x0, 0, S.W + 16, w); K.tile(r.floor, x0, w, S.W + 16, S.H - w);
      g.globalAlpha = .42; g.fillStyle = average(r.floor); g.fillRect(0, w, S.W, S.H - w); g.globalAlpha = 1; // calmer floor, clearer pigs
      g.fillStyle = 'rgba(36,24,36,.16)'; g.fillRect(0, 0, S.W, 6); g.fillStyle = 'rgba(36,24,36,.07)'; g.fillRect(0, 6, S.W, 12);
      g.fillStyle = '#9b6238'; g.fillRect(0, w - 11, S.W, 3); g.fillStyle = '#c58a52'; g.fillRect(0, w - 11, S.W, 1); K.tile('trim_baseboard', x0, w - 8, S.W + 16, 8); g.fillStyle = 'rgba(58,29,23,.30)'; g.fillRect(0, w, S.W, 3); g.fillStyle = 'rgba(58,29,23,.14)'; g.fillRect(0, w + 3, S.W, 4);
      K.spr('door', X(28) - 20, w - 57);
      const it = r.items, kind = k => it.filter(i => F[i.id].kind === k);
      for (const i of kind('wall')) { const [a, b, c, h] = rect(i); g.fillStyle = 'rgba(58,29,23,.18)'; if (c > 24 && !/^(garland|window_round)/.test(i.id)) g.fillRect(Math.round(a) + 3, Math.round(b) + 5, c - 2, h - 4); item(s, i, sky); }
      // daylight falls through the windows onto the floor
      if (night < .9) for (const i of it) if (/^window/.test(i.id)) { const x = X(i.x) - 4, y = Y(7), h = 44, warm = (sky.t > .5 ? sky.b : sky.a) === 'evening'; g.fillStyle = warm ? `rgba(255,170,90,${.26 * (1 - night)})` : `rgba(255,244,205,${.34 * (1 - night)})`; for (let q = 0; q < h; q += 1) if (Math.abs(q - 21) > 1) for (const k of [0, 18]) g.fillRect(Math.round(x + k + q * .6), y + q, 16, 1); }
      const dusty = night < .5 && !S.still ? it.filter(i => /^window/.test(i.id)) : [];
      for (const i of kind('rug').sort((a, b) => a.d - b.d)) item(s, i, sky);
      if (ghost) { const f = F[ghost.id], gx = X(ghost.x), up = f.kind === 'wall'; g.fillStyle = 'rgba(227,234,180,.55)'; g.strokeStyle = '#6c8050'; const q = up ? [gx - f.w / 2, w - ghost.d - f.hh, f.w, f.hh] : [gx - f.w / 2, Y(ghost.d - (f.dp || 4)), f.w, Math.max(4, Math.round((f.dp || 4) * deep()))]; g.fillRect(...q); g.strokeRect(q[0] + .5, q[1] + .5, q[2] - 1, q[3] - 1); }
      const tunes = window.MUSIC.playing && it.find(i => F[i.id].use === 'music'); if (tunes) S.notes(X(tunes.x), rect(tunes)[1] + 4);
      const list = [];
      for (const i of it) { const f = F[i.id], b = R.body(L, i); if (f.kind === 'wall' || f.kind === 'rug') continue; const u = b.on != null && !b.held ? it.find(q => q.u === b.on) : R.under(r, i), hid = L.pigs.some(p => p.hidden && p.on === i.u); list.push([b.held ? 900 + i.d : u ? u.d + .2 : i.d, () => { if (!u) K.shadow(X(i.x), Y(i.d), f.w / 2 * (b.z > 20 ? .7 : 1)); item(s, i, sky, hid && !S.still ? Math.round(Math.sin(T * 11) * .8) : 0); }]); }
      for (const p of L.pigs) {
        if (p.hidden) continue; const on = p.on != null && it.find(i => i.u === p.on), base = on ? R.surface(F[on.id]) || 0 : 0;
        const anim = p.held ? 'front' : p.path ? 'walk' : p.act === 'hop' ? 'pop' : p.z > base + 2 ? 'pop' : p.act;
        // a pig beside a table is in front of it, only one that is really behind it is covered
        const beside = it.filter(i => F[i.id].kind === 'floor' && p.d < i.d && p.d > i.d - F[i.id].dp - 2 && Math.abs(i.x - p.x) < F[i.id].w / 2 + 24).reduce((m, i) => Math.max(m, i.d + .1), p.d);
        list.push([p.held ? 990 : on ? on.d + .3 : p.fly && p.z > 12 ? Math.max(beside, p.d + 7) : beside, () => { if (!on || p.held) K.shadow(X(p.x), Y(p.d), p.z > 20 ? 13 : 18); const j = tunes && !p.held && !p.path && ['idle', 'happy', 'front'].includes(p.act) && (!on || F[on.id].use === 'music') && p.z < 1 ? S.dance(p.id) : null; K.pig(p.id, X(p.x) + (j ? j[0] : 0), Y(p.d) - p.z + (on ? 1 : 0) + (j ? j[1] : 0), j ? j[3] : anim, p.dir < 0 !== !!(j && j[2]), p.guest ? .7 : 0); if (on && p.z < base + 6) rim(on); }]);
      }
      list.sort((a, b) => a[0] - b[0]).forEach(q => q[1]());
      if (!s.dark.main_room) K.lamp(X(W / 2), Y(40), 'room');
      return () => {
        for (const i of dusty) for (let k = 0; k < 9; k++) { const t = (T * .035 + k * .37) % 1, x = X(i.x) + (k * 13) % 34 - 12 + t * 22 + Math.sin(T * .6 + k) * 3, y = wall() - 34 + t * 78; g.fillStyle = `rgba(255,248,214,${.55 * Math.sin(Math.PI * t) * (1 - night)})`; g.fillRect(Math.round(x), Math.round(y), 1, 1); } // dust in the sunlight
        for (const p of L.pigs) if (p.act === 'sleep' && !p.path && !p.held && !S.still) for (let k = 0; k < 3; k++) { const t = (T * .4 + k / 3) % 1, zx = X(p.x) + p.dir * 16 + Math.sin(t * 6) * 3, zy = Y(p.d) - p.z - 24 - t * 24; g.globalAlpha = 1 - t; zed(zx, zy, k === 1 ? 5 : 4); g.globalAlpha = 1; }
        for (const p of L.pigs) if (p.hidden) { const i = it.find(q => q.u === p.on); if (i) { const [x, y, c] = rect(i); if (Math.floor(T * 2) % 3) { K.bubble(x + c / 2, y - 4, 24, 18, '#fbf0d9'); K.spr('i_heart', x + c / 2 - 8, y - 21); } } }
        const q = wishAt(); if (q) { const bob = S.still ? 0 : Math.round(Math.sin(T * 3) * 1.5), ic = wishIcon(s.wish[L.id]); K.bubble(q[0], q[1] - bob, 30, 28, '#fbf0d9'); small(ic[0], q[0], q[1] - 14 - bob, 24, ic[1]); }
        const o = M.edit && it.find(i => i.u === sel); if (o) { const [x, y, c, h] = rect(o).map(Math.round), k = S.still ? 0 : Math.floor(T * 3) % 2; g.fillStyle = '#ffd166'; for (const [a, b, sx, sy] of [[x - 2 - k, y - 2 - k, 1, 1], [x + c + 2 + k, y - 2 - k, -1, 1], [x - 2 - k, y + h + 2 + k, 1, -1], [x + c + 2 + k, y + h + 2 + k, -1, -1]]) { g.fillRect(sx > 0 ? a : a - 7, sy > 0 ? b : b - 2, 7, 2); g.fillRect(sx > 0 ? a : a - 2, sy > 0 ? b : b - 7, 2, 7); } }
      };
    },
    hit: () => null
  };
  const zed = (x, y, n) => { x = Math.round(x); y = Math.round(y); g.fillStyle = '#fbf0d9'; g.fillRect(x, y, n, 1); g.fillRect(x, y + n - 1, n, 1); for (let i = 1; i < n - 1; i++) g.fillRect(x + n - 1 - i, y + i, 1, 1); };

  // ---- every frame ----
  M.tick = (s, dt) => {
    if (S.place !== 'room') return; if (!L || L.room !== s.rooms[M.id]) M.enter(); // a new or loaded game
    L.out = C.team(s).filter(id => window.DESKTOP.strict(id) ? window.DESKTOP.where(id) !== 'room' : window.WALKERS.away.includes(id));
    if (press && press.drag && (press.item || press.pig) && maxCam() > 0) { const e = press.at[0]; if (e < 24 || e > S.W - 24) { look(cam + (e < 24 ? -90 : 90) * dt); carry(); } }
    for (const p of L.pigs) if (p.spin > 0) { p.spin -= dt; if (Math.floor(p.spin * 9) !== Math.floor((p.spin + dt) * 9)) p.dir = -p.dir; }
    const ev = R.step(s, L, dt, away()), out = [], snd = api.snd;
    for (const e of ev) {
      if (e.type === 'land') {
        const x = X(e.x), y = Y(e.d) - (e.z || 0);
        if (e.v > 60) S.burst(x, y, 'dust', e.pig ? 5 : 8);
        if (e.pig) {
          if (e.v > D.TOSS.hard) { snd.play('land_hard', .35); setTimeout(() => snd.play('pig_oof', .25), 150); }
          else if (e.on != null) snd.play('land_table', .3);
          else snd.play('land_soft', Math.min(.25, .08 + e.v / 2200));
        } else if (e.id) {
          const f = F[e.id];
          if (f && f.kind === 'toy') snd.play('ball', Math.min(.3, .1 + e.v / 1400));
          else if (f && (f.cat === 'bed' || f.cat === 'rug' || e.id === 'pouf' || e.id === 'plush' || /sofa|chair/.test(e.id))) snd.play('furn_soft', .3);
          else if (f && /bowl|plant_/.test(e.id)) snd.play('furn_clay', .25);
          else snd.play('furn_wood', .3);
        } else snd.play('land_soft', Math.min(.25, .08 + e.v / 2200));
      }
      else if (e.type === 'bounce') snd.play(e.pig ? 'bump' : 'ball', .2);
      else if (e.type === 'kick') snd.play('ball', .2);
      else if (e.type === 'use') {
        const p = L.pigs.find(q => q.id === e.who), x = p ? X(p.x) : 0, y = p ? Y(p.d) - p.z - 20 : 0;
        if (e.what === 'eat') snd.play('crunch', .25);
        if (e.what === 'drink') snd.play('drink', .2);
        if (e.what === 'bath') { S.burst(x, y, 'drop', 18); snd.play('splash', .3); }
        if (e.what === 'sleep') { snd.play('hay', .2); snd.play('purr', .2); }
        if (e.what === 'read') snd.play('book', .15);
        if (e.what === 'mirror') hearts(p);
      }
      else if (e.type === 'hide') { S.burst(X(e.x), Y(e.d) - 14, 'dust', 6); snd.play('hay', .2); }
      else if (e.type === 'door') snd.play('door_room', .2); else if (e.type === 'guest') api.toast(D.STAFF[e.who].name + ' drops in to say hello', 'i_heart');
      else out.push(e);
    }
    if (out.length) api.events(out);
    zz += dt; for (const p of L.pigs) if (p.act === 'happy' && p.on != null && !S.still && zz > .3) { const i = L.room.items.find(q => q.u === p.on); if (i && F[i.id].use === 'bath') { zz = 0; S.burst(X(p.x) + (Math.random() - .5) * 30, Y(p.d) - p.z - 8, 'drop', 2); } }
  };

  // ---- touch ----
  const order = i => F[i.id].kind === 'wall' ? -200 + i.d : F[i.id].kind === 'rug' ? -100 + i.d : R.under(L.room, i) ? R.under(L.room, i).d + .2 : i.d;
  const itemAt = (x, y) => { const m = i => F[i.id].kind === 'toy' || F[i.id].kind === 'small' ? 5 : 0; return L.room.items.filter(i => { const [a, b, w, h] = rect(i), q = m(i); return x > a - q && x < a + w + q && y > b - q && y < b + h + q; }).sort((a, b) => order(b) - order(a))[0]; };
  const pigAt = (x, y) => L.pigs.filter(p => !p.hidden && Math.abs(x - X(p.x)) < 24 && y < Y(p.d) - p.z + 5 && y > Y(p.d) - p.z - 34).sort((a, b) => b.d - a.d)[0];
  M.down = (e, x, y) => {
    if (press || !L) return; const w = wishAt(), p = M.edit ? null : pigAt(x, y), i = p ? null : itemAt(x, y);
    press = { id: e.pointerId, x, y, at: [x, y], cam, t: performance.now(), drag: false, trail: [] };
    if (w && Math.abs(x - w[0]) < 17 && y > w[1] - 32 && y < w[1] + 4) press.wish = true; else if (p) press.pig = p; else if (i) press.over = i;
    if (press.over && (M.edit || F[i.id].kind === 'toy')) press.item = i;
    if (press.over && !M.edit) { const q = press; q.long = setTimeout(() => { if (press === q && !q.drag) { q.long = 0; edit(true, i.u); q.item = i; api.snd.play('pop', .3); } }, 480); }
    try { $('#scene').setPointerCapture(e.pointerId); } catch (_) { /* pointer already gone */ }
  };
  function carry() { // the grabbed thing follows the finger
    const [x, y] = press.at, q = press.pig || press.item, f = press.item && F[q.id], fy = y + press.dy;
    if (f && f.kind === 'wall') { q.x = x + cam + press.dx; q.d = clamp(wall() - fy, 6, 80); } else {
      const lift = press.pig ? 16 : f.kind === 'rug' ? 0 : 10, d = (fy + lift - wall()) / deep(), dd = clamp(d, 5, 99);
      q.x = clamp(x + cam + press.dx, 6, R.width(L.room) - 6);
      const b = press.pig ? q : R.body(L, q);
      let snapped = false;
      if (f && f.kind === 'small') {
        const tb = L.room.items.find(i => i !== q && F[i.id].top && Math.abs(q.x - i.x) <= F[i.id].w / 2 + 4 && fy >= Y(i.d) - F[i.id].top - 12 && fy <= Y(i.d) + 4);
        if (tb) {
          q.x = clamp(q.x, tb.x - F[tb.id].w / 2 + 2, tb.x + F[tb.id].w / 2 - 2);
          q.d = clamp(tb.d - 1, 5, 99);
          b.z = F[tb.id].top + 6; b.vz = 0; snapped = true;
        }
      }
      if (!snapped) { q.d = dd; b.z = lift + Math.max(0, (dd - d) * deep()); b.vz = 0; }
    }
    if (press.riders) for (const [r, rx, rd] of press.riders) { r.x = q.x + rx; r.d = q.d + rd; }
    if (press.item && M.edit) { ghost = { id: q.id, x: q.x, d: q.d, u: q.u }; const has = L.room.items.indexOf(q), rest = { size: L.room.size, items: L.room.items.filter((_, n) => n !== has) }; if (!R.settle(rest, ghost)) ghost = null; }
  }
  M.move = (e, x, y) => {
    if (!press || press.id !== e.pointerId) return; press.at = [x, y]; const now = performance.now(); press.trail.push([now, x, y]); while (press.trail.length > 2 && now - press.trail[0][0] > 90) press.trail.shift();
    if (!press.drag) {
      if (Math.hypot(x - press.x, y - press.y) < 4) return; press.drag = true; clearTimeout(press.long);
      const q = press.pig || press.item;
      if (q) { const b = press.pig ? q : R.body(L, q); press.dx = q.x - (press.x + cam); press.dy = (press.item && F[q.id].kind === 'wall' ? wall() - q.d : Y(q.d) - b.z) - press.y; b.held = true; press.from = [q.x, q.d]; if (press.pig) { q.on = null; q.fly = false; q.path = null; q.then = null; q.chase = null; api.snd.play('pig_up', .3); } else if (M.edit) { sel = q.u; barSig = ''; api.snd.play('furn_up', .25); press.riders = R.riders(L.room, q).map(r => [r, r.x - q.x, r.d - q.d]); } }
    }
    if (press.pig || press.item) carry(); else look(press.cam - (x - press.x));
  };
  // How fast the finger moved in the last moment before letting go, in art pixels per second.
  const speed = q => { const t = q.trail, a = t[0], z = t[t.length - 1]; if (t.length < 2 || performance.now() - z[0] > 80) return [0, 0]; const dt = Math.max(.016, (z[0] - a[0]) / 1000); return [(z[1] - a[1]) / dt, (z[2] - a[2]) / dt]; };
  M.up = (e, x, y) => {
    if (!press || press.id !== e.pointerId) return; const q = press, cancel = e.type === 'pointercancel'; clearTimeout(q.long); press = null; ghost = null; const s = api.s;
    if (!q.drag) { if (!cancel) tap(q); return; }
    if (q.pig) { const [vx, vy] = cancel ? [0, 0] : speed(q), spd = Math.hypot(vx, vy); if (spd > 90) { R.toss(L, q.pig, vx, vy * .16, -vy * .9); api.snd.play('throw', Math.min(.35, .15 + spd / 1800)); if (spd > 240) api.snd.play('pig_wee', .3); } else R.drop(L, q.pig, L.late); return; }
    if (!q.item) return; const i = q.item, b = R.body(L, i), f = F[i.id]; b.held = false; b.vz = 0;
    if (!M.edit) { // throw
      const [vx, vy] = speed(q);
      b.vx = clamp(vx, -420, 420); b.vd = clamp(vy * .16, -45, 45); b.vz = clamp(-vy * .6, 0, 260) + 40; L.thrown = true; const p = L.pigs.find(o => o.id === L.id) || L.pigs[0]; if (p && p.on == null && !p.path) { p.act = 'pop'; p.left = .35; } if (p) R.chase(p, i.u, 8); if (p && p.on != null) p.left = Math.min(p.left, .3); return;
    }
    const to = { id: i.id, x: i.x, d: i.d }, rest = { size: L.room.size, items: L.room.items.filter(o => o !== i) };
    if (R.settle(rest, to)) { i.x = to.x; i.d = to.d; } else { [i.x, i.d] = q.from; api.toast('There is no space for it'); }
    for (const [r, rx, rd] of q.riders || []) { r.x = i.x + rx; r.d = i.d + rd; }
    if (f.kind === 'rug') b.z = 0; if (f.kind === 'wall') { b.z = 0; b.hit = 0; api.snd.play('wall_hang', .3); } if (f.kind === 'floor') R.nudge(L); api.save();
  };
  function tap(q) {
    const s = api.s, me = L.pigs.find(p => p.id === L.id && !p.guest);
    if (q.wish) return wish(s);
    if (M.edit) { sel = q.over ? q.over.u : null; barSig = ''; if (q.over) api.snd.play('pop', .15); return; }
    if (q.pig) { api.snd.pig(q.pig.id, 'hello', .3); hearts(q.pig); if (!q.pig.path) { if (q.pig.on == null) q.pig.act = 'happy'; q.pig.left = Math.max(1.6, q.pig.on == null ? 0 : q.pig.left); } api.pet(q.pig.id); if (window.WALKERS.onPet) window.WALKERS.onPet(q.pig.id); return; }
    const i = q.over;
    if (!i) { if (q.y < wall()) { if (Math.abs(q.x - X(28)) < 20 && q.y > wall() - 58) api.goTo('bistro'); return; } if (me) { const t = R.free(L, q.x + cam, clamp((q.y - wall()) / deep(), 6, 98)); R.walk(L, me, t[0], t[1]); S.burst(X(t[0]), Y(t[1]), 'dust', 4); } return; }
    const f = F[i.id], b = R.body(L, i);
    if (f.kind === 'toy') { b.vz = 170; b.vx = (Math.random() - .5) * 120; L.thrown = true; if (me) { R.chase(me, i.u, 8); me.left = Math.min(me.left, .3); } api.snd.play('ball', .25); return; }
    if (f.light && f.use !== 'music') { i.l = i.l ? 0 : 1; api.snd.play(i.l ? 'ui_switch_off' : 'ui_switch_on', .25); api.save(); if (f.use === 'warm' && !i.l && me) R.use(L, me, i); return; }
    if (i.id === 'frame_big') { const done = Object.keys(s.art).filter(k => s.art[k].done); if (!done.length) return api.coloring(); i.a = done[(done.indexOf(i.a || s.framed) + 1) % done.length]; api.snd.play('pop', .2); api.save(); return; }
    b.hit = .16; if (f.use && me) { if (!R.use(L, me, i)) api.toast('The way to it is blocked. Move the furniture a little.'); else S.burst(X(i.x), rect(i)[1] + 6, 'spark', 5); } else api.snd.play('pop', .15);
    if (f.use === 'music') api.music(i.id.replace('_on', ''));
  }
  function wish(s) {
    const w = s.wish[L.id], n = D.STAFF[L.id].name; if (!w) return;
    if (w.k === 'snack') { const ev = []; if (C.feedPig(s, L.id, w.v, ev)) { M.react(L.id, 'eat'); api.snd.play('crunch', .35); api.snd.pig(L.id, 'happy', .3); api.events(ev); } else api.toast(`${n} would like ${D.CROPS[w.v].name.toLowerCase()}. Harvest some in the garden.`, 'i_' + w.v); }
    if (w.k === 'pet') api.toast(`${n} would like to be petted. Tap ${n}.`, 'i_heart');
    if (w.k === 'play') api.toast(`${n} wants to play. Throw the ball.`);
    if (w.k === 'use') { const i = L.room.items.find(q => q.id === w.v); if (i) { const me = L.pigs.find(p => p.id === L.id && !p.guest); if (me && !R.use(L, me, i)) api.toast('The way to it is blocked. Move the furniture a little.'); } else api.toast(`${n} misses this: ${F[w.v].name}`); }
    if (w.k === 'have') { api.toast(`${n} dreams of this: ${F[w.v].name}`, 'i_heart'); api.shop(F[w.v].cat); }
  }

  // ---- decorating ----
  function edit(on, u) { M.edit = on; sel = u || null; barSig = ''; if (!on) { ghost = null; api.save(); } }
  M.put = f => {
    const s = api.s, w = F[f].kind === 'wall', ev = [], o = C.place(s, M.id, f, cam + S.W / 2, w ? 44 : 62, ev); edit(true, o && o.u);
    if (!o) return api.toast('There is no space. It waits in the storage.', 'i_basket');
    const b = R.body(L, o); if (!w && F[f].kind !== 'rug') b.z = 110; else api.snd.play('pop', .3); if (F[f].kind === 'floor') R.nudge(L); if (ev.length) api.events(ev); if (o.x < cam + 20 || o.x > cam + S.W - 20) look(o.x - S.W / 2); api.save();
  };
  let barSig = '', wasEdit = false;
  const fit = f => { const a = A[f === 'window' ? 'window_sun_day' : f], w = a[2] / (F[f].n || 1); return `<span class="fit">${api.ic(f === 'window' ? 'window_sun_day' : f, Math.max(.5, Math.min(1.5, Math.floor(Math.min(56 / w, 36 / a[3]) * 4) / 4)), F[f].n)}</span>`; };
  M.sig = s => S.place === 'room' && L ? [M.id, M.edit, sel, JSON.stringify(s.box), C.team(s).length, C.atDoor(s), C.cosy(s, M.id).n, Object.keys(s.wish).join('')].join() : '';
  M.hud = s => {
    if (S.place !== 'room' || !L) return; const c = C.cosy(s, M.id), n = D.STAFF[M.id].name;
    $('#plate').innerHTML = `${n}'s room <span>${api.stars(c.lv)}</span><small>${c.next ? c.n + '/' + c.next : c.n}</small>`; $('#plate').hidden = M.edit;
    const sig = M.sig(s); if (sig === barSig) return; barSig = sig; const box = $('#roombar'), x = box.scrollLeft, flipped = M.edit !== wasEdit; wasEdit = M.edit; const o = M.edit && L.room.items.find(i => i.u === sel);
    if (!M.edit) box.innerHTML = Object.keys(D.STAFF).map(id => C.team(s).includes(id) ? `<button data-r="go:${id}" class="${id === M.id ? 'on' : ''} ${s.wish[id] && id !== M.id ? 'dot' : ''}" aria-label="Room of ${D.STAFF[id].name}">${api.pigEl(id, 'front')}<span>${D.STAFF[id].name}</span></button>` : `<button class="off" data-r="no:${id}" aria-label="${D.STAFF[id].name} has not moved in yet">${api.ic(C.atDoor(s) === id ? 'i_heart' : 'i_padlock', 1.5)}<span>${D.STAFF[id].name}</span>${D.ARRIVALS[id] && C.waitFor(s, id, Date.now()) ? `<small>${C.countdown(C.waitFor(s, id, Date.now())).split(' ')[0]}</small>` : ''}</button>`).join('') + (away() ? `<button data-r="bring" class="go">${api.ic('i_heart', 1.5)}<span>Bring</span></button>` : '') + `<button data-r="edit" class="go">${api.ic('i_brush', 2)}<span>Decorate</span></button>`;
    else box.innerHTML = `<button data-r="done" class="done">${api.ic('i_check', 2)}<span>Done</span></button>` + (o ? `<button class="tool" data-r="turn">${api.ic('i_replay', 1.5)}<span>Turn</span></button><button class="tool" data-r="away">${api.ic('i_basket', 1.5)}<span>Put away</span></button>` + (F[o.id].own ? '' : `<button class="tool" data-r="sell">${api.ic('i_clover', 1.5)}<span>Sell +${C.sellPrice(o.id)}</span></button>`) : `<button class="go" style="margin:0" data-r="shop">${api.ic('i_shop', 1.5)}<span>Shop</span></button>` + (Object.keys(s.box).map(f => `<button class="item" data-r="put:${f}" aria-label="Place ${F[f].name}">${fit(f)}<sup>${s.box[f]}</sup></button>`).join('') || '<p>Drag things to move them. Tap one for more.</p>'));
    box.scrollLeft = flipped ? 0 : x; box.querySelectorAll('canvas.pig').forEach(q => S.pigCanvas(q.dataset.pig, q, 'front'));
  };
  $('#roombar').addEventListener('click', e => {
    const b = e.target.closest('[data-r]'); if (!b) return; const s = api.s, [a, v] = b.dataset.r.split(':'); api.snd.unlock(); api.snd.play('pop', .2);
    if (a === 'go') { if (v === M.id) return api.visit(v); M.id = v; M.enter(); }
    if (a === 'no') api.arrivals();
    if (a === 'bring') { window.DESKTOP.assign(M.id, 'room'); api.toast(D.STAFF[M.id].name + ' came to the room', 'i_heart'); M.enter(); }
    if (a === 'edit') edit(true); if (a === 'done') edit(false); if (a === 'shop') api.shop(); if (a === 'put') M.put(v);
    const o = L.room.items.find(i => i.u === sel); if (!o) return;
    if (a === 'turn') { o.f = o.f ? 0 : 1; api.save(); }
    if (a === 'away' || a === 'sell') { const f = o.id; C.takeAway(s, M.id, o.u); if (a === 'sell') { const c = C.sellFurniture(s, f); api.toast(`Sold for ${c}`, 'i_clover'); api.snd.play('coin', .35); } sel = null; barSig = ''; api.save(); }
  });
  $('#plate').addEventListener('click', () => api.visit(M.id));
  Object.defineProperty(M, 'live', { get: () => L });
  window.ROOMS = M;
})();
