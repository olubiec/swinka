// Rules, physics and pig behaviour of the rooms (node tools/qa/rooms-test.js).
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const C = require('../../web/bistro/core.js'), D = require('../../web/bistro/furniture.js'), R = require('../../web/bistro/rooms.js'), F = D.FURNITURE;
let seed = 11; C.rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const T0 = 1e12, atlas = JSON.parse(fs.readFileSync(path.join(__dirname, '../../web/bistro/assets/atlas.js'), 'utf8').split('= ')[1].replace(/;\s*$/, '')).s;
const rich = () => { const s = C.newState(T0); s.since = T0 - 200 * 864e5; s.level = 20; s.coins = 1e6; for (const p of Object.keys(D.STAFF)) assert(C.hire(s, p)); return s; };
const overlap = r => r.items.some(a => r.items.some(b => a !== b && F[a.id].kind === 'floor' && F[b.id].kind === 'floor' && Math.abs(a.x - b.x) < (F[a.id].w + F[b.id].w) / 2 - .01 && a.d - F[a.id].dp < b.d - .01 && b.d - F[b.id].dp < a.d - .01));

for (const f in F) { assert(f === 'window' || atlas[f], 'sprite ' + f); assert(D.FURN_CATS[F[f].cat], f); if (f !== 'window') assert(atlas[f][2] / (F[f].n || 1) >= F[f].w - 2, f + ' is narrower than its footprint'); }
for (const g in D.SKINS) for (const k in D.SKINS[g]) assert(atlas[k], 'skin ' + k);
for (const g of D.ROOM.friendGift) assert(F[g]);
{ // every pig has a room with a theme, nothing overlaps
  const s = rich(); for (const p in D.STAFF) { const r = s.rooms[p]; assert(r, p); assert(!overlap(r), 'theme of ' + p); const was = JSON.stringify(r.items); for (const o of r.items) R.settle(r, o); assert.strictEqual(JSON.stringify(r.items), was, 'theme of ' + p + ' fits'); assert(D.SKINS.wallpaper[r.wallpaper] && D.SKINS.floor[r.floor]); assert(r.items.some(i => F[i.id].own === p), 'own thing of ' + p); }
  assert.strictEqual(C.room(C.newState(T0), 'ned'), null, 'Ned has no room before moving in');
}
{ // buying, placing, putting away, selling
  const s = C.newState(T0); s.coins = 59; assert(!C.buyFurniture(s, 'bed_nest')); assert(!C.buyFurniture(s, 'sig_ned')); s.coins = 1000; assert(!C.buyFurniture(s, 'sofa'), 'level'); s.level = 5;
  assert(C.buyFurniture(s, 'sofa')); assert.strictEqual(s.coins, 760); const o = C.place(s, 'kuki', 'sofa', 172, 34); assert(o && !overlap(s.rooms.kuki), 'moved next to the bed'); assert(!s.box.sofa); assert(!C.place(s, 'kuki', 'sofa', 1, 1));
  assert(C.takeAway(s, 'kuki', o.u)); assert.strictEqual(s.box.sofa, 1); assert.strictEqual(C.sellFurniture(s, 'sofa'), 120); assert.strictEqual(C.sellFurniture(s, 'sofa'), 0);
  assert(C.setSkin(s, 'kuki', 'floor', 'floor_wood')); const c = s.coins; assert(C.setSkin(s, 'kuki', 'floor', 'floor_wood_light')); assert(C.setSkin(s, 'kuki', 'floor', 'floor_wood')); assert.strictEqual(s.coins, c, 'bought once');
  s.coins = 600; assert(C.growRoom(s, 'kuki')); assert(!C.growRoom(s, 'kuki')); assert.strictEqual(R.width(s.rooms.kuki), 330);
  const r = C.load(JSON.parse(JSON.stringify(s)), T0); assert.strictEqual(r.rooms.kuki.items.length, s.rooms.kuki.items.length); assert.deepStrictEqual(r.rooms.kuki.items.map(i => [i.id, i.x, i.d]), s.rooms.kuki.items.map(i => [i.id, i.x, i.d])); assert.strictEqual(r.rooms.kuki.floor, 'floor_wood');
}
{ // old and broken saves
  const old = C.newState(T0); for (const k of ['rooms', 'box', 'skins', 'wish', 'uid']) delete old[k]; old.staff = { kuki: 1, ned: 1 }; old.goal = 7; const s = C.load(old, T0); assert(s.rooms.kuki && C.room(s, 'ned')); assert.strictEqual(D.GOALS[s.goal].text, 'Teach Kuki to garden', 'the goal stays the same');
  for (const rooms of [1, {}, { kuki: 3 }, { kuki: { size: 99, items: [null, { id: 'x' }, { id: 'sofa', x: 'a', d: 1e9 }, { id: 'sofa', x: 100, d: 50 }], floor: 'lava', wallpaper: 'wallpaper_night' } }, { glen: { items: [] } }]) { const q = C.load({ rooms, wish: { kuki: { k: 'have', v: 'nope' }, ned: 3 }, box: { sofa: -3, no: 4 }, bond: { kuki: 4 } }, T0); assert(q.rooms.kuki.items && !overlap(q.rooms.kuki) && D.SKINS.floor[q.rooms.kuki.floor] && q.rooms.kuki.wallpaper === 'wall_pig_kuki' && !q.rooms.glen && !q.wish.kuki); C.tick(q, T0 + 5e3); }
}
{ // cosy rooms make quicker helpers, wishes pay once
  const s = rich(); const a = C.cosy(s, 'kuki').n; for (const f of ['sofa', 'sofa', 'sofa', 'plant_big', 'shelf_tall']) { assert(C.buyFurniture(s, f)); }
  C.growRoom(s, 'kuki'); C.growRoom(s, 'kuki'); const b = C.cosy(s, 'kuki').n; assert(C.place(s, 'kuki', 'sofa', 300, 40)); const c = C.cosy(s, 'kuki').n; assert(C.place(s, 'kuki', 'sofa', 300, 90)); const d = C.cosy(s, 'kuki').n; assert(C.place(s, 'kuki', 'sofa', 380, 90)); assert(b > a && c - b === 7 && d - c <= 4 && d > c && C.cosy(s, 'kuki').n === d); assert(C.boost(s, 'kuki') > 1);
  s.wish.kuki = { k: 'snack', v: 'carrot' }; s.wishT = {}; s.veg.carrot = 3; const m = s.coins, ev = []; assert(C.feedPig(s, 'kuki', 'carrot', ev)); assert(s.coins > m && !s.wish.kuki && ev.some(e => e.type === 'wish')); const n = s.coins; C.feedPig(s, 'kuki', 'carrot', ev); assert.strictEqual(s.coins, n);
  const q = C.newState(T0); let t = T0; for (let i = 0; i < 200; i++) C.tick(q, t += 500); assert(q.wish.kuki, 'a wish comes'); for (let i = 0; i < 300; i++) { C.makeWish(s, 'ned'); assert(C.load(JSON.parse(JSON.stringify(s)), T0).wish.ned, JSON.stringify(s.wish.ned)); }
}
{ // physics: things fall, bounce, stand on tables and fall when the table goes
  const s = rich(), r = s.rooms.racuch, L = R.live(s, 'racuch'); L.pigs = []; const run = t => { const e = []; for (let i = 0; i < t * 60; i++) e.push(...R.step(s, L, 1 / 60, true)); return e; };
  C.buyFurniture(s, 'dresser'); C.buyFurniture(s, 'plush'); const t = C.place(s, 'racuch', 'dresser', 60, 50), p = C.place(s, 'racuch', 'plush', t.x, t.d - 1); R.body(L, p).z = 80; const e = run(2);
  assert.strictEqual(R.body(L, p).z, F.dresser.top); assert(e.filter(x => x.type === 'land').length >= 1); assert.deepStrictEqual(R.riders(r, t), [p]); C.takeAway(s, 'racuch', t.u); run(2); assert.strictEqual(R.body(L, p).z, 0);
  const b = r.items.find(i => i.id === 'ball'), o = R.body(L, b); Object.assign(o, { vx: 380, vz: 200, vd: 30 }); const w = run(8); assert(w.some(x => x.type === 'bounce')); assert(o.vx === 0 && o.z === 0, 'the ball stops'); assert(b.x > 5 && b.x < 235 && b.d >= 5 && b.d <= 99);
}
{ // an hour in every room: pigs use everything, nobody is lost inside the furniture
  const s = rich(), used = {}; for (const f of Object.keys(F).filter(f => !F[f].own)) { s.box[f] = 1; }
  const ids = Object.keys(D.STAFF); ids.forEach(p => { C.growRoom(s, p); C.growRoom(s, p); }); let k = 0; for (const f of Object.keys(s.box)) for (let n = 0; n < 40; n++) if (C.place(s, ids[(k++) % 4], f, C.rnd() * 420, C.rnd() * 100)) break;
  s.box.water = 1; assert(C.place(s, 'racuch', 'water', 120, 10)); // in a crowded room nobody may get to it within the hour
  let guests = 0;
  for (const id of ids) {
    const L = R.live(s, id); assert(!overlap(s.rooms[id])); let still = 0, lx = 0;
    for (let i = 0; i < 12 * 60 * 30; i++) {
      for (const e of R.step(s, L, 1 / 30, false)) { if (e.type === 'use') used[e.what] = 1; if (e.type === 'guest') guests++; }
      const p = L.pigs[0], w = R.width(s.rooms[id]); assert(Number.isFinite(p.x + p.d + p.z) && p.x >= 0 && p.x <= w && p.d >= 0 && p.d <= 104 && p.z >= 0 && p.z < 120, JSON.stringify(p));
      if (Math.abs(p.x - lx) > 5) { lx = p.x; still = 0; } else if (++still > 30 * 75) assert.fail(id + ' is stuck ' + JSON.stringify(p));
      for (const q of s.rooms[id].items) assert(Number.isFinite(q.x + q.d) && q.x >= 0 && q.x <= w);
    }
  }
  for (const u of ['sleep', 'sit', 'eat', 'hide', 'hop', 'bath', 'read', 'look', 'music', 'mirror', 'drink', 'warm']) assert(used[u], 'nobody used: ' + u); assert(guests > 20, 'friends visit');
}
{ // throwing pigs: they bounce, land on tables and seats, and always get back to walking
  const T = D.TOSS, s = rich(), r = C.room(s, 'kuki'); r.items = []; const W = R.width(r), L = R.live(s, 'kuki'), p = L.pigs[0];
  const run = (sec, stop) => { const ev = []; for (let i = 0; i < sec * 60 && !(stop && stop()); i++) ev.push(...R.step(s, L, 1 / 60, false)); return ev; };
  Object.assign(p, { x: W - 40, d: 50, z: 16, held: true }); R.toss(L, p, 9999, 0, 100); assert.strictEqual(p.vx, T.maxX); assert(!p.held); let e = run(6, () => !p.fly);
  assert(!p.fly && p.z === 0 && p.x < W - 12 && e.some(x => x.type === 'bounce') && e.some(x => x.type === 'land'), 'off the wall and down');
  Object.assign(p, { x: W / 2, d: 50, z: 16 }); R.toss(L, p, 0, 0, T.maxZ); run(6, () => !p.fly); assert.strictEqual(p.act, 'front', 'a hard landing: it looks around');
  Object.assign(p, { x: W / 2, d: 50, z: 10 }); R.toss(L, p, 100, 0, 0); run(6, () => !p.fly); assert.strictEqual(p.act, 'happy', 'a soft landing is fun');
  for (const [id, top] of [['table_low', F.table_low.top], ['dresser', F.dresser.top]]) {
    r.items = [{ u: 900, id, x: W / 2, d: 60 }]; Object.assign(p, { x: W / 2, d: 58, z: 90, on: null }); R.toss(L, p, 0, 0, 0); run(3, () => !p.fly); assert.strictEqual(p.on, 900, 'lands on ' + id); run(.5); assert.strictEqual(p.z, top);
    run(30, () => p.on == null); assert(p.on == null, 'gets down from ' + id); run(2); assert.strictEqual(p.z, 0);
    Object.assign(p, { x: W / 2, d: 58, z: 60, held: true, on: null }); R.drop(L, p, []); assert.strictEqual(p.on, 900, 'put down on ' + id);
    Object.assign(p, { x: W / 2 - F[id].w / 2 - 14, d: 58, z: 0, on: null }); R.toss(L, p, 300, 0, 0); run(4, () => !p.fly); assert(p.x < W / 2 - F[id].w / 2, 'does not go through ' + id);
  }
  for (const id of Object.keys(F).filter(f => !F[f].own)) s.box[id] = 1; for (const id of Object.keys(s.box)) for (let n = 0; n < 20; n++) if (C.place(s, 'kuki', id, C.rnd() * W, C.rnd() * 100)) break;
  for (let n = 0; n < 600; n++) {
    Object.assign(p, { x: 12 + C.rnd() * (W - 24), d: 6 + C.rnd() * 93, z: C.rnd() * 60, held: true }); R.toss(L, p, (C.rnd() - .5) * 1500, (C.rnd() - .5) * 300, (C.rnd() - .4) * 900);
    run(12, () => { assert(Number.isFinite(p.x + p.d + p.z) && p.x >= 12 && p.x <= W - 12 && p.d >= 6 && p.d <= 99 && p.z >= 0, JSON.stringify(p)); return !p.fly; }); assert(!p.fly, 'comes to rest ' + JSON.stringify(p));
    assert(p.on != null || p.hidden || !R.blocked(L, p.x, p.d), 'not inside the furniture ' + JSON.stringify(p)); if (n % 20 === 0) run(3);
  }
}
{ // the clock of today survives a reload: no pay for time away, no crops ripe at once
  const now = 1.8e12, s = C.newState(now); s.level = 5; s.coins = 999; C.hire(s, 'kuki'); s.staff.kuki = 1; C.plant(s, 0, 'carrot', now); const q = C.load(JSON.parse(JSON.stringify(s)), now + 1000);
  assert.strictEqual(q.t, now); assert.strictEqual(q.plots[0].start, now); assert(!C.tick(q, now + 1100).some(e => e.type === 'offline'));
}
console.log('rooms-test: PASS');
