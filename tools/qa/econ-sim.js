// Plays the whole economy of web/bistro for months, as different kinds of players, and shows where coins come from and go.
// Usage: node tools/qa/econ-sim.js [profile] [days] [days since the start]      econ-gate.js runs it with checks.
'use strict';
const C = require('../../web/bistro/core.js'), D = require('../../web/bistro/data.js');
const T0 = 1e12, DAY = 864e5, keys = Object.keys;
// sessions: hours of the day at which the game is opened, min: how long, act: seconds between two actions, minis: games a day,
// hand: chance of gold and of green for one stop of the marker, rush: how full the counter should be before the doors open,
// cells: crystals laid a day, idle: hours a day with the window open and nobody playing
const PROFILES = {
  newcomer: { sessions: [19], min: 10, act: 4, minis: 1, cells: 150, hand: [.2, .4], rush: .3 },
  casual: { sessions: [19], min: 10, act: 2.5, minis: 1, cells: 250, hand: [.4, .4], rush: .5 },
  regular: { sessions: [8, 13, 20], min: 10, act: 1.5, minis: 3, cells: 700, hand: [.55, .35], rush: .6 },
  heavy: { sessions: [8, 12, 17, 21], min: 30, act: 1, minis: 6, cells: 2500, hand: [.75, .2], rush: .8 },
  desk: { sessions: [9, 13, 16], min: 10, act: 1.5, minis: 1, cells: 400, idle: 7, hand: [.55, .35], rush: .6 }
};
const SIZE = { small: 640, pigs: 2200, big: 6400 }, BOOK = [].concat(Array(12).fill('small'), Array(8).fill('pigs'), Array(12).fill('big'));

