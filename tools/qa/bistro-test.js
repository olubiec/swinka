// Rules test + progression simulation of web/bistro (node tools/qa/bistro-test.js).
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const C = require('../../web/bistro/core.js'), D = require('../../web/bistro/data.js');
let seed = 7; C.rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const T0 = 1e12;
const atlas = fs.readFileSync(path.join(__dirname, '../../web/bistro/assets/atlas.js'), 'utf8');
const LONG = 200 * 864e5, grown = () => { const s = C.newState(T0); s.since = T0 - LONG; return s; }; // everybody has already arrived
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
{ // the duty board: defaults are the old game, a pig out of its trade is slower, training costs points
  const s = grown(); s.level = 9; s.coins = 1e6;
  for (const id in D.STAFF) assert(C.hire(s, id), id);
  assert.strictEqual(C.dutyOf(s, 'ned'), 'kitchen'); assert.strictEqual(C.interval(s, 'ned'), D.STAFF.ned.every[0] / C.boost(s, 'ned'));
  const tip = C.tipBonus(s); assert.strictEqual(tip, D.STAFF.james.tip[0] * C.boost(s, 'james'));
  assert(C.setDuty(s, 'james', 'kitchen')); assert.strictEqual(C.tipBonus(s), 0); assert.strictEqual(C.interval(s, 'james'), D.STAFF.ned.every[0] * D.ROTA.away / C.boost(s, 'james'));
  assert.strictEqual(C.pigSpot(s, 'james'), 'kitchen'); assert(!C.setDuty(s, 'james', 'kitchen')); assert(!C.setDuty(s, 'james', 'moon')); assert(!C.setDuty(s, 'constructor', 'till')); assert(!C.setDuty(s, 'james', 'constructor')); assert(!C.train(s, 'constructor', 'skill', 1));
  assert(C.setDuty(s, 'racuch', 'till')); assert.strictEqual(C.tipBonus(s), D.STAFF.james.tip[0] * C.boost(s, 'racuch') * D.ROTA.awayBonus);
  assert.strictEqual(C.points(s), 0); assert(!C.train(s, 'kitchen', 'speed', 1));
  assert(C.hire(s, 'ned')); assert(C.hire(s, 'ned')); assert(C.hire(s, 'glen')); assert.strictEqual(C.points(s), 3);
  const before = C.interval(s, 'ned');
  assert(C.train(s, 'kitchen', 'speed', 1)); assert(C.interval(s, 'ned') < before); assert(C.train(s, 'kitchen', 'strength', 1)); assert.strictEqual(C.freePoints(s), 0);
  assert(!C.train(s, 'garden', 'speed', 1)); assert(!C.train(s, 'till', 'speed', 1)); assert(!C.train(s, 'garden', 'skill', 1)); assert(!C.train(s, 'garden', 'speed', -1));
  assert(C.train(s, 'kitchen', 'strength', -1)); const t0 = C.tipBonus(s), h0 = C.spawnEvery(s);
  assert(C.train(s, 'till', 'skill', 1)); assert(C.tipBonus(s) > t0); assert(C.setDuty(s, 'racuch', 'door')); assert(C.train(s, 'door', 'skill', 1)); assert(C.spawnEvery(s) < h0); assert.strictEqual(C.freePoints(s), 0);
  const back = C.load(JSON.parse(JSON.stringify(s)), T0); assert.deepStrictEqual(back.duty, s.duty); assert.deepStrictEqual(back.train, s.train);
  const bad = C.load({ staff: { kuki: 1 }, duty: { kuki: 'x', ned: 'door' }, train: { garden: { speed: 99, strength: 99 }, till: { speed: 2 }, x: 5 } }, T0);
  assert.deepStrictEqual(bad.duty, {}); assert.strictEqual(C.freePoints(bad), 0);
  // parking pigs at the till before closing the game pays nothing extra
  const away = d => { const o = grown(); for (const id in D.STAFF) o.staff[id] = 3; for (const id in d) C.setDuty(o, id, d[id]); return C.offline(o, 3600); };
  const usual = away({}); assert.strictEqual(away({ kuki: 'till', ned: 'till', glen: 'till', racuch: 'till' }), usual); assert(away({ james: 'kitchen', ned: 'till' }) < usual);
  // strength: two beds in one turn
  const g = grown(); g.staff = { kuki: 3 }; assert(C.train(g, 'garden', 'strength', 1));
  const ev = []; C.step(g, C.interval(g, 'kuki'), T0, ev); assert.strictEqual(ev.filter(e => e.type === 'auto' && e.duty === 'garden').length, 2);
  const chain = C.chain(g); assert.strictEqual(chain.kitchen, null); assert.strictEqual(chain.serve, null); assert(chain.garden > 0 && chain.guests > 0 && ['garden', 'guests'].includes(chain.slow));
  const all = C.chain(s); assert(['garden', 'kitchen', 'serve', 'guests'].every(k => all[k] === null || (isFinite(all[k]) && all[k] >= 0)));
}
{ // cooking by hand: a perfect batch gives more, a missed one is a plain batch
  const P = D.PREP, cook = pts => { const s = C.newState(T0); C.cook(s, 'garden_salad', T0); const j = s.stations.board.jobs[0], d = j.dur; return { s, j, d, r: C.prepare(s, j, pts) }; };
  assert.deepStrictEqual([.5, .5 + P.perfect / 2 - .001, .5 - P.good / 2 + .001, .5 + P.good / 2 + .001].map(x => C.prepPoints(x, .5, P.perfect)), [2, 2, 1, 0]);
  { const q = C.newState(1e12), w = C.prepGold(q, 'garden_salad'); q.recipes.garden_salad = 5; assert(w === P.perfect && C.prepGold(q, 'garden_salad') > w && C.prepGold(q, 'garden_salad') < P.good, 'stars make the gold wider, never wider than the green'); }
  for (const [pts, r, n, k] of [[0, 'plain', 2, 1], [2, 'plain', 2, 1], [3, 'good', 2, P.faster], [5, 'perfect', 3, P.faster], [6, 'perfect', 3, P.faster]]) {
    const c = cook(pts); assert.strictEqual(c.r, r); assert.strictEqual(c.j.dur, c.d * k); assert.strictEqual(C.pending(c.s, 'garden_salad'), n);
    assert.strictEqual(C.prepare(c.s, c.j, 6), '', 'only once'); const l = C.load(JSON.parse(JSON.stringify(c.s)), T0);
    C.collect(l, 'board', T0 + 7000, []); assert.strictEqual(l.stock.garden_salad, n, 'survives a reload');
  }
  const s = C.newState(T0); C.cook(s, 'garden_salad', T0); const j = s.stations.board.jobs[0]; C.collect(s, 'board', T0 + 7000, []); C.prepare(s, j, 6); assert.strictEqual(s.stock.garden_salad, 3, 'a helper collected it first');
  { // two failed steps spoil the batch: one portion less, on the stove, after a reload, or already on the counter
    const q = C.newState(T0); C.cook(q, 'garden_salad', T0); const w = q.stations.board.jobs[0], d = w.dur;
    assert.strictEqual(C.prepare(q, w, 2, P.botchAt), 'botched'); assert.strictEqual(w.dur, d); assert.strictEqual(C.pending(q, 'garden_salad'), 1);
    const l = C.load(JSON.parse(JSON.stringify(q)), T0); C.collect(l, 'board', T0 + 7000, []); assert.strictEqual(l.stock.garden_salad, 1);
    const h = C.newState(T0); C.cook(h, 'garden_salad', T0); const x = h.stations.board.jobs[0]; C.collect(h, 'board', T0 + 7000, []); C.prepare(h, x, 0, 3); assert.strictEqual(h.stock.garden_salad, 1);
    assert.strictEqual(C.flaw('stop', null, .2, .5), 0); assert.strictEqual(C.flaw('stop', null, .8, .5), 1);
    for (const hold of [true, false]) { const g = C.heatNew(q, 'garden_salad'); while (!C.heatStep(g, hold, .05)); assert.strictEqual(C.flaw('heat', g), +hold, 'too hot or too cold'); }
    const b = C.beatNew(q, 'garden_salad'); assert.strictEqual(C.flaw('beat', b), 0); for (let i = 0; i < 9; i++) C.beatTap(b, 0); assert.strictEqual(C.flaw('beat', b), 1);
    for (const at in D.STATIONS) { assert(P.praise[at]); for (const [name, kind] of P.steps[at]) { assert(P.flaws[name], name); if (kind !== 'order') assert(P.flaws[name].length === 2 || kind === 'beat', name); } }
  }
  for (const at in D.STATIONS) { assert.strictEqual(P.steps[at].length, 3); for (const [, k] of P.steps[at]) assert(['stop', 'beat', 'heat', 'order'].includes(k)); }
  for (const dish in D.DISHES) for (let n = 0; n < 20; n++) { // the other games: playable well, not by holding or mashing
    const q = C.newState(1e12), b = C.beatNew(q, dish);
    assert(b.notes.every((v, i) => v >= .1 && v <= .96 && (!i || v - b.notes[i - 1] > b.window * 2)), 'notes apart: ' + dish);
    b.notes.forEach(v => C.beatTap(b, v)); assert.strictEqual(C.beatPoints(b), 2);
    const mash = C.beatNew(q, dish); for (let x = 0; x <= 1; x += .03) C.beatTap(mash, x); assert.strictEqual(C.beatPoints(mash), 0, 'mashing earns nothing');
    const heat = how => { const g = C.heatNew(q, dish); while (!C.heatStep(g, how(g), 1 / 60)); return C.heatPoints(g); };
    assert.strictEqual(heat(() => true), 0); assert.strictEqual(heat(() => false), 0); assert.strictEqual(heat(g => g.x + g.v * .35 < C.heatMid(g)), 2, 'a steady hand keeps the flame: ' + dish);
    const o = C.orderNew(q, dish); assert.strictEqual(o.items.length, 4); assert(o.seq.every((v, i) => o.items.includes(v) && v !== o.seq[i - 1]));
    assert.strictEqual(C.orderPoints(o), 0, 'not finished'); o.seq.forEach(v => C.orderTap(o, v)); assert.strictEqual(C.orderPoints(o), 2);
  } assert.strictEqual(C.load({ v: 1, settings: { hand: false } }, T0).settings.hand, false);
}
{ // broken saves never crash and never give locked things
  for (const raw of [null, 5, 'x', [], {}, { coins: -5, level: 'a', plots: 3, stations: [], decor: { rug: 'rug_heart' } }, { coins: NaN, tables: [null, 1], art: { a: 1 }, stations: { pot: { lv: 99, jobs: [{ dish: 'nope' }, { dish: 'garden_salad' }] } } }]) {
    const s = C.load(raw, T0); C.tick(s, T0 + 1000); assert(s.coins >= 0 && s.decor.rug === C.newState(T0).decor.rug && s.stations.pot.jobs.length === 0 && s.stations.pot.lv <= 5);
  }
  const s = grown(); s.level = 9; s.coins = 5e4; for (const p of ['kuki', 'ned', 'james']) assert(C.hire(s, p)); C.decorate(s, 'rug', 'rug_heart'); C.plant(s, 0, 'carrot', T0);
  const r = C.load(JSON.parse(JSON.stringify(s)), T0); assert.strictEqual(r.coins, s.coins); assert.strictEqual(r.decor.rug, 'rug_heart'); assert.strictEqual(r.plots[0].crop, 'carrot'); assert.strictEqual(r.staff.james, 1);
}
{ // tapping a busy station helps, but only so much; rubbish in a pasted code does not break the game
  const s = C.newState(T0); s.veg.carrot = s.veg.romaine_lettuce = 9; s.t = T0; assert(C.cook(s, 'garden_salad', T0));
  const j = s.stations.board.jobs[0]; let taps = 0; while (C.stir(s, 'board')) assert(++taps < 100, 'taps run out');
  assert(taps && Math.abs((T0 - j.start) / 1000 - j.dur * D.STIR.max) < .01, 'at most that part of the time');
  const r = C.load(JSON.parse(JSON.stringify(s)), T0); assert(!C.stir(r, 'board'), 'loading again gives no new taps');
  C.load({ seed: { toString: 1 }, light: { time: 'constructor', tone: 'toString' } }, T0);
  const w = C.load(JSON.parse(JSON.stringify(s)), T0); w.wish.kuki = { k: 'pet', v: '' }; C.petPig(w, 'kuki', []); assert(!w.wish.kuki, 'a wish right after loading');
}
{ // clock moved back, and a night away
  const s = C.newState(T0); C.plant(s, 0, 'carrot', T0); C.tick(s, T0 - 1e7); assert(C.growth(s.plots[0], T0 - 1e7 + 9000) >= 1);
  const n = C.newState(T0); assert.deepStrictEqual(C.tick(n, T0 + 9e6), []);
  n.level = 6; n.coins = 10000; n.since = T0 - LONG; for (const p of ['kuki', 'ned', 'james']) assert(C.hire(n, p)); const c = n.coins; const ev = C.tick(n, T0 + 9e7); assert.strictEqual(ev[0].type, 'offline'); assert(n.coins > c);
}
{ // the calendar of arrivals: order, dates, the countdown, the door
  const day = 864e5, s = C.newState(T0); s.level = 1; s.coins = 1e6; assert.deepStrictEqual(D.ARRIVALS, { kuki: 0, ned: 0, james: 90, glen: 105, racuch: 130 });
  assert.strictEqual(C.countdown(100.5 * day), '100d 12h 0m'); assert.strictEqual(C.countdown(day - 1000), '23h 59m'); assert.strictEqual(C.countdown(5000), '<1m'); for (const x of [0, -5, NaN, undefined, Infinity]) assert.strictEqual(C.countdown(x), 'Ready');
  assert(!C.hire(s, 'ned')); s.level = 4; assert(!C.hire(s, 'ned'), 'Kuki first'); assert(C.hire(s, 'kuki') && C.hire(s, 'ned')); assert(!C.hire(s, 'james')); assert.strictEqual(C.atDoor(s), null);
  C.tick(s, T0 + 90 * day - 1000); assert(!C.hire(s, 'james'), 'a second too early'); const ev = C.tick(s, T0 + 90 * day); assert.strictEqual(ev.filter(e => e.type === 'arrive' && e.who === 'james').length, 1); assert.strictEqual(C.atDoor(s), 'james');
  assert(!C.tick(s, T0 + 91 * day).some(e => e.type === 'arrive'), 'told once'); C.tick(s, T0 + 131 * day); assert(!C.hire(s, 'racuch') && !C.hire(s, 'glen'), 'nobody jumps the queue'); const c = s.coins; assert(C.hire(s, 'james')); assert.strictEqual(c - s.coins, D.STAFF.james.cost[0]); assert(C.hire(s, 'glen') && C.hire(s, 'racuch')); assert.strictEqual(C.nextPig(s), null);
  // an old save keeps its pigs, and its clock starts now
  const old = JSON.parse(JSON.stringify(s)); delete old.since; delete old.staff.racuch; const q = C.load(old, T0 + 500 * day); assert.strictEqual(q.since, T0 + 500 * day); assert(q.staff.james && q.staff.glen); assert(!C.canHire(q, 'racuch')); assert.strictEqual(C.load({ since: 'x' }, T0).since, T0); assert.strictEqual(C.load({ since: T0 * 5 }, T0).since, T0);
}
{ // records, players, lamps
  const ids = Object.keys(D.RECORDS), s = C.newState(T0); assert.strictEqual(ids.length, 24); assert.strictEqual(Object.keys(D.PLAYERS).length, 6);
  for (const r of ids) assert(has('rec_' + r) && has('album_' + r) && D.SERIES[D.RECORDS[r].series], r); for (const p of Object.keys(D.PLAYERS)) assert(has(p) && has(p + '_on') && D.FURNITURE[p + '_on'].use === 'music', p);
  assert.strictEqual(C.nextRecord(s, 1), 's1_poranek'); assert(!C.buyRecord(s, 's4_disco')); s.coins = 600; assert(C.buyRecord(s, 's4_disco')); assert.strictEqual(s.coins, 100); assert(!C.buyRecord(s, 's4_disco'), 'once'); assert(C.buyRecord(s, 's2_rosa'));
  assert.strictEqual(C.nextRecord(s, 1), 's2_rosa'); assert.strictEqual(C.nextRecord(s, -1), 's4_disco'); s.music.shuffle = true; for (let i = 0; i < 20; i++) assert(C.nextRecord(s, 1) !== 's1_poranek' && s.records[C.nextRecord(s, 1)]);
  assert.deepStrictEqual(C.players(s), ['player_turntable']); s.box.player_boombox_on = 1; s.music = { rec: 's4_disco', player: 'player_boombox', vol: .2, shuffle: true, repeat: true }; s.dark = { path_0: 1 }; const q = C.load(JSON.parse(JSON.stringify(s)), T0); assert.deepStrictEqual(q.music, s.music); assert.deepStrictEqual(q.records, s.records); assert.deepStrictEqual(q.dark, s.dark);
  assert.deepStrictEqual(C.load({ dark: { path: 1 } }, T0).dark, { path_0: 1, path_1: 1, path_2: 1, path_3: 1 });
  const bad = C.load({ music: { rec: 's4_taniec', player: 'player_jukebox', vol: -3 }, records: { hack: 1 }, dark: { roof: 1 }, told: 7 }, T0); assert.strictEqual(bad.music.rec, 's1_poranek'); assert.strictEqual(bad.music.player, 'player_turntable'); assert.strictEqual(bad.music.vol, .5); assert.deepStrictEqual(bad.records, { s1_poranek: 1 }); assert.deepStrictEqual(bad.dark, {});
  // every lamp that can be bought shines and can be switched off
  for (const f of Object.keys(D.FURNITURE)) if (D.FURNITURE[f].light) { const n = f.replace('_on', ''); assert(D.LIGHTS[n], 'light of ' + n); assert(has(n) || n === 'campfire', 'off picture of ' + n); }
  for (const l of Object.keys(D.LIGHTS)) { const x = D.LIGHTS[l]; assert(x.r > 0 && x.r <= 160 && x.k > 0 && x.k <= 1.3 && x.f >= 0 && x.f < .3 && /^\d+,\d+,\d+$/.test(x.c), l); }
}
{ // presents, tricks, trophies, the diary, the weather
  const s = grown(); s.level = 5; s.coins = 0; let got = 0;
  for (let i = 0; i < 60; i++) { const day = 'd' + i, p = C.openPresent(s, day); assert(p && !C.openPresent(s, day), 'one a day'); if (p.record) { got++; assert(D.RECORDS[p.record] && s.records[p.record]); } assert(Number.isFinite(s.coins)); }
  assert(got >= 14 && s.stats.presents === 60); assert.strictEqual(s.stats.records, got);
  assert(!C.trick(s, 'kuki', 'spin', [])); s.bond.kuki = 3; assert(C.trick(s, 'kuki', 'spin', [])); assert.strictEqual(s.bond.kuki, 4); assert(C.trick(s, 'kuki', 'spin', [])); assert.strictEqual(s.bond.kuki, 4, 'no quick farming'); assert(!C.trick(s, 'kuki', 'jump', []) && !C.trick(s, 'ned', 'spin', []) && !C.trick(s, 'kuki', 'hack', []));
  s.stats.served = 100; const c = s.coins, l = C.trophies(s); assert(l.includes('busy') && !l.includes('famous')); assert.strictEqual(s.coins - c, l.reduce((n, k) => n + D.TROPHIES[k][4], 0)); assert.deepStrictEqual(C.trophies(s), [], 'paid once');
  for (const k in D.TROPHIES) assert(D.TROPHIES[k].length === 5 && D.TROPHIES[k][3] > 0, k); for (const p of D.PRESENTS) assert(p.coins > 0 || D.CROPS[p.veg] && p.n > 0 || D.RECORD_PRICE[p.record]);
  assert(C.newDay(s, '2027-1-1') && !C.newDay(s, '2027-1-1')); s.stats.served += 7; assert(C.page(s).includes('7 guests')); C.newDay(s, '2027-1-2'); assert.strictEqual(s.diary.pages.length, 1); assert(C.page(s).startsWith('A quiet day')); for (let i = 0; i < 90; i++) C.newDay(s, 'x' + i); assert.strictEqual(s.diary.pages.length, 60);
  const q = C.load(JSON.parse(JSON.stringify(s)), T0); for (const k of ['present', 'trophies', 'diary']) assert.deepStrictEqual(q[k], s[k], k);
  const bad = C.load({ present: 5, trophies: { x: 1 }, diary: { day: {}, from: 3, pages: [1, ['a', 'nobody', 'x'], ['<b>', 'kuki', '<img src=x>']] } }, T0); assert.deepStrictEqual(bad.diary.pages, [['b', 'kuki', 'img src=x']]); assert.deepStrictEqual(bad.trophies, {});
  const n = { clear: 0, overcast: 0, rain: 0 }; for (let i = 0; i < 5000; i++) n[C.weather(T0 + i * D.WEATHER.minutes * 60000)]++; for (const w in n) assert(Math.abs(n[w] / 5000 - D.WEATHER[w]) < .04, w);
}
{ // the pigs join one after another
  assert.deepStrictEqual(Object.keys(D.STAFF), ['kuki', 'ned', 'james', 'glen', 'racuch']);
  const s = grown(); s.level = 20; s.coins = 1e6; assert.deepStrictEqual(C.team(s), ['kuki']); assert(s.walk.kuki);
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
  assert.deepStrictEqual(C.load({ art: { chef: { f: { 1: 2 }, done: true }, soup: { f: { 1: 2 } } } }, T0).art, { chef: { b: '', n: 0, done: true, paid: true } }); // saves of the first version
}
{ // edge cases of the economy
  const copy = (s, now) => C.load(JSON.parse(JSON.stringify(s)), now), MIN = 6e4, H = 36e5;
  // a finished picture is paid once, also after a reload
  let s = C.newState(T0); s.art.chef = { b: '', n: 0, done: true }; assert(C.finishPicture(s, 'chef', 'big') > 0); s = copy(s, T0); assert.strictEqual(C.finishPicture(s, 'chef', 'big'), 0);
  // a guest who was eating pays when the game is closed, one who was waiting does not
  s = C.newState(T0); Object.assign(s.tables[0], { phase: 'eat', guest: Object.keys(D.GUESTS)[0], dish: 'garden_salad' }); Object.assign(s.tables[1], { phase: 'wait', guest: Object.keys(D.GUESTS)[1], dish: 'garden_salad' }); let c = s.coins; let q = copy(s, T0 + 1000);
  assert(q.coins > c && q.coins < c + 40); assert.strictEqual(copy(q, T0 + 2000).coins, q.coins, 'only once');
  // the clock goes forward, back and forward again: the same hours are paid once
  s = C.newState(T0); s.staff.kuki = 1; C.tick(s, T0 + 6 * H); c = s.coins; assert(c > 30); C.tick(s, T0); C.tick(s, T0 + 6 * H); assert.strictEqual(s.coins, c); s = copy(s, T0); C.tick(s, T0 + 6 * H); assert.strictEqual(s.coins, c, 'also after a reload'); C.tick(s, T0 + 12 * H); assert(s.coins > c);
  s = C.newState(T0); s.staff.kuki = 1; C.tick(s, T0 + 9000 * H); C.tick(s, T0); c = s.coins; C.tick(s, T0 + 48 * H); assert(s.coins > c, 'a wrong clock does not stop the income for good');
  // offline: nothing without a pig or after a short break, at most maxH hours
  s = C.newState(T0); assert.strictEqual(C.offline(s, 6 * 3600), 0); s.staff.kuki = 1; assert.strictEqual(C.offline(s, D.OFFLINE.minSec - 1), 0); assert.strictEqual(C.offline(s, D.OFFLINE.maxH * 3600), C.offline(s, 1e9));
  // party orders: a break after a delivery and after sending one away
  s = C.newState(T0); s.level = 5; C.tick(s, T0 + 1000); assert(s.order); s.stock = { ...s.order.need }; assert(C.deliver(s, []) > 0 && !s.order); assert.strictEqual(C.deliver(s, []), 0); let t = T0 + 1000; const until = x => { while (t < x) C.tick(s, t += 1000); };
  until(T0 + D.ORDER.next * 1000 - 1000); assert(!s.order); assert(!C.swapOrder(s), 'nothing to swap'); until(T0 + D.ORDER.next * 1000 + 3000); assert(s.order); assert(C.swapOrder(s) && !s.order); s = copy(s, t); C.tick(s, t += 1000); assert(!s.order, 'the break survives a reload'); until(t + D.ORDER.swap * 1000 + 1000); assert(s.order);
  C.swapOrder(s); C.tick(s, T0 - 48 * H); assert(s.orderAt <= T0 - 48 * H + D.ORDER.next * 1000, 'the clock went back: no endless wait');
  assert.strictEqual(C.load({ level: 5, order: { need: {}, coins: 1e9 } }, T0).order, null, 'an empty order is not a gift');
  // recipe stars
  s = C.newState(T0); s.coins = 1e9; assert(!C.perfect(s, 'garden_salad'), 'not cooked yet'); assert(!C.perfect(s, 'nothing')); s.stats.dish_garden_salad = 1e4; s.stats.dish_party_cake = 1e4; assert(!C.perfect(s, 'party_cake'), 'level');
  let p = C.price(s, 'garden_salad'); for (let n = 0; n < D.RECIPE.cost.length; n++) { const was = s.coins, cost = C.starCost(s, 'garden_salad'); assert(cost > 0 && C.perfect(s, 'garden_salad')); assert.strictEqual(s.coins, was - cost); assert(C.price(s, 'garden_salad') > p); p = C.price(s, 'garden_salad'); } assert(!C.perfect(s, 'garden_salad'), 'five at most');
  assert.strictEqual(copy(s, T0).recipes.garden_salad, 5); assert.deepStrictEqual(C.load({ recipes: { garden_salad: 99, nothing: 3 } }, T0).recipes, { garden_salad: 5 });
  s = C.newState(T0); s.stats.dish_garden_salad = 5; s.coins = C.starCost(s, 'garden_salad') - 1; assert(!C.perfect(s, 'garden_salad')); s.coins++; assert(C.perfect(s, 'garden_salad')); assert.strictEqual(s.coins, 0);
  // rush hour: only from its level, only unlocked grades, everybody is counted, then a rest
  { const R = D.RUSH, play = (grade, serve) => {
      const q = C.newState(T0); q.level = 10; q.rush.grade = 5; q.tables.forEach(t => { t.open = true; }); assert(C.startRush(q, grade)); assert(!C.startRush(q, grade), 'one at a time'); let now = T0, end = null, c0 = 0;
      for (let i = 0; i < 4000 && !end; i++) { now += 500; const ev = C.tick(q, now); end = ev.find(e => e.type === 'rush'); if (serve) q.tables.forEach((t, k) => { q.stock[t.dish] = 5; if (serve(q)) C.serve(q, k, []); }); }
      assert(end && !q.rush.on, 'it ends'); assert.strictEqual(q.rush.at, now + (end.stars ? R.rest : R.again) * 1000); assert(!C.rushReady(q)); return [q, end];
    };
    const n = C.newState(T0); n.level = R.level - 1; assert(!C.startRush(n, 1), 'level'); n.level = 10; for (const g of [0, 2, -1, NaN, undefined, '9']) assert(!C.startRush(n, g), 'grade ' + g);
    let [q, e] = play(5, () => true); assert(e.stars === 3 && e.ok === e.n && e.up && q.rush.grade === 6 && q.rush.best[5] === 3 && q.stats.rushStars === 3 && e.coins === C.rushPlan(q, 5).pay[2]);
    const back = C.load(JSON.parse(JSON.stringify(q)), q.t); assert(back.rush.grade === 6 && back.rush.best[5] === 3 && back.rush.at === q.rush.at && !back.rush.on, 'saved');
    [q, e] = play(5, null); assert(e.stars === 0 && e.coins === 0 && e.ok === 0 && q.rush.grade === 5 && !q.rush.best[5], 'nobody served'); [q, e] = play(2, () => true); assert(!e.up && q.rush.grade === 5, 'an old grade opens nothing');
    for (let g = 1; g <= R.grades; g++) { const p = C.rushPlan(n, g); assert(p.every > 0 && p.patience > 5 && p.need[0] <= p.need[1] && p.need[1] <= p.need[2] && p.need[2] === p.n && p.pay[2] > p.pay[1]); }
    for (const bad of [null, 5, 'x', { grade: 1e9, best: { 3: 99, x: 1 }, at: 1e15, on: { grade: 3 } }, { grade: NaN, best: [], at: -1 }]) { const z = C.load({ level: 9, rush: bad }, T0); assert(z.rush.grade >= 1 && z.rush.grade <= R.grades && z.rush.at <= T0 + R.rest * 1000 && !z.rush.on && Object.keys(z.rush.best).every(k => z.rush.best[k] <= 3 && k <= z.rush.grade)); }
    const far = C.newState(T0); far.level = 9; assert(C.startRush(far, 1)); C.tick(far, T0 + 36e5); assert(far.rush.on, 'a locked phone pauses the rush'); far.rush.on = null; far.rush.at = T0 + 1e9; C.tick(far, T0 - 1e6); assert(far.rush.at <= T0 + R.rest * 1000, 'a clock that goes back does not lock it');
  }
  // a quick hand gets a bigger tip, a helper does not; levels after the last recipe add charm
  { const q = C.newState(T0), t = () => { q.tables[0] = { open: true, phase: 'wait', e: 0, guest: 'pip', dish: 'garden_salad', left: 9, max: 10 }; q.stock.garden_salad = 1; return q.tables[0]; };
    let a = t(); C.serve(q, 0, []); assert(a.quick); a = t(); C.serve(q, 0, [], true); assert(!a.quick); a = t(); a.left = 5; C.serve(q, 0, []); assert(!a.quick);
    const c = C.charm(q); q.level = D.FAME.from; assert.strictEqual(C.charm(q), c); q.level += 3; assert.strictEqual(C.charm(q), c + 3 * D.FAME.charm); }
  // feasts
  s = C.newState(T0); s.coins = 1e9; assert(!C.feast(s), 'level'); s.level = D.FEAST.level; const charm = C.charm(s), f = C.feastCost(s); assert(C.feast(s)); assert(C.charm(s) > charm && C.feastCost(s) > f); assert.strictEqual(copy(s, T0).feasts, 1); s.coins = C.feastCost(s) - 1; assert(!C.feast(s));
  // rich and very high saves stay as they are; broken numbers become playable ones
  q = C.load({ coins: 5e7, level: 184, xp: 10, goal: 26, rooms: {}, stats: { served: 9999 } }, T0); assert.deepStrictEqual([q.coins, q.level, q.goal], [5e7, 184, 26]); assert(C.goal(q), 'new goals after the old last one');
  for (const bad of [NaN, -5, '7', null, Infinity, {}]) { q = C.load({ coins: bad, level: bad, xp: bad, goal: bad, feasts: bad, seen: bad, orderAt: bad, recipes: bad, veg: { carrot: bad } }, T0); for (const k of ['coins', 'level', 'xp', 'goal', 'feasts', 'seen', 'orderAt']) assert(Number.isFinite(q[k]) && q[k] >= 0, k); C.tick(q, T0 + 1000); assert(Number.isFinite(q.coins)); }
  // nobody at the screen: far fewer guests
  const guests = quiet => { const s = C.newState(T0); s.quiet = quiet; let n = 0; for (let t = T0; t < T0 + 30 * MIN; t += 500) n += C.tick(s, t).filter(e => e.type === 'order').length; return n; }; assert(guests(true) * 3 < guests(false));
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
    for (const id of C.team(s)) if (s.wish[id] && s.wish[id].k === 'snack') C.feedPig(s, id, s.wish[id].v, []); else if (s.wish[id] && ['use', 'play'].includes(s.wish[id].k)) C.grant(s, id, s.wish[id].k, s.wish[id].v, []); else if (s.wish[id] && s.wish[id].k === 'have' && (s.box[s.wish[id].v] || C.buyFurniture(s, s.wish[id].v))) C.place(s, id, s.wish[id].v, C.rnd() * 240, C.rnd() * 100, []); else C.petPig(s, id, []);
    const nice = Object.keys(D.FURNITURE).filter(f => C.canBuy(s, f) && D.FURNITURE[f].price < s.coins / 4 && !s.rooms.kuki.items.some(i => i.id === f)); if (nice.length) { C.buyFurniture(s, nice[0]); C.place(s, 'kuki', nice[0], 120, 60); if (s.coins > 3000) C.growRoom(s, 'kuki'); }
    if (s.goal > 11) Object.keys(D.DECOR).some(g => Object.keys(D.DECOR[g].items).some(i => !s.owned[i] && D.DECOR[g].items[i][1] && D.DECOR[g].items[i][1] < s.coins / 4 && C.decorate(s, g, i)));
  }
  if (k % 3) continue;
  if (k % 600 === 0 && C.goal(s) && C.goal(s).stat === 'upgrades') Object.keys(s.stations).some(x => C.upgradeStation(s, x)); // does what the goal asks for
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
