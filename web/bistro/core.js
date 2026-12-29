// Game rules. No DOM here: tools/qa/bistro-test.js runs this file in node.
(function (root) {
  'use strict';
  const D = typeof module !== 'undefined' ? require('./data.js') : root.DATA;
  if (typeof module !== 'undefined') require('./records.js');
  const keys = Object.keys;
  const C = { rnd: Math.random };

  C.newState = now => { const s = fresh(now); C.newRooms(s); C.newDaily(s); return s; };
  const fresh = now => ({
    v: 1, t: now, since: now, coins: 30, xp: 0, level: 1,
    veg: { carrot: 2, romaine_lettuce: 2 }, stock: {},
    plots: Array.from({ length: 12 }, (_, i) => ({ open: i < 3, crop: null, start: 0 })),
    stations: { board: { lv: 1, jobs: [] }, pot: { lv: 1, jobs: [] }, oven: { lv: 1, jobs: [] } },
    tables: Array.from({ length: 6 }, (_, i) => ({ open: i < 2, phase: 'empty', e: 0 })),
    staff: {}, duty: {}, train: {}, walk: { kuki: true }, spot: {}, bond: {}, timers: {}, spawn: 2, friends: {}, stats: {}, goal: 0, order: null, orderAt: 0, seen: 0, recipes: {}, feasts: 0, ordersMade: 0, rush: { grade: 1, best: {}, at: 0, on: null },
    owned: {}, decor: { wallpaper: 'wallpaper_cream', floor: 'floor_wood', table: 'table_wood', cushion: 'cushion_red', lights: 'none', hearth: 'bookshelf', corner: 'plant_fern', wall: 'picture_carrot', rug: 'rug_stripes', candle: 'candle_on', path: 'lantern_garden_on', yard: 'flowerbed_tulip' },
    dark: {}, // lamps that are switched off, by decoration group
    light: { time: 'auto', tone: 'warm', dim: 1, glow: 1, flicker: true },
    records: { s1_poranek: 1 }, music: { rec: 's1_poranek', player: 'player_turntable', vol: .5, shuffle: false, repeat: false }, told: {},
    art: {}, framed: null, mini: { day: '', n: 0, best: {} }, seed: 'carrot',
    settings: { music: true, sound: true, hand: true }, news: D.NEWS.v
  });

  const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
  const num = (v, d, max) => typeof v === 'number' && isFinite(v) && v >= 0 ? Math.min(v, max || 1e12) : d;
  const counts = (v, known, cap) => { const o = {}; if (isObj(v)) for (const k of keys(v)) if (!known || known[k]) o[k] = Math.floor(num(v[k], 0, cap)); return o; };
  // Builds a valid state from anything: an old save, a hand-edited one, or rubbish.
  C.load = (raw, now) => {
    const s = C.newState(now);
    if (!isObj(raw)) return s;
    s.t = num(raw.t, now, 1e14); s.since = Math.min(now, num(raw.since, now, 1e14)); s.coins = Math.floor(num(raw.coins, 30)); s.xp = num(raw.xp, 0);
    s.level = Math.max(1, Math.floor(num(raw.level, 1, 999))); s.xp = Math.min(s.xp, C.xpNeed(s.level));
    s.veg = counts(raw.veg, D.CROPS, D.VEG_CAP); s.stock = counts(raw.stock, D.DISHES, D.STOCK_CAP);
    s.stats = counts(raw.stats); s.friends = counts(raw.friends, D.GUESTS);
    s.goal = Math.floor(num(raw.goal, 0, D.GOALS.length)); s.ordersMade = num(raw.ordersMade, 0);
    s.plots.forEach((p, i) => {
      const r = raw.plots && raw.plots[i]; if (!isObj(r)) return;
      p.open = p.open || !!r.open;
      if (p.open && D.CROPS[r.crop]) { p.crop = r.crop; p.start = Math.min(num(r.start, now, 1e14), now); }
    });
    for (const k of keys(s.stations)) {
      const r = isObj(raw.stations) && raw.stations[k]; if (!isObj(r)) continue;
      const st = s.stations[k]; st.lv = Math.max(1, Math.floor(num(r.lv, 1, 5)));
      if (Array.isArray(r.jobs)) st.jobs = r.jobs.filter(j => isObj(j) && D.DISHES[j.dish] && D.DISHES[j.dish].at === k).slice(0, C.slots(s, k)).map(j => ({ dish: j.dish, start: Math.min(num(j.start, now, 1e14), now), dur: num(j.dur, 5, 600), extra: j.extra > 0 ? D.PREP.extra : j.extra < 0 ? -D.PREP.botch : 0, stirred: num(j.stirred, 0, 600) }));
    }
    s.tables.forEach((t, i) => { if (raw.tables && raw.tables[i] && raw.tables[i].open) t.open = true; });
    s.recipes = counts(raw.recipes, D.DISHES, D.RECIPE.cost.length); s.feasts = Math.floor(num(raw.feasts, 0, 200));
    if (isObj(raw.staff)) for (const k of keys(D.STAFF)) { const lv = Math.floor(num(raw.staff[k], 0, 3)); if (lv) s.staff[k] = lv; }
    if (isObj(raw.duty)) for (const k of keys(D.STAFF)) if (s.staff[k] && D.DUTIES[raw.duty[k]]) s.duty[k] = raw.duty[k];
    if (isObj(raw.train)) for (const k of keys(D.DUTIES)) for (const kind of ['speed', 'strength', 'skill']) {
      for (let n = Math.floor(num(isObj(raw.train[k]) ? raw.train[k][kind] : 0, 0, 9)); n > 0 && C.train(s, k, kind, 1); n--);
    }
    if (isObj(raw.walk)) { s.walk = {}; for (const k of keys(raw.walk)) if (raw.walk[k] && C.team(s).includes(k)) s.walk[k] = true; }
    if (isObj(raw.spot)) for (const k of keys(raw.spot)) if (D.STAFF[k] && ['room', 'garden', 'kitchen', 'bistro'].includes(raw.spot[k])) s.spot[k] = raw.spot[k];
    s.bond = counts(raw.bond, D.STAFF);
    if (isObj(raw.owned)) for (const g of keys(D.DECOR)) for (const id of keys(D.DECOR[g].items)) if (raw.owned[id]) s.owned[id] = 1;
    if (isObj(raw.dark)) for (const g of D.LAMP_SPOTS) if (raw.dark[g]) s.dark[g] = 1;
    if (s.dark.candle) { for (let i = 0; i < 6; i++) s.dark['candle_' + i] = 1; delete s.dark.candle; }
    if (s.dark.path) { for (let i = 0; i < 4; i++) s.dark['path_' + i] = 1; delete s.dark.path; }
    if (s.dark.lights && raw.decor && raw.decor.lights === 'pendant') { for (let i = 0; i < 3; i++) s.dark['lights_' + i] = 1; delete s.dark.lights; }
    if (isObj(raw.decor)) for (const g of keys(D.DECOR)) { const it = D.DECOR[g].items[raw.decor[g]]; if (it && (!it[1] || s.owned[raw.decor[g]])) s.decor[g] = raw.decor[g]; }
    if (isObj(raw.order) && isObj(raw.order.need) && keys(raw.order.need).length && keys(raw.order.need).every(k => D.DISHES[k])) s.order = { need: counts(raw.order.need, D.DISHES, D.STOCK_CAP), coins: num(raw.order.coins, 50), who: D.GUESTS[raw.order.who] ? raw.order.who : 'olive' };
    s.seen = num(raw.seen, 0, 1e14);
    s.news = typeof raw.news === 'string' ? raw.news.slice(0, 20) : '';
    if (isObj(raw.rush)) { const r = raw.rush, b = counts(r.best, null, 3); s.rush.grade = Math.max(1, Math.floor(num(r.grade, 1, D.RUSH.grades))); for (let g = 1; g <= s.rush.grade; g++) if (b[g]) s.rush.best[g] = b[g]; s.rush.at = Math.min(num(r.at, 0, 1e14), now + D.RUSH.rest * 1000); }
    s.orderAt = Math.min(num(raw.orderAt, 0, 1e14), now + D.ORDER.next * 1000);
    if (isObj(raw.art)) for (const k of keys(raw.art)) if (isObj(raw.art[k])) { const a = raw.art[k], b = typeof a.b === 'string' && a.b.length < 4000 ? a.b : ''; if (a.done || b) s.art[k] = { b: a.done ? '' : b, n: num(a.n, 0), done: !!a.done, paid: !!a.done }; }
    C.loadRooms(s, raw); C.loadDaily(s, raw);
    if (!isObj(raw.rooms)) { let n = s.goal; s.goal = D.GOALS.findIndex(g => !g.room && n-- === 0); if (s.goal < 0) s.goal = D.GOALS.length; } // saves from before the rooms had fewer goals
    s.framed = typeof raw.framed === 'string' ? raw.framed : null;
    if (isObj(raw.mini)) s.mini = { day: String(raw.mini.day || ''), n: num(raw.mini.n, 0), best: counts(raw.mini.best) };
    if (keys(D.CROPS).includes(raw.seed) && D.CROPS[raw.seed].level <= s.level) s.seed = raw.seed;
    if (isObj(raw.told)) for (const k of keys(D.STAFF)) if (raw.told[k]) s.told[k] = 1;
    if (isObj(raw.records)) for (const k of keys(D.RECORDS)) if (raw.records[k]) s.records[k] = 1;
    if (isObj(raw.music)) { const m = raw.music; s.music.vol = num(m.vol, .5, 1); s.music.shuffle = !!m.shuffle; s.music.repeat = !!m.repeat; if (s.records[m.rec]) s.music.rec = m.rec; if (C.players(s).includes(m.player)) s.music.player = m.player; }
    // guests who were eating when the game was closed left their coins on the table
    if (Array.isArray(raw.tables)) for (const t of raw.tables) if (isObj(t) && t.phase === 'eat' && D.DISHES[t.dish] && D.GUESTS[t.guest]) { s.coins += C.pay(s, t); s.friends[t.guest] = (s.friends[t.guest] || 0) + 1; }
    if (isObj(raw.settings)) { s.settings.music = raw.settings.music !== false; s.settings.sound = raw.settings.sound !== false; s.settings.hand = raw.settings.hand !== false; }
    if (isObj(raw.light)) {
      const l = raw.light;
      if (keys(D.LIGHT_MODES).includes(l.time)) s.light.time = l.time;
      if (keys(D.LIGHT_TONES).includes(l.tone)) s.light.tone = l.tone;
      if (typeof l.dim === 'number' && isFinite(l.dim)) s.light.dim = Math.max(.25, Math.min(1.5, l.dim));
      if (typeof l.glow === 'number' && isFinite(l.glow)) s.light.glow = Math.max(.5, Math.min(1.5, l.glow));
      s.light.flicker = l.flicker !== false;
    }
    if (raw.migratedDesktop) s.migratedDesktop = 1;
    return s;
  };

  const stat = (s, k, n) => { s.stats[k] = (s.stats[k] || 0) + (n == null ? 1 : n); }; C.stat = stat;
  C.xpNeed = lv => Math.round(D.XP_BASE * Math.pow(lv, D.XP_POW)) + 6;
  C.addXp = (s, n, ev) => {
    s.xp += n;
    while (s.xp >= C.xpNeed(s.level)) {
      s.xp -= C.xpNeed(s.level); s.level++;
      const coins = 20 + s.level * 10; s.coins += coins;
      ev && ev.push({ type: 'level', level: s.level, coins });
    }
  };
  C.pigSpot = (s, id) => (s.spot && ['room', 'garden', 'kitchen', 'bistro'].includes(s.spot[id])) ? s.spot[id] : s.staff[id] ? D.DUTIES[C.dutyOf(s, id)].place : id === 'kuki' ? 'room' : id === 'ned' ? 'kitchen' : 'bistro';

  // ---- the duty board ----
  const home = id => keys(D.DUTIES).find(k => D.DUTIES[k].home === id);
  const known = duty => keys(D.DUTIES).includes(duty);
  C.dutyOf = (s, id) => (s.duty && known(s.duty[id])) ? s.duty[id] : home(id);
  C.onDuty = (s, duty) => keys(D.STAFF).filter(id => s.staff[id] && C.dutyOf(s, id) === duty);
  C.setDuty = (s, id, duty) => {
    if (!keys(D.STAFF).includes(id) || !s.staff[id] || !known(duty) || C.dutyOf(s, id) === duty) return false;
    if (duty === home(id)) delete s.duty[id]; else s.duty[id] = duty;
    delete s.spot[id]; s.timers[id] = 0; stat(s, 'duties'); return true;
  };
  const trained = (s, duty, kind) => (s.train[duty] && s.train[duty][kind]) || 0; C.trained = trained;
  C.points = s => keys(D.STAFF).reduce((n, id) => n + Math.max(0, (s.staff[id] || 0) - 1), 0);
  C.freePoints = s => C.points(s) - keys(s.train).reduce((n, k) => n + trained(s, k, 'speed') + trained(s, k, 'skill') + trained(s, k, 'strength') * D.ROTA.strengthCost, 0);
  C.train = (s, duty, kind, by) => {
    const R = D.ROTA, d = known(duty) && D.DUTIES[duty]; if (!d || !(d.active ? ['speed', 'strength'] : ['skill']).includes(kind)) return false;
    const v = trained(s, duty, kind) + by;
    if (v < 0 || v > R[kind + 'Max'] || (by > 0 && C.freePoints(s) < by * (kind === 'strength' ? R.strengthCost : 1))) return false;
    const d0 = s.train[duty] = s.train[duty] || {};
    if (v) d0[kind] = v; else delete d0[kind];
    if (!Object.keys(d0).length) delete s.train[duty];
    return true;
  };
  // seconds between two turns of a pig at an active duty, and how many jobs it does in one turn
  C.interval = (s, id) => { const k = C.dutyOf(s, id), p = D.STAFF[D.DUTIES[k].home]; return p.every[s.staff[id] - 1] * (D.DUTIES[k].home === id ? 1 : D.ROTA.away) / C.boost(s, id) / (1 + D.ROTA.speed * trained(s, k, 'speed')); };
  C.jobsPerTurn = (s, duty) => 1 + trained(s, duty, 'strength');
  // till and door: the strongest pig counts in full, every further one in part
  const bonus = (s, duty, of) => C.onDuty(s, duty).map(id => of(s.staff[id], id) * (D.DUTIES[duty].home === id ? 1 : D.ROTA.awayBonus)).sort((a, b) => b - a).reduce((n, v, i) => n + v * (i ? D.ROTA.second : 1), 0);
  const skill = (s, duty) => 1 + D.ROTA.skill * trained(s, duty, 'skill');
  C.setSpot = (s, id, place) => { if (!['room', 'garden', 'kitchen', 'bistro'].includes(place)) return false; s.spot = s.spot || {}; s.spot[id] = place; return true; };
  C.fame = s => Math.max(0, s.level - D.FAME.from) * D.FAME.charm;
  C.charm = s => { let n = s.feasts * D.FEAST.charm + C.fame(s); for (const g of keys(D.DECOR)) n += D.DECOR[g].items[s.decor[g]][2]; return n; };
  C.dishes = s => keys(D.DISHES).filter(k => D.DISHES[k].level <= s.level);
  C.crops = s => keys(D.CROPS).filter(k => D.CROPS[k].level <= s.level);
  C.stationOpen = (s, k) => s.level >= (D.STATIONS[k].level || 1);
  C.slots = (s, k) => D.STATION_SLOTS[s.stations[k].lv - 1];

  // ---- garden ----
  C.growth = (p, now) => p.crop ? Math.min(1, Math.max(0, (now - p.start) / 1000 / D.CROPS[p.crop].time)) : 0;
  C.plant = (s, i, crop, now) => {
    const p = s.plots[i];
    if (!p || !p.open || p.crop || !D.CROPS[crop] || D.CROPS[crop].level > s.level) return false;
    p.crop = crop; p.start = now; stat(s, 'planted'); return true;
  };
  C.harvest = (s, i, now) => {
    const p = s.plots[i];
    if (!p || C.growth(p, now) < 1) return null;
    const crop = p.crop; p.crop = null;
    s.veg[crop] = Math.min(D.VEG_CAP, (s.veg[crop] || 0) + D.CROP_YIELD); stat(s, 'harvested');
    return crop;
  };
  C.nextPlot = s => s.plots.findIndex(p => !p.open);
  C.buyPlot = s => {
    const i = C.nextPlot(s);
    if (i < 0 || s.coins < D.PLOT_COST[i]) return false;
    s.coins -= D.PLOT_COST[i]; s.plots[i].open = true; stat(s, 'plotsBought'); return true;
  };

  // ---- kitchen ----
  C.pending = (s, dish) => s.stations[D.DISHES[dish].at].jobs.reduce((n, j) => n + (j.dish === dish ? C.portions(j) : 0), 0);
  C.portions = j => D.PORTIONS + (j.extra || 0);
  C.whyNot = (s, dish) => {
    const d = D.DISHES[dish];
    if (!d || d.level > s.level) return 'locked';
    if (!C.stationOpen(s, d.at)) return 'locked';
    if (s.stations[d.at].jobs.length >= C.slots(s, d.at)) return 'busy';
    if ((s.stock[dish] || 0) + C.pending(s, dish) + D.PORTIONS > D.STOCK_CAP) return 'full';
    for (const v of keys(d.need)) if ((s.veg[v] || 0) < d.need[v]) return 'veg';
    return '';
  };
  C.cook = (s, dish, now) => {
    if (C.whyNot(s, dish)) return false;
    const d = D.DISHES[dish], st = s.stations[d.at];
    for (const v of keys(d.need)) s.veg[v] -= d.need[v];
    st.jobs.push({ dish, start: now, dur: d.time / D.STATION_SPEED[st.lv - 1] });
    return true;
  };
  // cooking by hand: every step is a small game, 0 to 2 points each, see D.PREP
  const lvl = dish => D.DISHES[dish].level;
  C.prepSpeed = (dish, step) => D.PREP.speed + D.PREP.step * step + D.PREP.level * lvl(dish);
  C.prepGold = (s, dish) => D.PREP.perfect + C.stars(s, dish) * D.PREP.star;
  C.prepPoints = (x, mid, gold) => { const d = Math.abs(x - mid) * 2; return d <= gold ? 2 : d <= D.PREP.good ? 1 : 0; };
  C.beatNew = (s, dish) => {
    const B = D.PREP.beat, n = B.notes + Math.floor(lvl(dish) / B.every), room = .8 - B.gap * (n - 1), at = [];
    for (let i = 0; i < n; i++) at.push(C.rnd() * room);
    return { notes: at.sort((a, b) => a - b).map((v, i) => .15 + v + i * B.gap), hit: [], stray: 0, window: B.window + C.stars(s, dish) * B.star, speed: B.speed + B.level * lvl(dish) };
  };
  C.beatTap = (g, x) => { const i = g.notes.findIndex((v, k) => !g.hit.includes(k) && Math.abs(v - x) <= g.window); if (i < 0) g.stray++; else g.hit.push(i); return i; };
  C.beatPoints = g => { const n = g.hit.length - g.stray; return n >= g.notes.length ? 2 : n >= g.notes.length - 1 ? 1 : 0; };
  C.heatNew = (s, dish) => {
    const H = D.PREP.heat;
    return { x: .3, v: 0, t: 0, in: 0, under: 0, over: 0, phase: C.rnd() * Math.PI * 2, w: H.wave + H.waveLevel * lvl(dish), zone: Math.max(H.min, H.zone - H.level * lvl(dish) + H.star * C.stars(s, dish)) };
  };
  C.heatMid = g => .5 + D.PREP.heat.swing * Math.sin(g.t * g.w + g.phase);
  C.heatStep = (g, hold, dt) => { // returns true when the time is up
    const H = D.PREP.heat;
    g.v = (g.v + (hold ? H.lift : -H.lift) * dt) * Math.pow(.1, dt); g.x += g.v * dt;
    if (g.x < 0 || g.x > 1) { g.x = g.x < 0 ? 0 : 1; g.v = 0; }
    g.t += dt;
    if (g.t > H.grace) { const off = g.x - C.heatMid(g); if (Math.abs(off) <= g.zone / 2) g.in += dt; else if (off > 0) g.over += dt; else g.under += dt; }
    return g.t >= H.grace + H.len;
  };
  C.heatPoints = g => { const v = g.in / D.PREP.heat.len; return v >= D.PREP.heat.gold ? 2 : v >= D.PREP.heat.ok ? 1 : 0; };
  C.orderNew = (s, dish) => {
    const O = D.PREP.order, n = O.n + Math.floor(lvl(dish) / O.every), mine = keys(D.DISHES[dish].need), others = keys(D.CROPS).filter(v => !mine.includes(v));
    const pick = l => l.splice(Math.floor(C.rnd() * l.length), 1)[0], items = mine.slice(0, 4);
    while (items.length < 4) items.push(pick(others));
    const seq = []; for (let i = 0; i < n; i++) { const free = items.filter(v => v !== seq[i - 1]); seq.push(free[Math.floor(C.rnd() * free.length)]); }
    return { items: items.sort(), seq, at: 0, bad: 0, show: O.show + O.each * n + O.star * C.stars(s, dish) };
  };
  C.orderTap = (g, v) => { if (g.at >= g.seq.length) return false; const ok = g.seq[g.at] === v; if (ok) g.at++; else g.bad++; return ok; };
  C.orderPoints = g => g.at < g.seq.length ? 0 : g.bad === 0 ? 2 : g.bad === 1 ? 1 : 0;
  // which way a failed step went: 0 too little, 1 too much (see D.PREP.flaws)
  C.flaw = (kind, g, x, mid) => kind === 'stop' ? +(x > mid) : kind === 'beat' ? +(g.stray > g.notes.length - g.hit.length) : kind === 'heat' ? +(g.over > g.under) : 0;
  C.prepare = (s, job, points, failed) => {
    if (job.hand) return ''; job.hand = true;
    if (failed >= D.PREP.botchAt) {
      if (s.stations[D.DISHES[job.dish].at].jobs.includes(job)) job.extra = -D.PREP.botch;
      else s.stock[job.dish] = Math.max(0, (s.stock[job.dish] || 0) - D.PREP.botch);
      return 'botched';
    }
    const best = points >= D.PREP.best; if (points < D.PREP.fine) return 'plain';
    if (s.stations[D.DISHES[job.dish].at].jobs.includes(job)) { job.dur *= D.PREP.faster; if (best) job.extra = D.PREP.extra; }
    else if (best) s.stock[job.dish] = Math.min(D.STOCK_CAP, (s.stock[job.dish] || 0) + D.PREP.extra); // a helper took it off the stove already
    if (best) stat(s, 'perfect'); return best ? 'perfect' : 'good';
  };
  C.jobProgress = (j, now) => Math.min(1, Math.max(0, (now - j.start) / 1000 / j.dur));
  C.stir = (s, at) => {
    const j = s.stations[at].jobs.find(x => C.jobProgress(x, s.t) < 1 && (x.stirred || 0) < x.dur * D.STIR.max);
    if (!j) return false;
    const by = Math.min(D.STIR.step, j.dur * D.STIR.max - (j.stirred || 0)); j.stirred = (j.stirred || 0) + by; j.start -= by * 1000; return true;
  };
  C.collect = (s, at, now, ev) => {
    const st = s.stations[at], done = st.jobs.filter(j => C.jobProgress(j, now) >= 1);
    if (!done.length) return [];
    st.jobs = st.jobs.filter(j => !done.includes(j));
    for (const j of done) {
      s.stock[j.dish] = Math.min(D.STOCK_CAP, (s.stock[j.dish] || 0) + C.portions(j));
      stat(s, 'cooked'); stat(s, 'dish_' + j.dish); stat(s, 'at_' + at); C.addXp(s, 1 + Math.floor(D.DISHES[j.dish].price / 14), ev);
    }
    return done.map(j => j.dish);
  };
  C.upgradeStation = (s, at) => {
    const st = s.stations[at], cost = D.UPGRADE_COST[st.lv - 1];
    if (!cost || s.coins < cost || !C.stationOpen(s, at)) return false;
    s.coins -= cost; st.lv++; stat(s, 'upgrades'); return true;
  };

  // ---- recipe stars: a dish that was cooked often enough can be perfected for coins and sells for more ----
  C.stars = (s, d) => s.recipes[d] || 0;
  C.price = (s, d) => D.DISHES[d].price * (1 + C.stars(s, d) * D.RECIPE.more);
  C.starCost = (s, d) => { const c = D.RECIPE.cost[C.stars(s, d)]; return c ? Math.round(D.DISHES[d].price * c / 10) * 10 : 0; };
  C.starReady = (s, d) => !!C.starCost(s, d) && D.DISHES[d].level <= s.level && (s.stats['dish_' + d] || 0) >= D.RECIPE.cooked[C.stars(s, d)];
  C.perfect = (s, d) => { if (!D.DISHES[d] || !C.starReady(s, d) || s.coins < C.starCost(s, d)) return false; s.coins -= C.starCost(s, d); s.recipes[d] = C.stars(s, d) + 1; stat(s, 'recipes'); return true; };
  C.feastCost = s => Math.round(D.FEAST.cost * (1 + D.FEAST.grow * s.feasts) / 500) * 500;
  C.feast = s => { const c = C.feastCost(s); if (s.level < D.FEAST.level || s.coins < c || s.feasts >= 200) return false; s.coins -= c; s.feasts++; stat(s, 'feasts'); return true; };

  // ---- guests ----
  C.hearts = (s, g) => { const v = s.friends[g] || 0; return D.FRIEND_STEPS.filter(x => v >= x).length; };
  C.pickDish = (s, guest, rush) => {
    const list = C.dishes(s).filter(d => C.stationOpen(s, D.DISHES[d].at)), w = [];
    const newest = Math.max(...list.map(d => D.DISHES[d].level));
    for (const d of list) {
      let x = 1 + (D.DISHES[d].level >= newest - 2 ? 1 : 0);
      if (rush) { /* anything on the menu */ } else if ((s.stock[d] || 0) > 0) x += 3; else if (C.pending(s, d)) x += 2;
      if (D.GUESTS[guest].fav === d) x += 2;
      w.push(x);
    }
    let r = C.rnd() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < list.length; i++) { r -= w[i]; if (r <= 0) return list[i]; }
    return list[0];
  };
  const host = s => bonus(s, 'door', (lv, id) => D.STAFF.racuch.host[lv - 1] * C.boost(s, id)) * skill(s, 'door');
  C.tipBonus = s => bonus(s, 'till', (lv, id) => D.STAFF.james.tip[lv - 1] * C.boost(s, id)) * skill(s, 'till');
  C.patience = s => (D.PATIENCE + C.charm(s)) * (1 + host(s));
  C.spawnEvery = s => D.SPAWN * (s.quiet ? D.QUIET.slower : 1) / (1 + C.charm(s) / D.TIP.crowd + host(s));
  C.pay = (s, t) => {
    const fav = D.GUESTS[t.guest].fav === t.dish;
    const tip = C.charm(s) / D.TIP.charm + C.tipBonus(s) + C.hearts(s, t.guest) * D.TIP.heart + (fav ? D.TIP.fav : 0) + (t.quick ? D.QUICK.tip : 0);
    return Math.round(C.price(s, t.dish) * (1 + tip));
  };
  C.serve = (s, i, ev, helper) => {
    const t = s.tables[i];
    if (!t || t.phase !== 'wait' || !(s.stock[t.dish] > 0)) return false;
    s.stock[t.dish]--; t.quick = !helper && t.left > t.max * D.QUICK.part; t.phase = 'eat'; t.e = 0; stat(s, 'served');
    ev && ev.push({ type: 'serve', table: i, dish: t.dish });
    return true;
  };
  C.buyTable = s => {
    const i = s.tables.findIndex(t => !t.open);
    if (i < 0 || s.level < D.TABLE_LEVEL[i] || s.coins < D.TABLE_COST[i]) return false;
    s.coins -= D.TABLE_COST[i]; s.tables[i].open = true; stat(s, 'tablesBought'); return true;
  };

  // ---- rush hour ----
  const ramp = (r, g) => { const v = r[0] + r[1] * (g - 1); return r[1] < 0 ? Math.max(r[2], v) : v; };
  C.rushPlan = (s, g) => { const l = C.dishes(s), R = D.RUSH, n = R.guests[0] + R.guests[1] * g, avg = l.reduce((a, d) => a + C.price(s, d), 0) / l.length; return { n, every: ramp(R.every, g), patience: ramp(R.patience, g) * Math.sqrt(C.patience(s) / D.PATIENCE), need: R.need.map(p => Math.ceil(n * p)), pay: R.pay.map(p => Math.round(avg * n * p / 5) * 5) }; };
  C.rushReady = s => s.level >= D.RUSH.level && !s.rush.on && s.t >= s.rush.at;
  C.startRush = (s, g) => { if (!C.rushReady(s) || !(g >= 1 && g <= s.rush.grade)) return false; s.rush.on = { grade: g, come: C.rushPlan(s, g).n, ok: 0, lost: 0 }; s.spawn = 1.5; return true; };
  const endRush = (s, ev) => {
    const r = s.rush, o = r.on, p = C.rushPlan(s, o.grade), stars = p.need.filter(n => o.ok >= n).length, coins = stars ? p.pay[stars - 1] : 0, was = r.best[o.grade] || 0, up = o.grade === r.grade && stars >= D.RUSH.pass && r.grade < D.RUSH.grades;
    r.on = null; r.at = s.t + (stars ? D.RUSH.rest : D.RUSH.again) * 1000; s.coins += coins; if (stars) stat(s, 'rushes'); if (stars > was) { r.best[o.grade] = stars; stat(s, 'rushStars', stars - was); } if (up) r.grade++;
    ev.push({ type: 'rush', grade: o.grade, ok: o.ok, n: p.n, stars, coins, up });
  };

  // ---- staff, decor, goals, orders ----
  // The pigs come one after another: Kuki lives here from the start, then Ned, James, Glen and Racuch.
  C.team = s => keys(D.STAFF).filter(id => id === 'kuki' || s.staff[id]);
  C.nextPig = s => keys(D.STAFF).find(id => !s.staff[id]) || null;
  // When a pig arrives, and how long that is from now (0 = already here).
  C.arrival = (s, id) => s.since + D.ARRIVALS[id] * 864e5;
  C.waitFor = (s, id, now) => s.staff[id] ? 0 : Math.max(0, C.arrival(s, id) - now);
  C.canHire = (s, id) => { const p = D.STAFF[id], lv = s.staff[id] || 0; if (!p || lv > 2) return false; if (lv) return s.level >= p.level; return C.nextPig(s) === id && (D.ARRIVALS[id] ? !C.waitFor(s, id, s.t) : s.level >= p.level); };
  C.atDoor = s => { const id = C.nextPig(s); return id && id !== 'kuki' && C.canHire(s, id) ? id : null; };
  C.countdown = ms => { if (!(ms > 0) || !isFinite(ms)) return 'Ready'; const m = Math.floor(ms / 6e4), d = Math.floor(m / 1440), h = Math.floor(m / 60) % 24; return d ? `${d}d ${h}h ${m % 60}m` : h ? `${h}h ${m % 60}m` : m ? m + 'm' : '<1m'; };

  // ---- music ----
  C.players = s => keys(D.PLAYERS).filter(p => p === 'player_turntable' || s.owned[p + '_on'] || s.box[p + '_on'] > 0 || keys(s.rooms).some(r => s.rooms[r].items.some(i => i.id === p + '_on')));
  C.buyRecord = (s, id) => { const r = D.RECORDS[id]; if (!r || s.records[id] || s.coins < r.price) return false; s.coins -= r.price; s.records[id] = 1; stat(s, 'records'); return true; };
  C.nextRecord = (s, by) => { const l = keys(D.RECORDS).filter(r => s.records[r]), i = l.indexOf(s.music.rec); if (l.length < 2) return l[0]; if (s.music.shuffle) { const o = l.filter(r => r !== s.music.rec); return o[Math.floor(C.rnd() * o.length)]; } return l[(i + by + l.length) % l.length]; };

  C.WALKERS = 2;
  C.setWalk = (s, id, on) => { if (!C.team(s).includes(id)) return false; if (!on) { delete s.walk[id]; return true; } if (keys(s.walk).length >= C.WALKERS && !s.walk[id]) return false; s.walk[id] = true; return true; };
  C.feedPig = (s, id, veg, ev) => { if (!C.team(s).includes(id) || !(s.veg[veg] > 0)) return false; s.veg[veg]--; C.addBond(s, id, 2, ev); stat(s, 'fed'); C.grant(s, id, 'snack', veg, ev); return true; };
  C.petPig = (s, id, ev) => { C.addBond(s, id, 1, ev); stat(s, 'petted'); C.grant(s, id, 'pet', '', ev); };
  C.hire = (s, id) => {
    const p = D.STAFF[id], lv = s.staff[id] || 0;
    if (!C.canHire(s, id) || s.coins < p.cost[lv]) return false;
    s.coins -= p.cost[lv]; s.staff[id] = lv + 1; if (!lv) stat(s, 'hired'); C.room(s, id); return true;
  };
  C.decorate = (s, group, id) => {
    const it = D.DECOR[group] && D.DECOR[group].items[id];
    if (!it) return false;
    if (it[1] && !s.owned[id]) { if (s.coins < it[1]) return false; s.coins -= it[1]; s.owned[id] = 1; stat(s, 'decorBought'); }
    s.decor[group] = id; return true;
  };
  C.goal = s => D.GOALS[s.goal] || null;
  C.goalDone = s => { const g = C.goal(s); return !!g && (s.stats[g.stat] || 0) >= g.n; };
  C.claimGoal = s => { if (!C.goalDone(s)) return 0; const g = C.goal(s); s.coins += g.coins; s.goal++; return g.coins; };
  C.makeOrder = s => {
    const list = C.dishes(s).filter(d => C.stationOpen(s, D.DISHES[d].at)), need = {};
    const n = Math.min(list.length, s.level < 5 ? 2 : 3); let v = 0;
    while (keys(need).length < n) { const d = list[Math.floor(C.rnd() * list.length)]; if (!need[d]) { need[d] = 2 + Math.floor(C.rnd() * 3); v += need[d] * C.price(s, d); } }
    const gs = keys(D.GUESTS); s.order = { need, coins: Math.round(v * D.ORDER.pay / 5) * 5, who: gs[Math.floor(C.rnd() * gs.length)] };
  };
  C.orderReady = s => !!s.order && keys(s.order.need).every(d => (s.stock[d] || 0) >= s.order.need[d]);
  C.deliver = (s, ev) => {
    if (!C.orderReady(s)) return 0;
    for (const d of keys(s.order.need)) s.stock[d] -= s.order.need[d];
    const c = s.order.coins; s.coins += c; s.ordersMade++; stat(s, 'orders'); C.addXp(s, Math.round(c / 8), ev); s.order = null; s.orderAt = s.t + D.ORDER.next * 1000; return c;
  };
  C.swapOrder = s => { if (!s.order) return false; s.order = null; s.orderAt = s.t + D.ORDER.swap * 1000; return true; };
  C.miniReward = (s, game, score, day) => {
    if (s.mini.day !== day) { s.mini.day = day; s.mini.n = 0; }
    const full = s.mini.n < D.MINI_FULL_PER_DAY; s.mini.n++;
    const best = score > (s.mini.best[game] || 0); if (best) s.mini.best[game] = score;
    const coins = Math.round(score * (1 + s.level * 0.12) * (full ? 1 : 0.2)); s.coins += coins;
    return { coins, best, full };
  };
  // Laid crystals as text, six cells in one character.
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  C.packCells = a => { let o = ''; for (let i = 0; i < a.length; i += 6) { let v = 0; for (let k = 0; k < 6; k++) v |= (a[i + k] ? 1 : 0) << k; o += ABC[v]; } return o; };
  C.unpackCells = (t, n) => { const a = new Uint8Array(n); if (typeof t === 'string') for (let i = 0; i < t.length; i++) { const v = ABC.indexOf(t[i]); for (let k = 0; k < 6; k++) if (v > 0 && i * 6 + k < n) a[i * 6 + k] = v >> k & 1; } return a; };
  C.finishPicture = (s, id, set) => {
    const a = s.art[id]; if (!a || a.paid) return 0;
    a.done = a.paid = true; s.framed = id; stat(s, 'pictures'); const c = Math.round((D.PICTURE_COINS + s.level * 10) * (D.PICTURE_SIZE[set] || 1) / 5) * 5; s.coins += c; return c;
  };

  // ---- helpers at work ----
  const work = {
    garden(s, id, now) {
      const smart = id === 'kuki' ? s.staff.kuki : 1; // only Kuki knows what the kitchen will want
      const ripe = s.plots.findIndex(p => p.crop && C.growth(p, now) >= 1);
      if (ripe >= 0) { const c = C.harvest(s, ripe, now); C.plant(s, ripe, C.wantCrop(s, smart), now); return { type: 'auto', who: id, plot: ripe, crop: c }; }
      const free = s.plots.findIndex(p => p.open && !p.crop);
      if (free >= 0) { C.plant(s, free, C.wantCrop(s, smart), now); return { type: 'auto', who: id, plot: free }; }
    },
    kitchen(s, id, now, ev) {
      for (const at of keys(s.stations)) { const d = C.collect(s, at, now, ev); if (d.length) return { type: 'auto', who: id, at, dishes: d }; }
      const wish = {}; for (const t of s.tables) if (t.phase === 'wait' || t.phase === 'in') wish[t.dish] = (wish[t.dish] || 0) + 1;
      const score = d => (wish[d] || 0) * 10 - (s.stock[d] || 0) * 2 - C.pending(s, d) * 2;
      const can = C.dishes(s).filter(d => !C.whyNot(s, d) && (s.stock[d] || 0) + C.pending(s, d) < 6 + (wish[d] || 0)).sort((a, b) => score(b) - score(a));
      if (can.length) { C.cook(s, can[0], now); return { type: 'auto', who: id, at: D.DISHES[can[0]].at }; }
    },
    serve(s, id, now, ev) { const i = s.tables.findIndex(t => t.phase === 'wait' && s.stock[t.dish] > 0); if (i >= 0) { C.serve(s, i, ev, true); return { type: 'auto', who: id, table: i }; } }
  };
  C.wantCrop = (s, smartLevel) => {
    const lv = smartLevel != null ? smartLevel : (s.staff.kuki || 1);
    const crops = C.crops(s);
    const have = c => (s.veg[c] || 0) + s.plots.filter(p => p.crop === c).length * D.CROP_YIELD;
    const use = {}; for (const d of C.dishes(s)) for (const v of keys(D.DISHES[d].need)) use[v] = (use[v] || 0) + D.DISHES[d].need[v];
    if (lv <= 1) return crops.slice().sort((a, b) => have(a) / (use[a] || .5) - have(b) / (use[b] || .5))[0];
    const open = crops.filter(c => (s.veg[c] || 0) < D.VEG_CAP - D.CROP_YIELD);
    const free = open.length ? open : crops.filter(c => (s.veg[c] || 0) < D.VEG_CAP);
    const pool = free.length ? free : crops;
    const demand = {};
    if (lv >= 3) {
      for (const t of s.tables) if ((t.phase === 'wait' || t.phase === 'in') && !(s.stock[t.dish] > 0) && D.DISHES[t.dish]) for (const v of keys(D.DISHES[t.dish].need)) demand[v] = (demand[v] || 0) + 6;
      if (s.order && s.order.need) for (const d of keys(s.order.need)) { const miss = Math.max(0, s.order.need[d] - (s.stock[d] || 0)); if (miss && D.DISHES[d]) for (const v of keys(D.DISHES[d].need)) demand[v] = (demand[v] || 0) + miss * 4; }
    }
    const target = c => 6 + 4 * Math.sqrt(use[c] || 1) + (demand[c] || 0);
    return pool.slice().sort((a, b) => have(a) / target(a) - have(b) / target(b))[0];
  };

  // The chain from the bed to the guest, in portions a minute. A station without a pig is null: you do it by hand.
  C.chain = s => {
    const turns = duty => { const l = C.onDuty(s, duty); return l.length ? l.reduce((n, id) => n + 60 / C.interval(s, id), 0) * C.jobsPerTurn(s, duty) : null; };
    const mean = l => l.reduce((a, b) => a + b, 0) / l.length;
    const tables = s.tables.filter(t => t.open).length, stoves = keys(s.stations).filter(k => C.stationOpen(s, k)), dishes = C.dishes(s).filter(d => stoves.includes(D.DISHES[d].at));
    const guests = Math.min(60 / C.spawnEvery({ ...s, quiet: false }), tables * 60 / (D.WALK + D.EAT + D.LEAVE + 2));
    const slots = stoves.reduce((n, k) => n + C.slots(s, k) * D.STATION_SPEED[s.stations[k].lv - 1], 0);
    const g = turns('garden'), k = turns('kitchen'), beds = s.plots.filter(p => p.open).length;
    const veg = mean(dishes.map(d => keys(D.DISHES[d].need).reduce((n, v) => n + D.DISHES[d].need[v], 0) / D.PORTIONS));
    const o = {
      garden: g === null ? null : Math.min(g, beds * 60 / mean(C.crops(s).map(c => D.CROPS[c].time))) * D.CROP_YIELD / veg,
      kitchen: k === null ? null : Math.min(k / 2, slots * 60 / mean(dishes.map(d => D.DISHES[d].time))) * D.PORTIONS, // a turn to cook, a turn to clear
      serve: turns('serve'), guests
    };
    o.slow = ['garden', 'kitchen', 'serve', 'guests'].filter(x => o[x] !== null).sort((a, b) => o[a] - o[b])[0];
    return o;
  };

  C.freeGuests = s => keys(D.GUESTS).filter(g => (D.GUESTS[g].level || 1) <= s.level && !s.tables.some(t => t.phase !== 'empty' && t.guest === g));
  C.step = (s, dt, now, ev) => {
    s.spawn -= dt;
    if (s.spawn <= 0) {
      const free = s.tables.map((t, i) => t.open && t.phase === 'empty' ? i : -1).filter(i => i >= 0), gs = C.freeGuests(s);
      if (free.length && gs.length) {
        const i = free[Math.floor(C.rnd() * free.length)], guest = gs[Math.floor(C.rnd() * gs.length)];
        const r = s.rush.on && s.rush.on.come > 0 ? C.rushPlan(s, s.rush.on.grade) : null, max = r ? r.patience : C.patience(s); if (r) s.rush.on.come--;
        s.tables[i] = { open: true, phase: 'in', e: 0, guest, dish: C.pickDish(s, guest, !!r), left: max, max, rush: !!r };
        ev.push({ type: 'enter', table: i }); s.spawn = (r ? r.every : C.spawnEvery(s)) * (0.7 + C.rnd() * 0.6);
      } else s.spawn = 1;
    }
    s.tables.forEach((t, i) => {
      if (t.phase === 'empty') return;
      t.e += t.rush && s.rush.on ? dt * (1 + D.RUSH.pace * (s.rush.on.grade - 1)) : dt;
      if (t.phase === 'in' && t.e >= D.WALK) { t.phase = 'wait'; t.e = 0; ev.push({ type: 'order', table: i }); }
      else if (t.phase === 'wait') { t.left -= dt; if (t.left <= 0) { if (t.rush && s.rush.on) s.rush.on.lost++; t.phase = 'out'; t.e = 0; t.sad = true; ev.push({ type: 'gaveup', table: i }); } }
      else if (t.phase === 'eat' && t.e >= D.EAT) {
        const c = C.pay(s, t), fav = D.GUESTS[t.guest].fav === t.dish, h = C.hearts(s, t.guest);
        s.coins += c; s.friends[t.guest] = (s.friends[t.guest] || 0) + (fav ? 2 : 1);
        if (t.rush && s.rush.on) s.rush.on.ok++; ev.push({ type: 'pay', table: i, coins: c, fav, quick: t.quick }); C.addXp(s, 2 + Math.round(D.DISHES[t.dish].price / 7), ev);
        const h2 = C.hearts(s, t.guest);
        for (let k = h; k < h2; k++) { s.coins += D.FRIEND_GIFT[k]; ev.push({ type: 'friend', guest: t.guest, hearts: k + 1, coins: D.FRIEND_GIFT[k] }); }
        t.phase = 'out'; t.e = 0; t.sad = false;
      } else if (t.phase === 'out' && t.e >= D.LEAVE) s.tables[i] = { open: true, phase: 'empty', e: 0 };
    });
    if (s.rush.on && s.rush.on.ok + s.rush.on.lost >= C.rushPlan(s, s.rush.on.grade).n) endRush(s, ev);
    for (const id of keys(D.STAFF)) {
      const duty = C.dutyOf(s, id); if (!s.staff[id] || !D.DUTIES[duty].active) continue;
      s.timers[id] = (s.timers[id] || 0) + dt;
      if (s.timers[id] < C.interval(s, id)) continue;
      s.timers[id] = 0;
      for (let n = C.jobsPerTurn(s, duty); n > 0; n--) { const e = work[duty](s, id, now, ev); if (!e) break; ev.push({ ...e, duty }); }
    }
    if (!s.order && s.level >= D.ORDER.level && now >= s.orderAt) C.makeOrder(s);
    C.stepRooms(s, dt);
  };
  C.offline = (s, sec) => {
    const O = D.OFFLINE, h = Math.min(sec / 3600, O.maxH), n = keys(s.staff).length;
    if (!n || sec < O.minSec) return 0;
    const l = C.dishes(s), avg = l.reduce((a, d) => a + C.price(s, d), 0) / l.length;
    // Only James at the till earns while away: a pig parked there before closing the game would cost nothing.
    const till = C.onDuty(s, 'till').includes('james') ? s.staff.james : 0;
    const c = Math.round(h * avg * (O.base + n * O.perPig) * (O.alone + (till ? O.alone + till * O.james : 0)));
    s.coins += c; return c;
  };
  // Advances to `now`. A long gap (phone locked) pauses the guests and pays the offline income.
  C.tick = (s, now) => { const ev = advance(s, now), id = C.atDoor(s); if (id && !s.told[id]) { s.told[id] = 1; ev.push({ type: 'arrive', who: id }); } return ev; };
  function advance(s, now) {
    const ev = [];
    if (now < s.t) { for (const p of s.plots) p.start = Math.min(p.start, now); for (const k of keys(s.stations)) for (const j of s.stations[k].jobs) j.start = Math.min(j.start, now); s.orderAt = Math.min(s.orderAt, now + D.ORDER.next * 1000); s.rush.at = Math.min(s.rush.at, now + D.RUSH.rest * 1000); s.seen = Math.min(Math.max(s.seen, s.t), now + 864e5); s.t = now; return ev; }
    // Time that was paid once is not paid again when the clock goes back and forth (at most a day is held back after a wrong clock).
    const sec = (now - s.t) / 1000, fresh = (now - Math.max(s.t, s.seen)) / 1000; s.t = now; s.seen = Math.max(now, s.seen);
    if (sec > 30) { const coins = C.offline(s, Math.max(0, fresh)); if (coins) ev.push({ type: 'offline', coins, sec }); return ev; }
    let left = sec; while (left > 1e-6) { const dt = Math.min(0.5, left); C.step(s, dt, now, ev); left -= dt; }
    return ev;
  }
  root.CORE = C;
  if (typeof module !== 'undefined') { module.exports = C; require('./rooms.js'); require('./daily.js'); }
})(typeof window !== 'undefined' ? window : globalThis);