function run(name, days, seed0, old) { // old: the game was started this many days ago
  const P = PROFILES[name]; let seed = seed0 || 7; const keep = C.rnd; C.rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const s = C.newState(T0); s.since -= (old || 0) * DAY; const inn = {}, out = {}, log = [], firsts = {}, rushes = []; let now = T0, day = 0, lost = 0, dry = 0, dryAt = 0, bought = 0, laid = 0, book = 0, petted = 0;
  const flow = (k, f) => { const c = s.coins, r = f(); const d = s.coins - c; if (d > 0) inn[k] = (inn[k] || 0) + d; if (d < 0) out[k] = (out[k] || 0) - d; if (!Number.isFinite(s.coins) || s.coins < 0) throw new Error('coins ' + s.coins + ' after ' + k); return r; };
  const first = k => { if (!firsts[k]) firsts[k] = [(now - T0) / DAY, played / 60]; };
  let played = 0;
  const tick = to => {
    now = to; const c = s.coins, ev = C.tick(s, now), by = {}; let known = 0;
    for (const e of ev) if (e.coins) { const k = { pay: 'guests', rush: 'rushes', friend: 'friends', level: 'levels', offline: 'offline', wish: 'wishes' }[e.type] || e.type; inn[k] = (inn[k] || 0) + e.coins; known += e.coins; }
    for (const e of ev) if (e.type === 'rush') { rushes.push([day, e.grade, e.stars]); if (e.stars === 3) first('rush grade ' + e.grade); } else if (e.type === 'gaveup') lost++;
    if (s.coins - c !== known) inn.other = (inn.other || 0) + s.coins - c - known;
    return ev;
  };
  const useful = () => { // the cheapest thing that makes the bistro earn more, with its price
    const l = [], i = C.nextPlot(s), t = s.tables.findIndex(x => !x.open);
    if (i >= 0) l.push([D.PLOT_COST[i], 'beds', () => C.buyPlot(s)]);
    if (t >= 0 && s.level >= D.TABLE_LEVEL[t]) l.push([D.TABLE_COST[t], 'tables', () => C.buyTable(s)]);
    for (const a of keys(s.stations)) if (C.stationOpen(s, a) && D.UPGRADE_COST[s.stations[a].lv - 1]) l.push([D.UPGRADE_COST[s.stations[a].lv - 1], 'stations', () => C.upgradeStation(s, a)]);
    for (const p of keys(D.STAFF)) if (C.canHire(s, p)) l.push([D.STAFF[p].cost[s.staff[p] || 0], 'pigs', () => C.hire(s, p)]);
    for (const d of C.dishes(s)) if (C.starReady(s, d)) l.push([C.starCost(s, d), 'recipes', () => C.perfect(s, d)]);
    if (s.level >= D.FEAST.level) l.push([C.feastCost(s), 'feasts', () => C.feast(s)]);
    return l.sort((a, b) => a[0] - b[0]);
  };
  const pretty = () => { // things that are only nice
    const l = [];
    for (const g of keys(D.DECOR)) for (const i of keys(D.DECOR[g].items)) { const it = D.DECOR[g].items[i]; if (it[1] && !s.owned[i]) l.push([it[1], 'decor', () => C.decorate(s, g, i)]); }
    for (const r of keys(D.RECORDS)) if (!s.records[r]) l.push([D.RECORDS[r].price, 'records', () => C.buyRecord(s, r)]);
    for (const id of C.team(s)) {
      const r = C.room(s, id), g = D.ROOM.grow[r.size - 1]; if (g) l.push([g, 'rooms', () => C.growRoom(s, id)]);
      if (r.items.length < 40) for (const f of keys(D.FURNITURE)) { const x = D.FURNITURE[f]; if (!x.own && x.level <= s.level && !(s.box[f] > 0) && !r.items.some(i => i.id === f)) l.push([x.price, 'furniture', () => C.buyFurniture(s, f) && C.place(s, id, f, 40 + C.rnd() * 160, 10 + C.rnd() * 80, [])]); }
    }
    for (const g of keys(D.SKINS)) for (const k of keys(D.SKINS[g])) if (!s.skins[k] && D.THEMES.kuki[g] !== k) l.push([D.SKINS[g][k][1], 'skins', () => C.setSkin(s, 'kuki', g, k)]);
    return l.sort((a, b) => a[0] - b[0]);
  };
  let where = ''; // walking from the kitchen to the bistro or the garden takes a second
  const act = () => {
    if (C.rushReady(s) && C.dishes(s).filter(d => s.stock[d] > 0).length >= C.dishes(s).length * P.rush) return C.startRush(s, rushes.length && rushes[rushes.length - 1][2] === 0 ? Math.max(1, s.rush.grade - 1) : s.rush.grade);
    if (C.goalDone(s)) return flow('goals', () => C.claimGoal(s));
    const q0 = C.team(s).find(id => s.wish[id] && ['use', 'play', 'pet'].includes(s.wish[id].k)); if (q0) return flow('wishes', () => s.wish[q0].k === 'pet' ? C.petPig(s, q0, []) : C.grant(s, q0, s.wish[q0].k, s.wish[q0].v, []));
    const w = s.tables.findIndex(t => t.phase === 'wait' && s.stock[t.dish] > 0); if (w >= 0) { where = 'bistro'; return C.serve(s, w, []); }
    const lv = () => []; if (keys(s.stations).some(a => flow('levels', () => C.collect(s, a, now, lv())).length)) { where = 'kitchen'; return; }
    const want = s.tables.filter(t => t.phase === 'wait').map(t => t.dish).concat(C.dishes(s).filter(d => (s.stock[d] || 0) < (s.order && s.order.need[d] || 0)), C.dishes(s).filter(d => (s.stock[d] || 0) < 3).reverse());
    const d = want.find(x => !C.whyNot(s, x)); if (d) { where = 'kitchen'; C.cook(s, d, now); let p = 0, bad = 0; for (let i = 0; i < 3; i++) { const r = C.rnd(), n = r < P.hand[0] ? 2 : r < P.hand[0] + P.hand[1] ? 1 : 0; p += n; if (!n) bad++; } C.prepare(s, s.stations[D.DISHES[d].at].jobs.slice(-1)[0], p, bad); return 'hand'; }
    const r = s.plots.findIndex(p => p.crop && C.growth(p, now) >= 1); if (r >= 0) { where = 'garden'; return C.harvest(s, r, now); }
    const f = s.plots.findIndex(p => p.open && !p.crop); if (f >= 0) { where = 'garden'; return C.plant(s, f, C.wantCrop(s), now); }
    if (C.orderReady(s)) return flow('orders', () => C.deliver(s, []));
    if (now - petted > 3e4) { petted = now; return flow('wishes', () => C.petPig(s, C.team(s)[Math.floor(C.rnd() * C.team(s).length)], [])); }
    for (const id of C.team(s)) { const q = s.wish[id]; if (q && q.k !== 'have' && (q.k !== 'snack' || s.veg[q.v] > 0)) return flow('wishes', () => q.k === 'snack' ? C.feedPig(s, id, q.v, []) : q.k === 'pet' ? C.petPig(s, id, []) : C.grant(s, id, q.k, q.v, [])); }
  };
  const buy = () => { if (day < 60) { if (played / 60 - bought > dry) { dry = played / 60 - bought; dryAt = day + 1; } } bought = played / 60; };
  const shop = () => {
    for (let n = 0; n < 6; n++) {
      const u = useful()[0]; if (u && u[0] <= s.coins) { flow(u[1], u[2]); buy(); continue; }
      const p = pretty()[0]; if (p && p[0] <= s.coins * (u ? .2 : 1)) { flow(p[1], p[2]); buy(); continue; }
      break;
    }
    for (const id of C.team(s)) { // "I would like to have..." costs coins, so it is part of the shopping
      const w = s.wish[id], f = w && w.k === 'have' && w.v; if (!f || !(s.box[f] > 0) && D.FURNITURE[f].price > s.coins / 3) continue;
      if (!(s.box[f] > 0)) flow('furniture', () => C.buyFurniture(s, f)); const r = C.room(s, id), old = r.items.filter(i => D.FURNITURE[i.id].kind === D.FURNITURE[f].kind && D.FURNITURE[i.id].kind !== 'toy');
      flow('wishes', () => C.place(s, id, f, 120, 50, []) || old.length && C.takeAway(s, id, old[0].u) && C.place(s, id, f, 120, 50, []));
    }
    if (s.feasts && useful().length === 1) first('only feasts left'); if (!pretty().length) first('everything pretty');
    flow('trophies', () => C.trophies(s)); first('level ' + s.level); for (const p of keys(s.staff)) first(p); if (!C.goal(s)) first('last goal');
  };
  for (; day < days; day++) {
    const start = T0 + day * DAY, before = { ...inn }, had = s.coins;
    for (const h of P.sessions) {
      tick(Math.max(now, start + h * 36e5));
      if (C.presentReady(s, 'd' + day)) flow('present', () => C.openPresent(s, 'd' + day));
      let wait = 0; for (let sec = 0; sec < P.min * 60; sec += .5) { played += .5; tick(now + 500); wait += .5; if (wait >= P.act) { const was = where; wait = act() === 'hand' ? -4 : 0; if (where !== was) wait -= 1; } if (sec % 30 === 0) shop(); }
    }
    for (let m = 0; m < P.minis; m++) flow('minis', () => C.miniReward(s, 'catch', 34, 'd' + day));
    laid += P.cells; while (book < BOOK.length && laid >= SIZE[BOOK[book]]) { laid -= SIZE[BOOK[book]]; const id = 'p' + book; s.art[id] = { b: '', n: 0, done: true }; flow('pictures', () => C.finishPicture(s, id, BOOK[book])); book++; }
    if (P.idle) { for (let q = 0; q < P.idle * 7200; q++) { s.quiet = q > D.QUIET.after * 2; tick(now + 500); } s.quiet = false; }
    shop(); if (s.coins < 0) throw new Error('debt');
    const earned = keys(inn).reduce((n, k) => n + inn[k] - (before[k] || 0), 0);
    log.push({ day: day + 1, level: s.level, coins: s.coins, earned, useful: useful().length, pretty: pretty().length, cosy: C.cosy(s, 'kuki').lv, goal: s.goal, stars: s.stats.recipes || 0, feasts: s.feasts });
  }
  C.rnd = keep; return { name, s, inn, out, log, firsts, rushes, lost, dry, dryAt, hours: played / 3600 };
}
module.exports = { run, PROFILES };

