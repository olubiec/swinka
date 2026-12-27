// The small daily things: weather, the present of the day, tricks, trophies and the diary.
// No DOM here: tools/qa/bistro-test.js runs this file in node.
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined', D = node ? require('./furniture.js') : root.DATA, C = node ? require('./core.js') : root.CORE;
  const isObj = v => v && typeof v === 'object' && !Array.isArray(v), num = (v, max) => typeof v === 'number' && isFinite(v) && v >= 0 ? Math.min(max, Math.floor(v)) : 0;

  // ---- numbers and texts ----
  D.WEATHER = { minutes: 12, clear: .65, overcast: .2, rain: .15 }; // how long one weather lasts, and how often each comes
  // One present a day, in this order, then from the start again. A missed day costs nothing.
  D.PRESENTS = [{ coins: 40 }, { veg: 'carrot', n: 6 }, { record: 'common' }, { coins: 80 }, { veg: 'parsley', n: 8 }, { coins: 120 }, { record: 'rare' }];
  D.TRICKS = { spin: ['Spin', 1], stand: ['Stand up', 2], popcorn: ['Popcorn', 3], jump: ['Long jump', 4] }; // name, hearts needed
  D.TRICK_REST = 30; // seconds before a trick makes the friendship grow again
  D.TROPHIES = { // name, what it is for, counter, how many, coins
    first_meal: ['First guest', 'Serve a guest', 'served', 1, 20], busy: ['Busy evening', 'Serve 100 guests', 'served', 100, 100], famous: ['Talk of the meadow', 'Serve 1000 guests', 'served', 1000, 500],
    green: ['Green paws', 'Harvest 50 beds', 'harvested', 50, 60], farmer: ['Big harvest', 'Harvest 500 beds', 'harvested', 500, 250], chef: ['Head cook', 'Cook 200 dishes', 'cooked', 200, 150],
    party: ['Party planner', 'Deliver 10 party orders', 'orders', 10, 150], rush: ['Steady paws', 'Get a star in a rush hour', 'rushes', 1, 100], storm: ['Calm in the storm', 'Earn 20 rush stars', 'rushStars', 20, 1500], legend: ['Rush legend', 'Earn 60 rush stars', 'rushStars', 60, 20000], pet: ['Gentle touch', 'Pet a pig', 'petted', 1, 20], cuddle: ['Cuddle master', 'Pet the pigs 100 times', 'petted', 100, 150],
    snack: ['Gourmet pig', 'Give 50 snacks', 'fed', 50, 100], wish: ['Good fairy', 'Make 25 wishes come true', 'wishes', 25, 150], trick: ['Little circus', 'Show 20 tricks', 'tricks', 20, 100],
    decor: ['Interior designer', 'Buy 15 decorations', 'decorBought', 15, 150], home: ['Home sweet home', 'Buy 30 things for the rooms', 'furnBought', 30, 200], crystal: ['Crystal eye', 'Finish 5 crystal pictures', 'pictures', 5, 200],
    records: ['Record hunter', 'Collect 8 records', 'records', 8, 150], shelf: ['Full shelf', 'Collect all 24 records', 'records', 24, 800], days: ['Old friends', 'Open 14 presents', 'presents', 14, 300], team: ['The whole herd', 'Have all 5 pigs', 'hired', 5, 1000]
  };
  // Lines of the diary: [counter of the day, at least, text]. The first lines that fit are used.
  D.DIARY = [
    ['hired', 1, 'Somebody new moved in! We all sniffed noses.'], ['orders', 1, 'We packed a party order. I guarded the cake. Mostly.'], ['pictures', 1, 'A new crystal picture is finished. So shiny.'],
    ['records', 1, 'There is a new record. I danced until my paws hurt.'], ['tricks', 3, 'I practised my tricks. Everybody clapped, I think.'], ['furnBought', 1, 'New things in the rooms! They smell of adventure.'],
    ['wishes', 2, 'My wishes came true today. More than one!'], ['served', 40, 'So many guests. {served} plates went out and came back empty.'], ['fed', 3, 'Snacks, snacks and then a snack.'],
    ['petted', 5, 'I was petted {petted} times. I counted.'], ['harvested', 20, 'The garden was full. {harvested} beds picked.'], ['served', 1, 'We fed {served} guests. Nobody went home hungry.'], ['', 0, 'A quiet day. Hay, naps and more hay.']
  ];

  // ---- weather: the same for everybody at the same time, nothing to save ----
  const roll = n => { let h = (n * 2654435761) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; h = Math.imul(h, 3266489917) >>> 0; return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  C.weather = now => { const v = roll(Math.floor(now / 60000 / D.WEATHER.minutes)); return v < D.WEATHER.clear ? 'clear' : v < D.WEATHER.clear + D.WEATHER.overcast ? 'overcast' : 'rain'; };

  // ---- the present of the day ----
  C.presentReady = (s, day) => s.present.day !== day;
  C.openPresent = (s, day) => {
    if (!C.presentReady(s, day)) return null;
    const p = D.PRESENTS[s.present.n % D.PRESENTS.length], got = { ...p }; s.present = { day, n: s.present.n + 1 }; C.stat(s, 'presents');
    if (p.record) { const l = Object.keys(D.RECORDS).filter(r => !s.records[r] && D.RECORDS[r].rarity === p.record); if (l.length) { got.record = l[Math.floor(C.rnd() * l.length)]; s.records[got.record] = 1; C.stat(s, 'records'); return got; } delete got.record; got.coins = D.RECORD_PRICE[p.record]; }
    if (got.veg) s.veg[got.veg] = Math.min(D.VEG_CAP, (s.veg[got.veg] || 0) + got.n); else s.coins += got.coins;
    return got;
  };

  // ---- tricks ----
  C.hasTrick = (s, id, t) => C.team(s).includes(id) && (s.bond[id] || 0) >= D.FRIEND_STEPS[D.TRICKS[t][1] - 1];
  const rest = {};
  C.trick = (s, id, t, ev) => { if (!D.TRICKS[t] || !C.hasTrick(s, id, t)) return false; C.stat(s, 'tricks'); if (!(s.t - rest[id] < D.TRICK_REST * 1000)) { rest[id] = s.t; C.addBond(s, id, 1, ev); } return true; };

  // ---- trophies ----
  C.trophies = s => { const l = []; for (const k of Object.keys(D.TROPHIES)) { const t = D.TROPHIES[k]; if (!s.trophies[k] && C.count(s, t[2]) >= t[3]) { s.trophies[k] = 1; s.coins += t[4]; l.push(k); } } return l; };
  C.count = (s, what) => what === 'records' ? Object.keys(s.records).length : what === 'hired' ? C.team(s).length : s.stats[what] || 0;

  // ---- the diary: one page for every day that was played ----
  const KEEP = 60, COUNT = ['hired', 'orders', 'pictures', 'records', 'tricks', 'furnBought', 'wishes', 'served', 'fed', 'petted', 'harvested'];
  C.page = s => { const d = {}; for (const k of COUNT) d[k] = Math.max(0, (s.stats[k] || 0) - (s.diary.from[k] || 0)); return D.DIARY.filter(l => !l[0] || d[l[0]] >= l[1]).filter((l, i) => i < 2 && (l[0] || i === 0)).map(l => l[2].replace(/\{(\w+)\}/g, (_, k) => d[k])).join(' '); };
  C.writer = s => { const t = C.team(s), l = s.diary.pages[s.diary.pages.length - 1]; return t[(l ? t.indexOf(l[1]) + 1 : 0) % t.length]; }; // the pigs take turns
  C.newDay = (s, day) => {
    const b = s.diary; if (b.day === day) return false;
    if (b.day) { b.pages.push([b.day, C.writer(s), C.page(s)]); if (b.pages.length > KEEP) b.pages.shift(); }
    b.day = day; b.from = {}; for (const k of COUNT) b.from[k] = s.stats[k] || 0; return true;
  };

  C.newDaily = s => { s.present = { day: '', n: 0 }; s.trophies = {}; s.diary = { day: '', from: {}, pages: [] }; };
  C.loadDaily = (s, raw) => {
    const str = v => typeof v === 'string' ? v.slice(0, 200) : '';
    if (isObj(raw.present)) s.present = { day: str(raw.present.day), n: num(raw.present.n, 1e6) };
    if (isObj(raw.trophies)) for (const k of Object.keys(D.TROPHIES)) if (raw.trophies[k]) s.trophies[k] = 1;
    const b = raw.diary; if (!isObj(b)) return; s.diary.day = str(b.day);
    if (isObj(b.from)) for (const k of COUNT) s.diary.from[k] = num(b.from[k], 1e12);
    if (Array.isArray(b.pages)) s.diary.pages = b.pages.filter(p => Array.isArray(p) && D.STAFF[p[1]] && str(p[2])).slice(-KEEP).map(p => [str(p[0]), p[1], str(p[2])].map(v => v.replace(/[<>&"]/g, '')));
  };
})(typeof window !== 'undefined' ? window : globalThis);
