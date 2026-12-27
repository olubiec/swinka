// Rules test + progression simulation of web/bistro (node tools/qa/bistro-test.js).
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const C = require('../../web/bistro/core.js'), D = require('../../web/bistro/data.js');
let seed = 7; C.rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const T0 = 1e12;
const atlas = fs.readFileSync(path.join(__dirname, '../../web/bistro/assets/atlas.js'), 'utf8');
const has = n => atlas.includes(`"${n}":[`);

for (const d in D.DISHES) {                                    // every dish can really be made at its level
  const x = D.DISHES[d];
  assert(has('dish_' + d), 'sprite of ' + d); assert((D.STATIONS[x.at].level || 1) <= x.level, d + ' station');
  for (const v in x.need) assert(D.CROPS[v].level <= x.level, `${d} needs ${v} too early`);
}
for (const c in D.CROPS) { assert(has('i_' + c), 'icon ' + c); for (let i = 0; i < 4; i++) assert(has(`crop_${c}_${i}`), `crop ${c} ${i}`); }
for (const g in D.DECOR) for (const i in D.DECOR[g].items) assert(i === 'none' || has(i), 'decor ' + i);
for (const g in D.GUESTS) assert(D.DISHES[D.GUESTS[g].fav], 'favourite of ' + g);

{ // basics
  const s = C.newState(T0);
  assert(!C.cook(s, 'carrot_soup', T0)); assert(C.cook(s, 'garden_salad', T0)); assert.strictEqual(s.veg.carrot, 1);
  assert(!C.cook(s, 'garden_salad', T0), 'one slot'); assert.deepStrictEqual(C.collect(s, 'board', T0 + 1000), []);
  assert.deepStrictEqual(C.collect(s, 'board', T0 + 7000), ['garden_salad']); assert.strictEqual(s.stock.garden_salad, 2);
  assert(C.plant(s, 0, 'carrot', T0)); assert(!C.plant(s, 0, 'carrot', T0)); assert(!C.plant(s, 1, 'kale', T0)); assert(!C.plant(s, 5, 'carrot', T0));
  assert.strictEqual(C.harvest(s, 0, T0 + 3000), null); assert.strictEqual(C.harvest(s, 0, T0 + 9000), 'carrot');
  assert(!C.hire(s, 'kuki')); s.coins = 0; assert(!C.buyPlot(s)); assert(!C.decorate(s, 'rug', 'rug_heart')); assert.strictEqual(s.coins, 0);
}
{ // broken saves never crash and never give locked things
  for (const raw of [null, 5, 'x', [], {}, { coins: -5, level: 'a', plots: 3, stations: [], decor: { rug: 'rug_heart' } }, { coins: NaN, tables: [null, 1], art: { a: 1 }, stations: { pot: { lv: 99, jobs: [{ dish: 'nope' }, { dish: 'garden_salad' }] } } }]) {
    const s = C.load(raw, T0); C.tick(s, T0 + 1000); assert(s.coins >= 0 && s.decor.rug === C.newState(T0).decor.rug && s.stations.pot.jobs.length === 0 && s.stations.pot.lv <= 5);
  }
  const s = C.newState(T0); s.level = 9; s.coins = 5e4; for (const p of ['kuki', 'ned', 'james']) assert(C.hire(s, p)); C.decorate(s, 'rug', 'rug_heart'); C.plant(s, 0, 'carrot', T0);
  const r = C.load(JSON.parse(JSON.stringify(s)), T0); assert.strictEqual(r.coins, s.coins); assert.strictEqual(r.decor.rug, 'rug_heart'); assert.strictEqual(r.plots[0].crop, 'carrot'); assert.strictEqual(r.staff.james, 1);
}
{ // clock moved back, and a night away
  const s = C.newState(T0); C.plant(s, 0, 'carrot', T0); C.tick(s, T0 - 1e7); assert(C.growth(s.plots[0], T0 - 1e7 + 9000) >= 1);
  const n = C.newState(T0); assert.deepStrictEqual(C.tick(n, T0 + 9e6), []);
  n.level = 6; n.coins = 1000; for (const p of ['kuki', 'ned', 'james']) assert(C.hire(n, p)); const c = n.coins; const ev = C.tick(n, T0 + 9e7); assert.strictEqual(ev[0].type, 'offline'); assert(n.coins > c);
}
{ // the pigs join one after another
  assert.deepStrictEqual(Object.keys(D.STAFF), ['kuki', 'ned', 'james', 'glen', 'racuch']);
  const s = C.newState(T0); s.level = 20; s.coins = 1e6; assert.deepStrictEqual(C.team(s), ['kuki']); assert(s.walk.kuki);
  for (const p of ['ned', 'james', 'glen', 'racuch']) assert(!C.hire(s, p), p + ' waits');
  assert(!C.setWalk(s, 'ned', true), 'only pigs of the team walk');
  assert(C.hire(s, 'kuki')); assert(!C.hire(s, 'james')); assert(C.hire(s, 'ned')); assert(!C.hire(s, 'glen')); assert(C.hire(s, 'james')); assert(C.hire(s, 'glen')); assert(C.hire(s, 'racuch'));
  assert(C.setWalk(s, 'ned', true)); assert(!C.setWalk(s, 'glen', true), 'two at once'); assert(C.setWalk(s, 'kuki', false)); assert(C.setWalk(s, 'glen', true));
  assert(C.feedPig(s, 'ned', 'carrot')); assert.strictEqual(s.veg.carrot, 1); assert(!C.feedPig(s, 'ned', 'kale'));
  const r = C.load(JSON.parse(JSON.stringify(s)), T0); assert.deepStrictEqual(r.walk, s.walk); assert.strictEqual(r.bond.ned, 2);
}
{ // crystal pictures
  global.window = {}; require('../../web/bistro/crystals-data.js'); const P = global.window.PICTURES; delete global.window;
  assert.strictEqual(new Set(P.map(p => p.id)).size, P.length);
  for (const p of P) { assert.strictEqual(p.cells.length, p.w * p.h, p.id); assert(p.pal.length <= 14 && D.PICTURE_SIZE[p.set]); const used = new Set(p.cells); assert.strictEqual(used.size, p.pal.length, p.id + ' colours'); for (const c of used) assert(p.pal[c.charCodeAt(0) - 97]); }
  const a = Uint8Array.from({ length: 1000 }, () => C.rnd() < .5 ? 1 : 0); assert.deepStrictEqual(C.unpackCells(C.packCells(a), 1000), a); assert.strictEqual(C.unpackCells('*!', 9).reduce((x, y) => x + y), 0);
  const s = C.newState(T0); s.art.chef = { b: '', n: 0, done: true }; const c = s.coins; assert(C.finishPicture(s, 'chef', 'big') > 100); assert(s.coins > c); assert.strictEqual(C.finishPicture(s, 'chef', 'big'), 0);
  assert.deepStrictEqual(C.load({ art: { chef: { f: { 1: 2 }, done: true }, soup: { f: { 1: 2 } } } }, T0).art, { chef: { b: '', n: 0, done: true } }); // saves of the first version
}
// A calm player: acts once every 1.5 s, spends money on the cheapest useful thing.
const s = C.newState(T0); let now = T0, gaveup = 0, served = 0, stuck = 0, lastCoins = 0; const reach = {};
for (let k = 0; k < 90 * 60 * 2; k++) {
  now += 500; const ev = C.tick(s, now);
  gaveup += ev.filter(e => e.type === 'gaveup').length; served += ev.filter(e => e.type === 'pay').length;
  assert(Number.isFinite(s.coins) && s.coins >= 0); for (const v in s.veg) assert(s.veg[v] >= 0); for (const d in s.stock) assert(s.stock[d] >= 0 && s.stock[d] <= D.STOCK_CAP);
  if (!reach[s.level]) reach[s.level] = ((now - T0) / 60000).toFixed(1);
  if (k % 240 === 0) { stuck = s.stats.served === lastCoins && k > 0 ? stuck + 1 : 0; lastCoins = s.stats.served; assert(stuck < 2, 'player is stuck'); }
  if (k % 240 === 0) { // the rooms, the pictures and the decorations, once every 2 minutes
    if (k % 1200 === 0) { const id = ['chef', 's_carrot', 'soup'][(k / 1200) % 3]; s.art[id] = { b: '', n: 0, done: true }; C.finishPicture(s, id, 'small'); }
    for (const id of C.team(s)) if (s.wish[id] && s.wish[id].k === 'snack') C.feedPig(s, id, s.wish[id].v, []); else C.petPig(s, id, []);
    const nice = Object.keys(D.FURNITURE).filter(f => C.canBuy(s, f) && D.FURNITURE[f].price < s.coins / 4 && !s.rooms.kuki.items.some(i => i.id === f)); if (nice.length) { C.buyFurniture(s, nice[0]); C.place(s, 'kuki', nice[0], 120, 60); if (s.coins > 3000) C.growRoom(s, 'kuki'); }
    if (s.goal > 11) Object.keys(D.DECOR).some(g => Object.keys(D.DECOR[g].items).some(i => !s.owned[i] && D.DECOR[g].items[i][1] && D.DECOR[g].items[i][1] < s.coins / 4 && C.decorate(s, g, i)));
  }
  if (k % 3) continue;
  if (C.goalDone(s)) { C.claimGoal(s); continue; }
  const w = s.tables.findIndex(t => t.phase === 'wait' && s.stock[t.dish] > 0); if (w >= 0) { C.serve(s, w, []); continue; }
  const at = Object.keys(s.stations).find(a => C.collect(s, a, now, []).length); if (at) continue;
  const want = s.tables.filter(t => t.phase === 'wait').map(t => t.dish).concat(C.dishes(s).filter(d => (s.stock[d] || 0) < 3).reverse());
  const d = want.find(x => !C.whyNot(s, x)); if (d) { C.cook(s, d, now); continue; }
  const r = s.plots.findIndex(p => p.crop && C.growth(p, now) >= 1); if (r >= 0) { C.harvest(s, r, now); continue; }
  const f = s.plots.findIndex(p => p.open && !p.crop); if (f >= 0) { C.plant(s, f, C.wantCrop(s), now); continue; }
  if (C.orderReady(s) && C.deliver(s, [])) continue;
  if (k % 30) continue;
  C.buyTable(s) || Object.keys(D.STAFF).some(x => !s.staff[x] && C.hire(s, x)) || C.buyPlot(s) || Object.keys(s.stations).some(x => C.upgradeStation(s, x)) ||
    Object.keys(D.DECOR).some(g => Object.keys(D.DECOR[g].items).some(i => !s.owned[i] && D.DECOR[g].items[i][1] && C.decorate(s, g, i)));
}
console.log('minutes to level:', JSON.stringify(reach)); console.log({ served, gaveup, coins: s.coins, level: s.level, staff: s.staff, goal: s.goal, tables: s.tables.filter(t => t.open).length });
assert(s.goal > 18, 'goals move on'); assert(s.level >= 8 && gaveup < served * 0.35, 'pace');
console.log('bistro-test: PASS');