if (require.main === module) {
  const only = process.argv[2], days = +process.argv[3] || 150;
  for (const n of keys(PROFILES)) {
    if (only && only !== n) continue; const r = run(n, days, 7, +process.argv[4]), top = o => keys(o).sort((a, b) => o[b] - o[a]).map(k => `${k} ${o[k]}`).join(', ');
    console.log(`\n== ${n}: ${r.hours.toFixed(1)} h played, level ${r.s.level}, ${r.s.coins} left over`); console.log('in:  ' + top(r.inn)); console.log('out: ' + top(r.out));
    const by = {}; for (const [d, g, n] of r.rushes) (by[g] = by[g] || [0, 0, 0, 0])[n]++; console.log('rush: ' + keys(by).map(g => `${g}: ${by[g].join('/')}`).join(', ') + `; guests that left: ${r.lost} of ${r.lost + r.s.stats.served}`); console.log('longest wait without buying: ' + Math.round(r.dry) + ' min of play, until day ' + r.dryAt);
    console.log('    day  level  coins earned useful pretty   cosy   goal  stars feasts'); for (const l of r.log) if ([1, 2, 3, 5, 7, 10, 14, 21, 30, 45, 60, 90, 105, 120, 130, 150].includes(l.day)) console.log([l.day, l.level, l.coins, l.earned, l.useful, l.pretty, l.cosy, l.goal, l.stars, l.feasts].map(x => String(x).padStart(7)).join(''));
    console.log('first: ' + keys(r.firsts).filter(k => !/level (?!5$|10$|14$|20$|30$|50$)/.test(k)).map(k => `${k}: day ${r.firsts[k][0].toFixed(1)} (${Math.round(r.firsts[k][1])} min)`).join('; '));
  }
}
