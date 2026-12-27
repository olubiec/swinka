// Plays the bistro in a phone-sized browser. Needs playwright. Run: node tools/qa/bistro-browser.js [screenshot folder]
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
  const p = await mk(390, 844), wait = ms => p.waitForTimeout(ms), ev = f => p.evaluate(f); let n = 0;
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
  await p.tap('[data-p=kitchen]'); await tapAt('kitchen', 'board'); await p.waitForSelector('[data-act^=cook]'); await shot('station-start'); await p.tap('[data-act^=cook]:not([disabled])');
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
  await p.tap('[data-p=shop]'); await p.tap('[data-act="tab:staff"]'); await shot('pigs'); await p.tap('.link[data-act="pig:ned"]'); await wait(200); await shot('pig-ned');
  const kale = await ev(() => GAME.s.veg.carrot); await p.tap('[data-act="snack:ned/carrot"]'); assert.equal(await ev(() => GAME.s.veg.carrot), kale - 1, 'Ned ate a carrot');
  await p.tap('[data-act="walk:ned"]'); assert(await ev(() => GAME.s.walk.ned && GAME.s.walk.kuki), 'Ned walks with Kuki'); await closeSheet();
  await p.tap('[data-p=bistro]'); await wait(1500); await shot('walkers');
  const spot = id => p.evaluate(i => { const r = WALKERS.list[i].el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, id), bond = await ev(() => GAME.s.bond.ned);
  await ev(() => { Object.assign(WALKERS.list.ned, { act: 'idle', left: 99, x: 100 }); Object.assign(WALKERS.list.kuki, { act: 'idle', left: 99, x: 300 }); }); await wait(100);
  await p.touchscreen.tap(...await spot('ned')); assert(await ev(() => GAME.s.bond.ned) > bond, 'petting counts');
  const [nx, ny] = await spot('ned'); await touch('touchStart', [{ x: nx, y: ny }]); for (let i = 1; i <= 5; i++) await touch('touchMove', [{ x: nx + i * 20, y: ny - i * 40 }]); await wait(100); await shot('walker-carried');
  assert((await spot('ned'))[1] < ny - 150, 'the pig is carried'); await touch('touchEnd', []); await wait(1200); assert(Math.abs((await spot('ned'))[1] - ny) < 3, 'and lands again');
  // crystals
  const laid = () => ev(() => COLORING.view.done.reduce((a, b) => a + b, 0)), cell = f => p.evaluate(f => { const v = COLORING.view, i = v.cells.findIndex((c, i) => !v.done[i] && (c === v.col) === f); return i < 0 ? null : v.xy(i); }, f);
  await p.tap('[data-p=fun]'); await wait(200); await shot('fun'); await p.tap('[data-act=coloring]'); await wait(300); await shot('book-small'); await p.tap('[data-t=pigs]'); await wait(200); await shot('book-pigs'); await p.tap('[data-t=big]'); await wait(300); await shot('book-big');
  await p.tap('#full [data-p=chef]'); await wait(300); await shot('page'); await p.tap('[data-a=find]'); await wait(200); await shot('page-near');
  const mid = await p.$eval('.paper', e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
  await p.touchscreen.tap(...mid); await wait(100); assert.equal(await laid(), 1, 'a tap lays one crystal');
  await p.tap('[data-tool=three]'); await touch('touchStart', [{ x: mid[0], y: mid[1] }]); for (let i = 1; i <= 8; i++) await touch('touchMove', [{ x: mid[0] + i * 12, y: mid[1] + i * 6 }]); await touch('touchEnd', []); const many = await laid(); assert(many > 1, 'a stroke lays more'); await shot('page-stroke');
  await touch('touchStart', [{ x: 150, y: 400 }, { x: 250, y: 400 }]); await touch('touchMove', [{ x: 100, y: 380 }, { x: 300, y: 420 }]); await touch('touchEnd', []); assert.equal(await laid(), many, 'two fingers only zoom');
  await p.tap('[data-a=fit]'); const other = await ev(() => { const v = COLORING.view, i = v.cells.findIndex(c => c !== v.col); return [i, v.cells[i]]; });
  await p.touchscreen.tap(...await p.evaluate(i => COLORING.view.xy(i), other[0])); await wait(50); assert.equal(await ev(() => COLORING.view.col), other[1], 'tapping another number picks its colour'); assert.equal(await laid(), many);
  await p.tap('#full [data-a=back]'); await wait(100); await p.tap('#full [data-p=chef]'); assert.equal(await laid(), many, 'progress is kept'); await p.tap('#full [data-a=back]');
  // a whole small picture with the fill tool
  await p.tap('[data-t=small]'); await p.tap('#full [data-p=s_carrot]'); await p.tap('[data-tool=fill]'); await wait(100);
  for (let i = 0; i < 160 && !(await ev(() => GAME.s.art.s_carrot.done)); i++) await p.touchscreen.tap(...await cell(true));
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
  // other screens
  for (const [w, h] of [[320, 568], [360, 640], [430, 932], [820, 1180], [1280, 800]]) {
    const q = await mk(w, h); await q.goto(url); await q.waitForSelector('#sheet:not([hidden])'); await q.click('#sheet .close');
    for (const pl of ['garden', 'kitchen', 'bistro']) { await q.click(`[data-p=${pl}]`); await q.waitForTimeout(300); if (OUT) await q.screenshot({ path: path.join(OUT, `z-${w}-${pl}.png`) }); }
    assert(await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'fits ' + w); await q.context().close();
  }
  await caught; assert.deepEqual(errs, [], 'no errors in the console'); console.log('PASS'); await b.close(); srv.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
