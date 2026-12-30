// Plays the bistro in a phone-sized browser. Needs playwright. Run: node tools/qa/web-smoke.js [screenshot folder]
'use strict';
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.join(__dirname, '../../web/bistro'), OUT = process.argv[2];
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.mp3': 'audio/mpeg', '.ttf': 'font/ttf', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = path.join(ROOT, u === '/' ? 'index.html' : u); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'text/plain' }); r.end(e ? '' : d); }); });
setTimeout(() => { console.error('timeout'); process.exit(1); }, 170000).unref();
(async () => {
  await new Promise(r => srv.listen(0, r));
  const url = `http://localhost:${srv.address().port}/`, b = await chromium.launch(), errs = [];
  const mk = async (w, h) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }), p = await c.newPage(); p.setDefaultTimeout(8000);
    p.on('pageerror', e => errs.push(e.stack)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text() + ' ' + m.location().url); }); return p;
  };
  const p = await mk(390, 844), wait = ms => p.waitForTimeout(ms), ev = (f, a) => p.evaluate(f, a); let n = 0;
  const shot = async name => { if (OUT) await p.screenshot({ path: path.join(OUT, String(++n).padStart(2, '0') + '-' + name + '.png') }); };
  const tapAt = async (pl, i) => {
    const q = await p.evaluate(([pl, i]) => { const L = SCENE.places[pl].layout(), q = pl === 'garden' ? { x: L[i].cx, y: L[i].y + 12 } : { x: L.st[i].cx, y: L.st[i].base - 14 }; return [q.x * SCENE.k, q.y * SCENE.k]; }, [pl, i]);
    await p.touchscreen.tap(...q); await wait(120);
  };
  const closeSheet = async () => { if (await p.isVisible('#sheet')) await p.tap('#sheet .close'); };

  await p.goto(url); await p.waitForSelector('#sheet:not([hidden])'); await wait(600); await closeSheet();
  // garden: tap to plant, tap to harvest
  for (const i of [0, 1, 2]) await tapAt('garden', i);
  assert.equal(await ev(() => GAME.s.plots.filter(q => q.crop).length), 3, 'three beds planted'); await wait(200); await shot('garden-start');
  const before = await ev(() => { GAME.s.plots.forEach(q => { if (q.crop) q.start = 1; }); return GAME.s.veg.carrot || 0; }); await wait(300); await shot('garden-ripe');
  for (const i of [0, 1, 2]) await tapAt('garden', i);
  assert(await ev(() => GAME.s.veg.carrot) > before, 'carrots harvested');
  // a redraw during a tap must not swallow it
  await ev(() => { document.addEventListener('pointerdown', () => { GAME.s.veg.lettuce++; GAME.s.plots[0].crop = 'carrot'; GAME.s.plots[0].start = 1; }, { once: true, capture: true }); });
  const cdp = await p.context().newCDPSession(p), touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  await touch('touchStart', [{ x: 60, y: 76 }]); await wait(120); await touch('touchEnd', []); await wait(200); assert.equal(await ev(() => GAME.s.goal), 1, 'goal reward collected');
  // kitchen: cook and collect
  await ev(() => { for (const v in DATA.CROPS) GAME.s.veg[v] = 9; });
  await p.tap('[data-p=kitchen]'); await tapAt('kitchen', 'board'); await p.waitForSelector('[data-act^=cook]'); await shot('station-start'); assert.equal(await ev(() => GAME.s.settings.hand), true, 'the tap that opens the sheet presses nothing in it'); await p.tap('[data-act^=cook]:not([disabled])');
  // three steps, three games, each played well from what is on the screen: keep the flame, hit the notes, repeat the order
  for (let n = 0; n < 3; n++) {
    await p.waitForSelector(['.gauge .zone', '.gauge .note', '.seq'][n]); await p.waitForSelector('.count'); await shot('count-' + n); await p.waitForSelector('.count', { state: 'detached' }); await shot('prep-' + n);
    if (n === 2) {
      const seq = await p.$$eval('.seq span', l => l.map(e => e.innerHTML)); await p.waitForSelector('.ing:not([disabled])');
      for (const v of seq) { await ev(h => [...document.querySelectorAll('.ing')].find(e => e.innerHTML === h).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })), v); await wait(80); }
    } else await ev(k => new Promise(ok => {
      const q = e => document.querySelector(e), down = e => e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })), mid = e => { const r = e.getBoundingClientRect(); return r.left + r.width / 2; };
      let last = null;
      const see = () => {
        if (document.querySelectorAll('.steps .p0, .steps .p1, .steps .p2').length > k) return ok();
        if (k === 0) { const x = mid(q('.gauge em')), v = last === null ? 0 : x - last; last = x; if (x + v * 18 < mid(q('.gauge .zone'))) down(q('.stop')); else dispatchEvent(new PointerEvent('pointerup')); }
        if (k === 1) { const x = mid(q('.gauge em')), note = [...document.querySelectorAll('.gauge .note:not(.hit)')].find(e => Math.abs(mid(e) - x) < e.getBoundingClientRect().width * .35); if (note) down(q('.stop')); }
        requestAnimationFrame(see);
      }; see();
    }), n);
    await p.waitForFunction(k => document.querySelectorAll('.steps .p2').length === k, n + 1);
  }
  await p.waitForFunction(() => /Perfect batch/.test(document.querySelector('#sheet').textContent)); await shot('prep-end'); assert.equal(await ev(() => GAME.s.stations.board.jobs[0].extra), 1, 'one more portion');
  await wait(200); await closeSheet();
  await ev(() => { GAME.s.stations.board.jobs.forEach(j => { j.start = 1; }); }); await wait(200); await tapAt('kitchen', 'board');
  assert(await ev(() => Object.values(GAME.s.stock).reduce((a, c) => a + c, 0)) >= 2, 'dish collected'); await closeSheet();
  // bistro: a guest gets the dish
  await p.tap('[data-p=bistro]');
  await ev(() => { const d = Object.keys(GAME.s.stock).find(k => GAME.s.stock[k] > 0); Object.assign(GAME.s.tables[0], { open: true, phase: 'wait', guest: 'olive', dish: d, left: 60, e: 0 }); }); await wait(300); await shot('bistro-start');
  const seat = await ev(() => { for (let y = 0; y < SCENE.H; y += 4) for (let x = 0; x < SCENE.W; x += 4) { const h = SCENE.places.bistro.hit(x, y, GAME.s); if (h && h.type === 'table' && h.i === 0) return [(x + 8) * SCENE.k, (y + 8) * SCENE.k]; } return null; });
  assert(seat, 'table can be tapped'); await p.touchscreen.tap(...seat); await wait(200); assert.equal(await ev(() => GAME.s.tables[0].phase), 'eat', 'guest eats');
  // the catch game takes 40 seconds, so it runs on its own page next to the rest
  const caught = (async () => {
    const q = await mk(390, 844); await q.goto(url); await q.waitForSelector('#sheet:not([hidden])'); await q.tap('#sheet .close'); await q.tap('[data-p=fun]'); await q.tap('[data-act="mini:catch"]');
    await q.waitForTimeout(6000); if (OUT) await q.screenshot({ path: path.join(OUT, 'catch.png') }); await q.waitForSelector('.over', { timeout: 70000 }); if (OUT) await q.screenshot({ path: path.join(OUT, 'catch-end.png') });
    await q.tap('.over [data-a=back]'); await q.waitForTimeout(100); assert(!(await q.isVisible('#full')), 'back to the bistro'); await q.context().close();
  })(); caught.catch(() => {});
  // the rooms run on their own page: pet, throw, wish, buy, move, put away, wallpaper, pan
  const rooms = (async () => {
    const q = await mk(390, 844), pic = async n => { if (OUT) await q.screenshot({ path: path.join(OUT, 'room-' + n + '.png') }); }, e = (f, a) => q.evaluate(f, a), nap = ms => q.waitForTimeout(ms);
    await q.goto(url); await q.waitForSelector('#sheet:not([hidden])'); await q.tap('#sheet .close'); await q.tap('[data-p=room]'); await nap(300); await pic('start');
    const cd = await q.context().newCDPSession(q), t = (type, pts) => cd.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
    const drag = async (a, b, n = 6) => { await t('touchStart', [{ x: a[0], y: a[1] }]); for (let i = 1; i <= n; i++) await t('touchMove', [{ x: a[0] + (b[0] - a[0]) * i / n, y: a[1] + (b[1] - a[1]) * i / n }]); await t('touchEnd', []); };
    const at = id => e(id => { const L = SCENE.places.room.layout(), k = SCENE.k, i = L.items.filter(i => i.id === id).pop(), p = L.pigs.find(p => p.id === id); return p ? [p.x * k, (p.y - 14) * k] : i && [(i.r[0] + i.r[2] / 2) * k, (i.r[1] + i.r[3] / 2) * k]; }, id);
    const hold = () => e(() => { const p = ROOMS.live.pigs[0]; Object.assign(p, { path: null, then: null, chase: null, on: null, hidden: false, act: 'idle', left: 99, x: 120, d: 92 }); ROOMS.live.guests = 999; });
    await q.tap('[data-r="no:ned"]'); assert.equal(await e(() => ROOMS.id), 'kuki', 'Ned has no room yet'); assert(/^\d+d \d+h \d+m$/.test(await q.textContent('.until[data-pig=james]')), 'the countdown is shown'); await pic('arrivals'); await q.tap('#sheet .close');
    await hold(); await nap(60); const bond = await e(() => GAME.s.bond.kuki || 0); await q.touchscreen.tap(...await at('kuki')); await nap(60); assert(await e(() => GAME.s.bond.kuki) > bond && await e(() => GAME.s.stats.petted) === 1, 'petting in the room');
    await hold(); await nap(60); const [kx, ky] = await at('kuki'); await t('touchStart', [{ x: kx, y: ky }]); for (let i = 1; i < 6; i++) await t('touchMove', [{ x: kx + i * 8, y: ky - i * 50 }]); await nap(80); assert((await at('kuki'))[1] < ky - 180, 'the pig is carried'); await pic('carried'); await t('touchEnd', []); await nap(1200); assert(await e(() => { const p = ROOMS.live.pigs[0]; return !p.held && p.z < 60; }), 'the pig lands');
    await hold(); await e(() => { GAME.s.wish.kuki = { k: 'play', v: '' }; }); const b0 = await at('ball'), c0 = await e(() => GAME.s.coins); await drag(b0, [b0[0] + 110, b0[1] - 60], 4); await nap(250); assert(Math.hypot((await at('ball'))[0] - b0[0], (await at('ball'))[1] - b0[1]) > 30, 'the ball flies');
    await e(() => { ROOMS.live.pigs[0].left = 0; }); await q.waitForFunction(() => !GAME.s.wish.kuki, null, { timeout: 25000 }); assert(await e(() => GAME.s.coins) > c0, 'playing was the wish');
    await e(() => { GAME.s.wish.kuki = { k: 'snack', v: 'carrot' }; GAME.s.veg.carrot = 5; }); await hold(); await nap(80); const w = await e(() => SCENE.places.room.layout().wish.map(v => v * SCENE.k)); await q.touchscreen.tap(w[0], w[1] - 26); await nap(60); assert.equal(await e(() => GAME.s.veg.carrot), 4, 'the bubble gives the snack');
    // music, presents, trophies, the diary, tricks
    await q.tap('#note'); await pic('music'); await q.tap('[data-act="shelf:s4"]'); await e(() => { GAME.s.coins = 100; }); await nap(60); await q.tap('[data-act="shelf:s2"]'); await q.tap('[data-act="rec:s2_rosa"]'); assert.deepEqual(await e(() => [GAME.s.music.rec, GAME.s.coins]), ['s2_rosa', 60]); await q.waitForFunction(() => MUSIC.playing, null, { timeout: 15000 });
    await q.tap('[data-act="mus:play"]'); assert.equal(await e(() => MUSIC.playing), false, 'pause'); await q.tap('#sheet .close');
    await e(() => { GAME.s.bond.kuki = 50; }); await q.tap('#nav [data-p=fun]'); await q.tap('[data-act=present]'); await pic('present'); assert.equal(await e(() => GAME.s.present.n), 1); await q.tap('#sheet .close');
    for (const v of ['trophies', 'diary']) { await q.tap('#nav [data-p=fun]'); await q.tap(`[data-act="view:${v}"]`); await pic(v); await q.tap('#sheet .close'); }
    await e(() => ROOMS.live.pigs[0].path = null); assert(await e(() => ROOMS.trick('kuki', 'popcorn')), 'a trick'); await nap(1200);
    // the shop and the decorating mode
    await e(() => { GAME.s.level = 10; GAME.s.coins = 9999; GAME.s.since -= 200 * 864e5; for (const i in DATA.STAFF) CORE.hire(GAME.s, i); }); await nap(60); await q.tap('[data-r=edit]'); await q.tap('[data-r=shop]');
    for (const c of await q.$$eval('[data-act^=roomTab]', l => l.map(x => x.dataset.act))) { await q.tap(`[data-act="${c}"]`); await nap(60); await pic('shop-' + c.split(':')[1]); }
    await q.tap('[data-act=grow]'); await q.tap('[data-act="roomTab:wallpaper"]'); await q.tap('[data-act="skin:wallpaper_mint"]'); assert.equal(await e(() => GAME.s.rooms.kuki.wallpaper), 'wallpaper_mint'); await q.tap('[data-act="roomTab:table"]'); await q.tap('[data-act="furn:dresser"]');
    assert(await e(() => ROOMS.edit && !document.querySelector('#sheet:not([hidden])')), 'decorating after buying'); await pic('falling'); await nap(1300);
    await q.tap('[data-r=turn]'); assert.equal(await e(() => GAME.s.rooms.kuki.items.find(i => i.id === 'dresser').f), 1); const d0 = await at('dresser'), x0 = await e(() => GAME.s.rooms.kuki.items.find(i => i.id === 'dresser').x);
    await drag(d0, [d0[0] - 70, d0[1] + 90]); await nap(900); assert(await e(() => GAME.s.rooms.kuki.items.find(i => i.id === 'dresser').x) < x0 - 10, 'the dresser moved'); await pic('edit');
    const n0 = await e(() => GAME.s.rooms.kuki.items.length); await q.tap('[data-r=away]'); await nap(60); assert.equal(await e(() => GAME.s.rooms.kuki.items.length), n0 - 1); await q.tap('[data-r="put:dresser"]'); await nap(60); assert.equal(await e(() => GAME.s.rooms.kuki.items.length), n0, 'and back from the storage'); await q.tap('[data-r=sell]'); await nap(60); assert.equal(await e(() => GAME.s.rooms.kuki.items.length), n0 - 1); await q.tap('[data-r=done]');
    const door = await at('window'); await drag([200, 250], [60, 250]); await nap(100); assert(Math.abs((await at('window'))[0] - door[0]) > 60, 'a wide room can be panned');
    await e(() => { SCENE.dayStart = Date.now() - .76 * DATA.DAY_SECONDS * 1000; }); for (const id of ['ned', 'james', 'glen', 'racuch']) { await q.tap(`[data-r="go:${id}"]`); await nap(400); await pic(id); }
    await q.tap('[data-r="go:racuch"]'); await nap(100); await pic('sheet'); assert(await q.isVisible('[data-act="visit:racuch"]')); await q.tap('#sheet .close');
    await e(() => { ROOMS.live.guests = 0; }); await nap(2500); assert(await e(() => ROOMS.live.pigs.length) === 2, 'a friend visits'); await pic('guest');
    const was = await e(() => { GAME.save(); return JSON.stringify(GAME.s.rooms.kuki); }); await q.reload(); await nap(900); assert.equal(await e(() => { const r = GAME.s.rooms.kuki; return r.items.length + r.wallpaper + r.size; }), (r => r.items.length + r.wallpaper + r.size)(JSON.parse(was)), 'rooms are saved');
    await q.tap('[data-p=room]'); await q.tap('[data-p=garden]'); assert(await q.isVisible('#seeds') && !(await q.isVisible('#roombar')) && !(await q.isVisible('#plate'))); await q.context().close();
  })(); rooms.catch(() => {});
  // a developed bistro, all screens
  await ev(() => {
    const s = GAME.s, t = Date.now(); s.level = 15; s.coins = 54321; s.goal = 14;
    s.plots.forEach((q, i) => { q.open = true; q.crop = Object.keys(DATA.CROPS)[i % 9]; q.start = t - i * 6000; }); s.tables.forEach(q => { q.open = true; });
    s.staff = { kuki: 1, glen: 1, ned: 2, james: 1, racuch: 1 }; s.friends = { olive: 40, pip: 9, maple: 2 };
    Object.assign(s.decor, { hearth: 'fireplace_on', wallpaper: 'wallpaper_mint', lights: 'fairy_lights_on', corner: 'lamp_floor_on', table: 'table_cream', rug: 'rug_heart' }); CORE.makeOrder(s);
  });
  for (const [name, at] of [['day', 0], ['evening', 0.55], ['night', 0.76]]) {
    await p.evaluate(a => { SCENE.dayStart = Date.now() - a * DATA.DAY_SECONDS * 1000; }, at);
    for (const pl of ['garden', 'kitchen', 'bistro']) { await p.tap(`[data-p=${pl}]`); await wait(pl === 'bistro' ? 1500 : 500); await shot(pl + '-' + name); }
  }
  for (const at of ['pot', 'oven']) {
    await p.tap('[data-p=kitchen]'); await ev(() => { for (const a in GAME.s.stations) GAME.s.stations[a].jobs = []; }); await tapAt('kitchen', at);
    assert(await p.isVisible('#sheet'), at + ' opens'); await shot('station-' + at); await closeSheet();
  }
  await p.tap('[data-p=shop]'); await wait(300); await shot('shop-staff'); await p.tap('[data-act="tab:decor"]');
  for (const t of await p.$$eval('[data-act^=decorTab]', e => e.map(x => x.dataset.act))) { await p.tap(`[data-act="${t}"]`); await wait(80); await shot('decor-' + t.split(':')[1]); }
  await p.tap('[data-act="tab:space"]'); await shot('shop-space'); await closeSheet();
  for (const [btn, name] of [['#levelBtn', 'guests'], ['#ordersBtn', 'order'], ['#menuBtn', 'settings']]) { await p.tap(btn); await wait(200); await shot(name); await closeSheet(); }
  // pigs: Ned's card, a snack, a walk on the screen, petting and carrying
  await ev(() => { GAME.s.veg.carrot = 40; }); // Ned cooks on his own and may have used them all
  await p.tap('[data-p=shop]'); await p.tap('[data-act="tab:staff"]'); await shot('pigs'); await p.tap('.link[data-act="pig:ned"]'); await wait(200); await shot('pig-ned');
  const kale = await ev(() => GAME.s.veg.carrot); await p.tap('[data-act="snack:ned/carrot"]'); assert.equal(await ev(() => GAME.s.veg.carrot), kale - 1, 'Ned ate a carrot');
  await p.tap('[data-act="walk:ned"]'); assert(await ev(() => GAME.s.walk.ned && GAME.s.walk.kuki), 'Ned walks with Kuki'); await closeSheet();
  // in the garden a pig stays where it is put down, the gardener too, and a tap on a pig still reaches the bed behind it
  await ev(() => { GAME.s.staff.kuki = 1; GAME.s.timers.kuki = -60; GAME.s.plots.forEach(q => { q.crop = null; }); }); await p.tap('[data-p=garden]'); await wait(1500);
  // the two start apart, so the finger lands on the pig it means to carry
  await ev(() => { for (const [id, x] of [['kuki', 80], ['ned', 310]]) Object.assign(WALKERS.list[id], { x, act: 'idle', left: 30 }); }); await wait(200);
  for (const id of ['kuki', 'ned']) {
    const [gx, gy] = await ev(i => { const r = WALKERS.list[i].el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, id), to = id === 'kuki' ? 330 : 380;
    await touch('touchStart', [{ x: gx, y: gy }]); for (let i = 1; i <= 8; i++) await touch('touchMove', [{ x: gx + (195 - gx) * i / 8, y: gy + (to - gy) * i / 8 }]); await wait(120); await touch('touchEnd', []); await wait(400);
    const y = await ev(i => WALKERS.list[i].y, id); assert(Math.abs(y - to) < 60, `${id} stays up in the garden: ${y}`);
  }
  await shot('garden-pigs-up');
  await ev(() => { const n = WALKERS.list.ned, L = SCENE.places.garden.layout()[1], k = SCENE.k; n.act = 'idle'; n.left = 60; n.x = L.cx * k; n.y = n.base = (L.y + 30) * k; }); await wait(150);
  const nb = await ev(() => { const r = WALKERS.list.ned.el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await p.touchscreen.tap(...nb); await wait(100); assert(await ev(() => !!GAME.s.plots[1].crop), 'the tap reaches the bed');
  // rush hour
  await p.tap('[data-p=bistro]'); await wait(400); await ev(() => { GAME.s.level = Math.max(5, GAME.s.level); GAME.s.rush.at = 0; for (const d in DATA.DISHES) GAME.s.stock[d] = 9; }); await wait(200); await p.tap('#rush'); await wait(200); await shot('rush');
  await p.tap('[data-act=rush]'); await wait(300); assert(await ev(() => !!GAME.s.rush.on && document.querySelector('#rush').className === 'live')); await wait(3500); await shot('rush-live');
  await ev(() => { const o = GAME.s.rush.on; o.come = 0; o.ok = CORE.rushPlan(GAME.s, o.grade).n; }); await wait(400); assert((await p.innerText('#sheet')).includes('happy'), 'the result is shown'); await shot('rush-end'); await p.tap('#sheet .close');
  await ev(() => { delete GAME.s.staff.kuki; });
  await p.tap('[data-p=bistro]'); await wait(1500); await shot('walkers');
  const spot = id => p.evaluate(i => { const r = WALKERS.list[i].el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, id), bond = await ev(() => GAME.s.bond.ned);
  await ev(() => { Object.assign(WALKERS.list.ned, { act: 'idle', left: 99, x: 100 }); Object.assign(WALKERS.list.kuki, { act: 'idle', left: 99, x: 300 }); }); await wait(100);
  await p.touchscreen.tap(...await spot('ned')); assert(await ev(() => GAME.s.bond.ned) > bond, 'petting counts');
  const [nx, ny] = await spot('ned'); await touch('touchStart', [{ x: nx, y: ny }]); for (let i = 1; i <= 5; i++) await touch('touchMove', [{ x: nx + i * 20, y: ny - i * 40 }]); await wait(100); await shot('walker-carried');
  assert((await spot('ned'))[1] < ny - 150, 'the pig is carried'); await touch('touchEnd', []); await wait(1200); assert(Math.abs((await spot('ned'))[1] - ny) < 3 || await ev(() => !!WALKERS.list.ned.on), 'and lands again, on the floor or on the counter');
  await wait(300); const [tx, ty] = await spot('ned'); await touch('touchStart', [{ x: tx, y: ty }]); for (let i = 1; i <= 6; i++) { await touch('touchMove', [{ x: tx + i * 12, y: ty - i * 40 }]); await wait(12); } await touch('touchEnd', []);
  const thrown = await ev(() => { const n = WALKERS.list.ned; return [n.vx, n.vy, n.held]; }); assert(thrown[0] > 100 && thrown[1] < -100 && !thrown[2], 'a swing throws the pig ' + thrown); await wait(250); await shot('walker-thrown'); await wait(3500);
  assert(await ev(() => { const n = WALKERS.list.ned; return !n.vy && n.x > 0 && n.x < innerWidth && n.y > 0 && n.y < innerHeight; }), 'and it comes to rest on the screen');
  // crystals
  const laid = () => ev(() => COLORING.view.done.reduce((a, b) => a + b, 0)), cell = f => p.evaluate(f => { const v = COLORING.view, i = v.cells.findIndex((c, i) => !v.done[i] && (c === v.col) === f); return i < 0 ? null : v.xy(i); }, f);
  await p.tap('[data-p=fun]'); await wait(200); await shot('fun'); await p.tap('[data-act=coloring]'); await wait(300); await shot('book-small'); await p.tap('[data-t=pigs]'); await wait(200); await shot('book-pigs'); await p.tap('[data-t=big]'); await wait(300); await shot('book-big');
  await p.tap('#full [data-p=chef]'); await wait(300); await shot('page'); await p.tap('[data-a=find]'); await wait(200); await shot('page-near');
  const mid = await p.$eval('.paper', e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
  await p.touchscreen.tap(...mid); await wait(100); assert.equal(await laid(), 1, 'a tap lays one crystal');
  await touch('touchStart', [{ x: mid[0], y: mid[1] }]); for (let i = 1; i <= 8; i++) await touch('touchMove', [{ x: mid[0] + i * 12, y: mid[1] + i * 6 }]); await touch('touchEnd', []); const many = await laid(); assert(many > 1, 'a stroke lays more'); await shot('page-stroke');
  await touch('touchStart', [{ x: 150, y: 400 }, { x: 250, y: 400 }]); await touch('touchMove', [{ x: 100, y: 380 }, { x: 300, y: 420 }]); await touch('touchEnd', []); assert.equal(await laid(), many, 'two fingers only zoom');
  await p.tap('[data-a=fit]'); const other = await ev(() => { const v = COLORING.view, i = v.cells.findIndex(c => c !== v.col); return [i, v.cells[i]]; });
  await p.touchscreen.tap(...await p.evaluate(i => COLORING.view.xy(i), other[0])); await wait(50); assert.equal(await ev(() => COLORING.view.col), other[1], 'tapping another number picks its colour'); assert.equal(await laid(), many);
  await p.tap('#full [data-a=back]'); await wait(100); await p.tap('#full [data-p=chef]'); assert.equal(await laid(), many, 'progress is kept'); await p.tap('#full [data-a=back]');
  // a whole small picture with single 1 x 1 taps
  await p.tap('[data-t=small]'); await p.tap('#full [data-p=s_carrot]'); await wait(100);
  for (let i = 0; i < 700 && !(await ev(() => GAME.s.art.s_carrot.done)); i++) await p.touchscreen.tap(...await cell(true));
  assert(await ev(() => GAME.s.art.s_carrot.done && GAME.s.framed === 's_carrot'), 'picture finished and framed'); await wait(1100); await shot('page-done');
  await p.tap('.over .btn'); await p.tap('#full [data-a=back]'); await p.tap('#full [data-a=back]'); await wait(300); await shot('framed');
  // small games
  await p.tap('[data-p=fun]'); await p.tap('[data-act="mini:memory"]'); await wait(200); await shot('memory');
  const seen = {}, ok = k => p.$eval(`.mem [data-i="${k}"]`, e => e.classList.contains('ok')), flip = async k => { await p.tap(`.mem [data-i="${k}"]`); seen[k] = await p.getAttribute(`.mem [data-i="${k}"]`, 'aria-label'); };
  for (let i = 0; i < 16; i += 2) { await flip(i); await flip(i + 1); await wait(800); }
  await shot('memory-mid');
  for (let i = 0; i < 16; i++) if (!(await ok(i))) { const j = Object.keys(seen).find(k => +k !== i && seen[k] === seen[i]); await flip(i); await flip(+j); }
  await wait(700); assert(await p.isVisible('.over'), 'memory ends'); await shot('memory-end'); await p.tap('.over [data-a=back]');
  // the save survives a reload
  const mark = () => ev(() => GAME.s.level + ':' + GAME.s.framed), was = await ev(() => { GAME.save(); return GAME.s.level + ':' + GAME.s.framed; });
  await p.reload(); await wait(1200); assert.equal(await mark(), was, 'save survives');
  // after an update the news window shows once; a new player never sees it (checked above: help comes first)
  await ev(() => { GAME.save(); const raw = JSON.parse(localStorage.getItem('cuy-bistro-1')); delete raw.news; GAME.s.news = ''; });
  await p.reload(); await p.waitForSelector('#sheet:not([hidden])'); assert.equal(await p.textContent('#sheet h2'), 'What is new'); await shot('news'); await p.tap('#sheet [data-act=close]');
  await p.reload(); await wait(1200); assert(!(await p.isVisible('#sheet') && await p.textContent('#sheet h2') === 'What is new'), 'the news shows only once');
  // other screens
  for (const [w, h] of [[320, 568], [360, 640], [430, 932], [820, 1180], [1280, 800]]) {
    const q = await mk(w, h); await q.goto(url); await q.waitForSelector('#sheet:not([hidden])'); await q.click('#sheet .close');
    for (const pl of ['garden', 'kitchen', 'bistro', 'room']) { await q.click(`[data-p=${pl}]`); await q.waitForTimeout(300); if (OUT) await q.screenshot({ path: path.join(OUT, `z-${w}-${pl}.png`) }); }
    assert(await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'fits ' + w); await q.context().close();
  }
  await caught; await rooms; assert.deepEqual(errs, [], 'no errors in the console'); console.log('PASS'); await b.close(); srv.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
