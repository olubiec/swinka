// Rules, physics and pig behaviour of the rooms. No DOM here: tools/qa/rooms-test.js runs this file in node.
// Room space: x in art pixels, d = depth (0 at the wall, 100 at the front), z = height in art pixels.
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined', D = node ? require('./furniture.js') : root.DATA, C = node ? require('./core.js') : root.CORE;
  const F = D.FURNITURE, keys = Object.keys, R = {}, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const isObj = v => v && typeof v === 'object' && !Array.isArray(v), num = (v, d) => typeof v === 'number' && isFinite(v) ? v : d;

  // ---- what is in a room ----
  R.width = room => D.ROOM.width[room.size - 1];
  const make = (s, id) => { const t = D.THEMES[id], r = { size: 1, wallpaper: t.wallpaper, floor: t.floor, items: [] }; for (const [f, x, d] of t.items) r.items.push({ u: s.uid++, id: f, x, d }); return r; };
  C.room = (s, id) => { if (!C.team(s).includes(id)) return null; return s.rooms[id] || (s.rooms[id] = make(s, id)); };
  C.newRooms = s => { s.uid = 1; s.rooms = {}; s.box = {}; s.skins = {}; s.wish = {}; C.room(s, 'kuki'); };
  C.loadRooms = (s, raw) => {
    if (!isObj(raw.rooms)) return;
    s.uid = 1; s.rooms = {};
    if (isObj(raw.box)) for (const k of keys(raw.box)) if (F[k]) s.box[k] = Math.floor(clamp(num(raw.box[k], 0), 0, 99));
    if (isObj(raw.skins)) for (const g of keys(D.SKINS)) for (const k of keys(D.SKINS[g])) if (raw.skins[k]) s.skins[k] = 1;
    for (const id of C.team(s)) {
      const q = raw.rooms[id]; if (!isObj(q)) { C.room(s, id); continue; }
      const r = s.rooms[id] = { size: clamp(Math.floor(num(q.size, 1)), 1, D.ROOM.width.length), wallpaper: D.THEMES[id].wallpaper, floor: D.THEMES[id].floor, items: [] };
      for (const g of keys(D.SKINS)) if (C.hasSkin(s, id, g, q[g])) r[g] = q[g];
      for (const i of Array.isArray(q.items) ? q.items.slice(0, D.ROOM.max) : []) {
        if (!isObj(i) || !F[i.id]) continue;
        const o = { u: s.uid++, id: i.id, x: num(i.x, 120), d: num(i.d, 60) }; if (i.l) o.l = 1; if (i.f) o.f = 1; if (typeof i.a === 'string') o.a = i.a.slice(0, 40);
        R.settle(r, o); r.items.push(o);
      }
    }
    if (isObj(raw.wish)) for (const id of C.team(s)) { const w = raw.wish[id]; if (isObj(w) && typeof w.k === 'string' && validWish(w)) s.wish[id] = { k: w.k, v: String(w.v || '') }; }
  };
  const validWish = w => w.k === 'pet' || w.k === 'play' || w.k === 'snack' && !!D.CROPS[w.v] || (w.k === 'have' || w.k === 'use') && !!F[w.v];
  C.hasSkin = (s, id, group, skin) => !!(D.SKINS[group] && D.SKINS[group][skin]) && (D.THEMES[id][group] === skin || !!s.skins[skin]);

  // Cosiness: the second copy of a thing counts half, further ones nothing.
  C.cosy = (s, id) => {
    const r = C.room(s, id); if (!r) return { n: 0, lv: 0, next: D.ROOM.cosy[0] };
    const c = {}; let n = D.SKINS.wallpaper[r.wallpaper][2] + D.SKINS.floor[r.floor][2] + (r.size - 1) * 3;
    for (const i of r.items) { c[i.id] = (c[i.id] || 0) + 1; n += c[i.id] === 1 ? F[i.id].cosy : c[i.id] === 2 ? F[i.id].cosy / 2 : 0; }
    n = Math.floor(n); const lv = D.ROOM.cosy.filter(x => n >= x).length; return { n, lv, next: D.ROOM.cosy[lv] || null };
  };
  C.boost = (s, id) => 1 + C.cosy(s, id).lv * D.ROOM.work;

  // ---- shop, storage, wallpaper ----
  const stat = (s, k) => { s.stats[k] = (s.stats[k] || 0) + 1; };
  C.canBuy = (s, f) => !!F[f] && !F[f].own && s.level >= F[f].level && s.coins >= F[f].price && (s.box[f] || 0) < 99;
  C.buyFurniture = (s, f) => { if (!C.canBuy(s, f)) return false; s.coins -= F[f].price; s.box[f] = (s.box[f] || 0) + 1; stat(s, 'furnBought'); return true; };
  C.sellPrice = f => Math.floor(F[f].price / 2);
  C.sellFurniture = (s, f) => { if (!(s.box[f] > 0) || F[f].own) return 0; if (!--s.box[f]) delete s.box[f]; const c = C.sellPrice(f); s.coins += c; return c; };
  C.place = (s, id, f, x, d, ev) => {
    const r = C.room(s, id); if (!r || !(s.box[f] > 0) || r.items.length >= D.ROOM.max) return null;
    const o = { u: s.uid++, id: f, x, d }; if (!R.settle(r, o)) return null;
    if (!--s.box[f]) delete s.box[f]; r.items.push(o); C.cosyGoal(s, id); C.grant(s, id, 'have', f, ev); return o;
  };
  C.takeAway = (s, id, u) => { const r = C.room(s, id), i = r ? r.items.findIndex(o => o.u === u) : -1; if (i < 0) return false; const f = r.items[i].id; r.items.splice(i, 1); s.box[f] = (s.box[f] || 0) + 1; return true; };
  C.setSkin = (s, id, group, skin) => {
    const r = C.room(s, id), k = D.SKINS[group] && D.SKINS[group][skin]; if (!r || !k) return false;
    if (!C.hasSkin(s, id, group, skin)) { if (s.coins < k[1]) return false; s.coins -= k[1]; s.skins[skin] = 1; stat(s, 'furnBought'); }
    r[group] = skin; C.cosyGoal(s, id); return true;
  };
  C.growRoom = (s, id) => { const r = C.room(s, id), c = r && D.ROOM.grow[r.size - 1]; if (!c || s.coins < c) return false; s.coins -= c; r.size++; C.cosyGoal(s, id); return true; };
  C.cosyGoal = (s, id) => { s.stats.cosy = Math.max(s.stats.cosy || 0, C.cosy(s, id).lv); };

  // ---- places for furniture ----
  const solid = f => f.kind === 'floor';
  function clash(room, o, x, d) {
    const f = F[o.id];
    if (f.kind === 'rug' || f.kind === 'toy') return false;
    if (f.kind === 'wall' && x - f.w / 2 < 50) return true;                 // the door
    return room.items.some(i => {
      if (i === o) return false; const q = F[i.id];
      if (f.kind === 'wall') return q.kind === 'wall' && Math.abs(i.x - x) < (q.w + f.w) / 2 + 1 && d < i.d + q.hh + 1 && i.d < d + f.hh + 1;
      if (f.kind === 'small') return q.kind === 'small' ? Math.abs(i.x - x) < (q.w + f.w) / 2 && Math.abs(i.d - d) < 4 : solid(q) && !q.top && Math.abs(i.x - x) < (q.w + f.w) / 2 && d > i.d - q.dp && d < i.d + 2;
      return solid(q) && Math.abs(i.x - x) < (q.w + f.w) / 2 && d - f.dp < i.d && i.d - q.dp < d;
    });
  }
  const limits = (room, f) => f.kind === 'wall' ? [f.w / 2 + 2, R.width(room) - f.w / 2 - 2, f.low ? 6 : 28, f.low ? 14 : Math.min(74, 96 - f.hh)] : [f.w / 2 + 3, R.width(room) - f.w / 2 - 3, (f.dp || 4) + 3, 99];
  // Moves the thing to the nearest place where it fits. False when the room is full.
  R.settle = (room, o) => {
    const f = F[o.id], [x0, x1, d0, d1] = limits(room, f), x = clamp(o.x, x0, x1), d = clamp(o.d, d0, d1); let best = null, far = 1e9;
    if (!clash(room, o, x, d)) { o.x = x; o.d = d; return true; }
    for (let i = x0; i <= x1; i += 3) for (let j = d0; j <= d1; j += 2) { const q = Math.hypot(i - x, (j - d) * 1.9); if (q < far && !clash(room, o, i, j)) { far = q; best = [i, j]; } }
    if (!best) return false; o.x = best[0]; o.d = best[1]; return true;
  };
  R.under = (room, o) => { // the table below a small thing
    const f = F[o.id]; if (f.kind !== 'small') return null;
    return room.items.find(i => F[i.id].top && Math.abs(i.x - o.x) <= F[i.id].w / 2 && o.d <= i.d + 1 && o.d >= i.d - F[i.id].dp - 1) || null;
  };
  R.riders = (room, o) => F[o.id].top ? room.items.filter(i => i !== o && R.under(room, i) === o) : [];

  // ---- wishes ----
  C.addBond = (s, id, n, ev) => {
    const h = v => D.FRIEND_STEPS.filter(x => v >= x).length, a = h(s.bond[id] || 0); s.bond[id] = (s.bond[id] || 0) + n;
    for (let k = a; k < h(s.bond[id]); k++) { const f = D.ROOM.friendGift[k]; s.box[f] = (s.box[f] || 0) + 1; ev && ev.push({ type: 'bond', who: id, hearts: k + 1, item: f }); }
  };
  C.makeWish = (s, id) => {
    const r = C.room(s, id), w = [['pet', '']], pick = a => a[Math.floor(C.rnd() * a.length)], veg = pick(C.crops(s));
    w.push(['snack', veg], ['snack', veg]);
    if (r.items.some(i => F[i.id].kind === 'toy')) w.push(['play', '']);
    const use = r.items.filter(i => ['sleep', 'bath', 'hop', 'hide'].includes(F[i.id].use)); if (use.length) w.push(['use', pick(use).id]);
    const shop = keys(F).filter(f => !F[f].own && F[f].level <= s.level && F[f].price <= Math.max(60, s.coins * 1.2) && !r.items.some(i => i.id === f)); if (shop.length) w.push(['have', pick(shop)]);
    const [k, v] = pick(w); s.wish[id] = { k, v };
  };
  // Called whenever something nice happens to a pig. Pays when it was the wish.
  C.grant = (s, id, k, v, ev) => {
    const w = s.wish[id]; if (!w || w.k !== k || w.v !== (v || '')) return 0;
    const coins = 8 + 2 * s.level + (k === 'have' ? Math.round(F[v].price * .1) : 0); delete s.wish[id]; (s.wishT = s.wishT || {})[id] = 0; s.coins += coins; stat(s, 'wishes'); C.addBond(s, id, 3, ev);
    ev && ev.push({ type: 'wish', who: id, coins }); return coins;
  };
  C.stepRooms = (s, dt) => { s.wishT = s.wishT || {}; for (const id of C.team(s)) { if (s.wish[id]) continue; s.wishT[id] = (s.wishT[id] || 0) + dt; if (s.wishT[id] >= D.ROOM.wishEvery) C.makeWish(s, id); } };

  // ---- the live room: physics and pigs, never saved ----
  const G = 620, PIG = 12, T = D.TOSS, rnd = (a, b) => a + C.rnd() * (b - a);
  R.live = (s, id) => { const room = C.room(s, id); return { id, room, body: {}, late: [], guests: 20, pigs: [mkPig(id, R.width(room) / 2 - 20, 86)] }; };
  const mkPig = (id, x, d) => ({ id, x, d, z: 0, vz: 0, dir: 1, act: 'idle', left: 1.5, path: null, on: null, then: null, hidden: false, held: false });
  const body = (L, o) => L.body[o.u] || (L.body[o.u] = { z: 0, vz: 0, vx: 0, vd: 0, a: 0, held: false });
  R.body = body;
  const inside = (i, x, d, m) => { const f = F[i.id]; return solid(f) && Math.abs(x - i.x) < f.w / 2 + m && d > i.d - f.dp - 1 && d < i.d + 2; };
  const blocked = (L, x, d) => x < PIG || x > R.width(L.room) - PIG || d < 5 || d > 100 || L.room.items.some(i => inside(i, x, d, PIG) && !body(L, i).held);
  R.blocked = blocked;
  // Shortest way around the furniture on a coarse grid.
  const CX = 8, CD = 4;
  R.path = (L, x, d, tx, td) => {
    const w = Math.ceil(R.width(L.room) / CX), h = Math.floor(100 / CD) + 1, at = (i, j) => j * w + i, a = [clamp(Math.round(x / CX), 0, w - 1), clamp(Math.round(d / CD), 0, h - 1)], b = [clamp(Math.round(tx / CX), 0, w - 1), clamp(Math.round(td / CD), 0, h - 1)];
    const from = new Int32Array(w * h).fill(-1), q = [a]; from[at(...a)] = at(...a);
    for (let k = 0; k < q.length; k++) {
      const [i, j] = q[k]; if (i === b[0] && j === b[1]) break;
      for (const [p, r] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const m = i + p, n = j + r; if (m < 0 || n < 0 || m >= w || n >= h || from[at(m, n)] >= 0) continue; if (blocked(L, m * CX, n * CD) && !(m === b[0] && n === b[1]) && !(blocked(L, i * CX, j * CD) && k < 60)) continue; from[at(m, n)] = at(i, j); q.push([m, n]); }
    }
    if (from[at(...b)] < 0) return null;
    const out = [[tx, td]]; let c = from[at(...b)]; while (c !== at(...a)) { out.unshift([c % w * CX, Math.floor(c / w) * CD]); c = from[c]; }
    // cut the corners: keep a point only when the straight line hits something
    const clear = (p, r) => { const n = Math.ceil(Math.hypot(r[0] - p[0], r[1] - p[1]) / 3); for (let k = 1; k < n; k++) if (blocked(L, p[0] + (r[0] - p[0]) * k / n, p[1] + (r[1] - p[1]) * k / n)) return false; return true; };
    const way = []; let p = [x, d], k = 0; while (k < out.length) { let m = out.length - 1; while (m > k && !clear(p, out[m])) m--; way.push(out[m]); p = out[m]; k = m + 1; }
    return way;
  };
  // Where a pig stands to use a thing: [x, d, looks to the right]
  R.spot = (L, i) => {
    const f = F[i.id], half = (f.kind === 'floor' ? f.w / 2 : 6) + PIG + 5, front = [i.x, i.d + 4, true], more = [[i.x - f.w / 3, i.d + 4, true], [i.x + f.w / 3, i.d + 4, false], [i.x, i.d - (f.dp || 0) - 3, true]], sides = f.kind === 'wall' ? [[i.x - 20, 8, true], [i.x + 20, 8, false], [i.x, 14, true]] : [[i.x - half, i.d - 1, true], [i.x + half, i.d - 1, false]];
    return (f.seat != null || f.use === 'hide' ? [front, ...sides] : f.kind === 'wall' ? sides : [...sides, front]).concat(more).find(p => !blocked(L, p[0], p[1])) || null;
  };
  const DO = { sleep: ['sleep', 9], sit: ['idle', 6], eat: ['eat', 4], hide: ['idle', 5], hop: ['hop', 4.5], bath: ['happy', 6], read: ['idle', 5], look: ['idle', 3], music: ['happy', 5], mirror: ['front', 3.5], drink: ['eat', 3], warm: ['sleep', 7] };
  const act = (p, a, t) => { p.act = a; p.left = t; };
  R.walk = (L, p, x, d, then) => { const w = R.path(L, p.x, p.d, clamp(x, PIG, R.width(L.room) - PIG), clamp(d, 6, 99)); if (!w) return false; off(p); p.path = w; p.act = 'walk'; p.then = then || null; return true; };
  const off = p => { if (p.on != null) { p.on = null; p.vz = 90; p.hidden = false; } p.hidden = false; };
  R.use = (L, p, i) => { const t = R.spot(L, i); return !!t && R.walk(L, p, t[0], t[1], { u: i.u, dir: t[2] ? 1 : -1 }); };
  // Starts the use of a thing the pig stands at (or was dropped on).
  R.begin = (L, p, i, ev) => {
    const f = F[i.id], a = DO[f.use]; if (!a) return; act(p, a[0], a[1]); p.path = null; p.then = null;
    if (f.seat != null) { p.on = i.u; p.x = i.x; p.d = i.d; p.vz = Math.max(p.vz, 150); ev.push({ type: 'hop' }); }
    if (f.use === 'hide') { p.on = i.u; p.hidden = true; p.x = i.x; p.d = i.d; ev.push({ type: 'hide', x: i.x, d: i.d }); }
    ev.push({ type: 'use', who: p.id, item: i.id, u: i.u, what: f.use });
  };
  // The nearest free place on the floor.
  R.free = (L, x, d) => { let best = null, far = 1e9; if (!blocked(L, x, d)) return [x, d]; for (let i = PIG; i <= R.width(L.room) - PIG; i += 4) for (let j = 6; j < 99; j += 3) { const q = Math.hypot(i - x, (j - d) * 1.9); if (q < far && !blocked(L, i, j)) { far = q; best = [i, j]; } } return best || [x, d]; };
  // The height of the place on top of a thing: a seat or a table top. Null = nobody can stand there.
  const surface = f => f.seat != null ? f.seat : f.top != null ? f.top : null;
  R.surface = surface;
  const over = (i, x, d) => { const f = F[i.id]; return Math.abs(i.x - x) < f.w / 2 + 4 && d > i.d - f.dp - 6 && d < i.d + 7; };
  const taken = (L, i, p) => L.pigs.some(o => o !== p && o.on === i.u) || L.room.items.some(o => o !== i && R.under(L.room, o) === i);
  // The pig comes down on a thing: beds, seats and houses are used, on a table it just stands for a while.
  function perch(L, p, i, ev) {
    const f = F[i.id]; p.vx = p.vd = 0; if (f.seat != null || f.use === 'hide') { const z = p.z; R.begin(L, p, i, ev); p.vz = 0; p.z = Math.max(z, (f.seat || 0) + 1); return; }
    p.on = i.u; p.d = i.d; const m = Math.max(0, f.w / 2 - 8); p.x = clamp(p.x, i.x - m, i.x + m); p.z = Math.max(p.z, f.top + 1); p.vz = 0; act(p, 'idle', rnd(4, 8));
  }
  // Throws a carried pig. Speeds in art pixels per second: along the wall, towards the front, up.
  R.toss = (L, p, vx, vd, vz) => { p.held = false; p.path = null; p.then = null; p.chase = null; p.on = null; p.hidden = false; p.spin = 0; p.fly = true; p.vx = clamp(vx, -T.maxX, T.maxX); p.vd = clamp(vd, -T.maxD, T.maxD); p.vz = clamp(vz, -T.maxZ, T.maxZ); if (Math.abs(vx) > 5) p.dir = vx < 0 ? -1 : 1; act(p, 'pop', 1); };
  // A thrown pig: flies, bounces off walls and furniture, lands on what is below, slides to a stop.
  function fly(L, p, dt, ev) {
    const x0 = p.x, d0 = p.d, z0 = p.z, w = R.width(L.room), knock = v => { if (Math.abs(v) > 60) ev.push({ type: 'bounce', v: Math.abs(v), pig: 1 }); };
    p.vz -= G * dt; p.z += p.vz * dt; p.x += p.vx * dt; p.d += p.vd * dt;
    if (p.x < PIG || p.x > w - PIG) { const e = p.x < PIG ? PIG : w - PIG; p.x = clamp(e - (p.x - e) * T.wall, PIG, w - PIG); knock(p.vx); p.vx *= -T.wall; }
    if (p.d < 6 || p.d > 99) { p.d = clamp(p.d, 6, 99); p.vd *= -T.wall; }
    if (p.vz < 0) { const i = L.room.items.find(q => { const h = surface(F[q.id]); return h != null && solid(F[q.id]) && z0 >= h && p.z <= h && over(q, p.x, p.d) && !body(L, q).held && !taken(L, q, p); }); if (i) { const v = -p.vz; p.fly = false; p.z = surface(F[i.id]); ev.push({ type: 'land', x: p.x, d: p.d, v, z: p.z, pig: 1 }); perch(L, p, i, ev); return; } }
    for (const q of L.room.items) { // the side of a thing
      const f = F[q.id], h = surface(f), m = PIG - 4; if (p.z >= (h == null ? f.h : h) - 1 || !inside(q, p.x, p.d, m) || inside(q, x0, d0, m) || body(L, q).held) continue;
      if (!inside(q, x0, p.d, m)) { p.x = x0; knock(p.vx); p.vx *= -T.wall; } else { p.d = d0; p.vd *= -T.wall; }
    }
    if (p.z > 0) return;
    const v = -p.vz; p.z = 0; if (v > 30) ev.push({ type: 'land', x: p.x, d: p.d, v, pig: 1 });
    const home = v > 30 && L.room.items.find(q => F[q.id].use === 'hide' && over(q, p.x, p.d) && !taken(L, q, p)); if (home) { p.fly = false; perch(L, p, home, ev); return; }
    p.hard = Math.max(p.hard || 0, v); p.vz = v > T.hop ? v * T.bounce : 0; const k = Math.exp(-T.slide * dt); p.vx *= v > T.hop ? .6 : k; p.vd *= v > T.hop ? .6 : k;
    if (p.vz || Math.hypot(p.vx, p.vd) > 14) return;
    p.fly = false; p.vx = p.vd = 0; [p.x, p.d] = R.free(L, p.x, p.d); if (p.hard > T.hard) act(p, 'front', 1.8); else act(p, 'happy', 1.2); p.hard = 0; // a hard landing makes it look around, a soft one is fun
  }
  // Lets go of a carried pig: it falls onto the seat or the table below, or onto the floor.
  R.drop = (L, p, ev) => {
    p.held = false; p.vz = 0; p.path = null; p.then = null; p.on = null; p.fly = false; act(p, 'idle', 1);
    const i = L.room.items.find(q => solid(F[q.id]) && (surface(F[q.id]) != null || F[q.id].use === 'hide') && over(q, p.x, p.d) && !taken(L, q, p)); if (i) { perch(L, p, i, ev); return; }
    [p.x, p.d] = R.free(L, p.x, p.d);
  };
  // After furniture moved: pigs under it step aside.
  R.nudge = L => { for (const p of L.pigs) { if (p.held || p.fly) continue; p.path = null; p.then = null; if (p.on == null) { if (p.act === 'walk') act(p, 'idle', .6); [p.x, p.d] = R.free(L, p.x, p.d); } } };
  const PLAN = ['walk', 'walk', 'use', 'use', 'use', 'toy', 'idle', 'happy', 'pop', 'front'];
  function think(L, p) {
    if (p.guest && L.guestLeft <= 0) { if (R.walk(L, p, 28, 8, { out: 1 })) return; }
    if (p.chase && L.room.items.some(i => i.u === p.chase)) { const b = L.room.items.find(i => i.u === p.chase); if (p.tries-- > 0 && R.walk(L, p, b.x, b.d, { kick: b.u })) return; }
    p.chase = null;
    const k = PLAN[Math.floor(C.rnd() * PLAN.length)];
    if (k === 'use') { const l = L.room.items.filter(i => F[i.id].use && !(i.l && F[i.id].use === 'warm') && !L.pigs.some(q => q.on === i.u)); if (l.length && R.use(L, p, l[Math.floor(C.rnd() * l.length)])) return; }
    if (k === 'toy') { const l = L.room.items.filter(i => F[i.id].kind === 'toy'); if (l.length) { R.chase(p, l[Math.floor(C.rnd() * l.length)].u, 3); p.left = 0; return; } }
    if (k === 'walk') for (let n = 0; n < 6; n++) { const x = rnd(20, R.width(L.room) - 20), d = rnd(12, 98); if (!blocked(L, x, d) && R.walk(L, p, x, d)) return; }
    act(p, ['happy', 'pop', 'front'].includes(k) ? k : 'idle', rnd(1.2, 3));
  }
  R.chase = (p, u, tries) => { p.chase = u; p.tries = tries; };
  function stepPig(L, p, dt, ev) {
    if (p.held) { p.vz = 0; return; } if (p.fly) { fly(L, p, dt, ev); return; }
    const seat = p.on == null ? null : L.room.items.find(i => i.u === p.on); if (p.on != null && (!seat || body(L, seat).held)) { off(p); p.vz = 0; act(p, 'pop', .6); }
    const base = p.on != null && seat ? surface(F[seat.id]) || 0 : 0;
    if (p.z > base || p.vz > 0) {
      p.vz -= G * dt; p.z += p.vz * dt;
      if (p.z <= base && p.vz <= 0) { const v = -p.vz; p.z = base; p.vz = 0; ev.push({ type: 'land', x: p.x, d: p.d, v, pig: 1 }); if (p.act === 'hop' && p.left > 0) p.vz = 215; }
    } else p.z = base;
    if (p.path) {
      const [x, d] = p.path[0], dx = x - p.x, dd = (d - p.d) * 1.9, l = Math.hypot(dx, dd), v = (p.chase ? 74 : 40) * dt;
      if (Math.abs(dx) > 1) p.dir = dx < 0 ? -1 : 1;
      if (l <= v) { p.x = x; p.d = d; p.path.shift(); } else { p.x += dx / l * v; p.d += dd / l * v / 1.9; }
      const b = p.then && p.then.kick && L.room.items.find(i => i.u === p.then.kick);
      if (b && Math.abs(b.x - p.x) < 24 && Math.abs(b.d - p.d) < 7) { kick(L, p, b, ev); return; }
      if (!p.path.length) {
        const t = p.then; p.path = null; p.then = null; act(p, 'idle', rnd(.6, 2)); if (!t) return;
        if (t.out) { L.pigs = L.pigs.filter(q => q !== p); L.guests = rnd(25, 50); ev.push({ type: 'door' }); return; }
        if (t.dir) p.dir = t.dir; const i = t.u != null && L.room.items.find(q => q.u === t.u); if (i && !L.pigs.some(q => q !== p && q.on === i.u)) R.begin(L, p, i, ev); else if (t.kick) p.left = 0;
      }
      return;
    }
    p.left -= dt; if (p.left <= 0 && p.vz === 0) { if (p.on != null) { const was = seat; off(p); act(p, 'idle', .5); const t = was && R.spot(L, was); if (t) { p.x = clamp(t[0], PIG, R.width(L.room) - PIG); p.d = t[1]; } } else think(L, p); }
  }
  function kick(L, p, b, ev) { const o = body(L, b), way = Math.sign(b.x - p.x) || p.dir; p.dir = way; o.vx = way * rnd(90, 170); o.vd = rnd(-22, 22); o.vz = rnd(90, 170); p.path = null; p.then = null; act(p, 'happy', .7); ev.push({ type: 'kick', who: p.id, x: b.x, d: b.d }); }
  function stepItem(L, i, dt, ev) {
    const f = F[i.id], o = body(L, i); if (f.kind === 'wall' || f.kind === 'rug' && !o.z) { if (o.z) o.z = 0; return; } if (o.held) return;
    const u = f.kind === 'toy' ? L.room.items.find(q => solid(F[q.id]) && surface(F[q.id]) != null && !body(L, q).held && Math.abs(q.x - i.x) < F[q.id].w / 2 && i.d > q.d - F[q.id].dp - 2 && i.d < q.d + 3 && o.z >= surface(F[q.id]) - 1) : R.under(L.room, i), base = u ? (f.kind === 'toy' ? surface(F[u.id]) : F[u.id].top + body(L, u).z) : 0;
    o.on = u ? u.u : null; if (f.kind === 'toy' && u && o.z <= base + .5 && Math.abs(o.vx) < 30) o.vx = (i.x < u.x ? -1 : 1) * 34; // a ball does not stay on a table, it rolls off
    if (o.z > base || o.vz > 0) {
      o.vz -= G * dt; o.z += o.vz * dt;
      if (o.z <= base) { const v = -o.vz; o.z = base; o.vz = v > 60 ? v * (f.kind === 'toy' ? .62 : f.kind === 'small' ? .3 : .2) : 0; if (v > 30) ev.push({ type: 'land', x: i.x, d: i.d, v, item: i.id, z: base }); o.hit = .16; }
    } else o.z = base;
    if (o.hit > 0) o.hit -= dt;
    if (f.kind !== 'toy') return;
    const w = R.width(L.room), ground = o.z <= base + .5, x0 = i.x, d0 = i.d;
    i.x += o.vx * dt; i.d += o.vd * dt; o.a += o.vx * dt / f.r;
    const k = Math.exp(-(ground ? 1.5 : .2) * dt); o.vx *= k; o.vd *= k; if (ground && Math.abs(o.vx) < 4) o.vx = 0; if (ground && Math.abs(o.vd) < 2) o.vd = 0;
    if (i.x < f.r + 2 || i.x > w - f.r - 2) { i.x = clamp(i.x, f.r + 2, w - f.r - 2); if (Math.abs(o.vx) > 40) ev.push({ type: 'bounce', v: Math.abs(o.vx) }); o.vx *= -.7; }
    if (i.d < 5 || i.d > 99) { i.d = clamp(i.d, 5, 99); o.vd *= -.7; }
    for (const q of L.room.items) if (o.z < (surface(F[q.id]) == null ? F[q.id].h : surface(F[q.id]) - 1) && inside(q, i.x, i.d, f.r - 1) && !body(L, q).held) {
      const m = F[q.id];
      if (!inside(q, x0, i.d, f.r - 1)) { i.x = x0; if (Math.abs(o.vx) > 40) ev.push({ type: 'bounce', v: Math.abs(o.vx) }); o.vx *= -.6; } else if (!inside(q, i.x, d0, f.r - 1)) { i.d = d0; o.vd *= -.6; }
      else { i.x += (Math.sign(i.x - q.x) || 1) * 60 * dt; if (i.x < f.r + 2 || i.x > w - f.r - 2) i.d = q.d + 3 <= 99 ? q.d + 3 : Math.max(5, q.d - m.dp - 2); }
    }
  }
  R.step = (s, L, dt, away) => {
    const ev = L.late.splice(0); let left = Math.min(dt, .1);
    const me = L.pigs.find(p => p.id === L.id && !p.guest); if (away && me) L.pigs = L.pigs.filter(p => p !== me); if (!away && !me) L.pigs.unshift(mkPig(L.id, 30, 10));
    while (left > 1e-6) {
      const h = Math.min(1 / 60, left); left -= h;
      for (const i of L.room.items) stepItem(L, i, h, ev);
      for (const p of L.pigs.slice()) stepPig(L, p, h, ev);
      if (L.pigs.length === 1 && !away) { L.guests -= h; if (L.guests <= 0) { const o = C.team(s).filter(x => x !== L.id && !(L.out || []).includes(x)); L.guests = 30; if (o.length) { const g = mkPig(o[Math.floor(C.rnd() * o.length)], 28, 8); g.guest = true; L.guestLeft = 26; L.pigs.push(g); R.walk(L, g, L.pigs[0].x + 34, L.pigs[0].d, { hello: 1 }); ev.push({ type: 'door' }, { type: 'guest', who: g.id }); } } }
      else L.guestLeft -= h;
    }
    for (const e of ev) if (e.type === 'use') C.grant(s, e.who, 'use', e.item, ev); else if (e.type === 'kick' && L.thrown) { L.thrown = false; C.grant(s, e.who, 'play', '', ev); }
    return ev;
  };
  C.R = R;
  if (node) module.exports = R;
  root.ROOMS_RULES = R;
})(typeof window !== 'undefined' ? window : globalThis);
