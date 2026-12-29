// Opens the bistro the way each place opens it and fails on a missing file or a page error:
// the Windows app (https://cuy.home, a fake chrome.webview stands in for the C# side) and a plain file:// copy.
// It also plays through the messages of docs/BRIDGE.md. Usage: node tools/qa/paths-test.js [screenshot folder]
'use strict';
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.join(__dirname, '../../web/bistro'), OUT = process.argv[2];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.mp3': 'audio/mpeg', '.ttf': 'font/ttf', '.webmanifest': 'application/manifest+json' };
setTimeout(() => { console.error('timeout'); process.exit(1); }, 90000).unref();

(async () => {
  const b = await chromium.launch(), bad = [];
  const open = async () => {
    const c = await b.newContext({ viewport: { width: 420, height: 664 }, deviceScaleFactor: 2 }), p = await c.newPage(); p.setDefaultTimeout(8000);
    p.on('pageerror', e => bad.push(e.stack)); p.on('requestfailed', r => bad.push('failed ' + r.url())); p.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });
    return p;
  };

  // 1. the Windows app
  const p = await open();
  await p.route('https://cuy.home/**', r => {
    const f = path.join(ROOT, new URL(r.request().url()).pathname);
    return fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: MIME[path.extname(f)] }) : r.fulfill({ status: 404, body: '' });
  });
  await p.addInitScript(() => {
    const on = []; window.sent = [];
    window.chrome = Object.assign(window.chrome || {}, { webview: { postMessage: m => window.sent.push(m), addEventListener: (t, f) => on.push(f) } });
    window.push = m => on.forEach(f => f({ data: m }));
  });
  await p.goto('https://cuy.home/index.html'); await p.waitForSelector('#sheet:not([hidden])'); await p.click('#sheet .close');
  const sent = type => p.evaluate(t => window.sent.filter(m => m.type === t), type);
  const state = more => p.evaluate(m => window.push(Object.assign({ type: 'state', needs: { fullness: 80, vitaminC: 70, energy: 60, mood: 90, cleanliness: 50, teeth: 70, health: 90 }, poops: 0, roster: [], desktopPigIds: [] }, m)), more);

  await state({ needsNaming: true });
  assert.equal((await sent('setname')).length, 1, 'the first pig gets its name');
  await p.evaluate(() => { GAME.s.level = 4; GAME.s.coins = 5000; }); // Kuki, then Ned
  assert.equal(await p.evaluate(() => CORE.canHire(GAME.s, 'ned')), false, 'Ned waits for Kuki');
  await p.evaluate(() => { CORE.hire(GAME.s, 'kuki'); CORE.hire(GAME.s, 'ned'); });
  await state(); await state();
  assert.deepEqual((await sent('bistro.join')).map(m => m.pigId), ['kuki', 'ned'], 'each pig joins the app once, in order');

  await state({ roster: [{ id: 'k1', namedId: 'kuki' }, { id: 'n1', namedId: 'ned' }] });
  await p.evaluate(() => DESKTOP.walk('ned', true));
  assert.deepEqual((await sent('pigs.desktopPet')).pop(), { type: 'pigs.desktopPet', pigId: 'n1', on: true }, 'Ned walks out onto the desktop');
  await state({ roster: [{ id: 'k1', namedId: 'kuki' }, { id: 'n1', namedId: 'ned' }], desktopPigIds: ['n1'], update: { available: true, version: '2.0' } });
  assert.deepEqual(await p.evaluate(() => [DESKTOP.onScreen('ned'), DESKTOP.onScreen('kuki'), DESKTOP.update]), [true, false, '2.0']);
  if (OUT) await p.screenshot({ path: path.join(OUT, 'desktop.png') });
  await p.click('#closeBtn');
  assert((await sent('settings')).some(m => m.action === 'close'), 'the window can be closed');

  // the old desktop save is brought over once: not for a brand new player, and not again after "Start again"
  const carry = more => p.evaluate(m => { const s = GAME.s; delete s.migratedDesktop; Object.assign(s, { level: 1, coins: 30, staff: {}, since: Date.now() }); window.push(Object.assign({ type: 'state', roster: [{ id: 'k1', namedId: 'kuki' }], desktopPigIds: [] }, m)); return { coins: s.coins, level: s.level, staff: Object.keys(s.staff), age: Math.round((Date.now() - s.since) / 864e5), done: s.migratedDesktop }; }, more);
  const born = new Date(Date.now() - 40 * 864e5).toISOString();
  assert.deepEqual(await carry({ clovers: 0, pigDays: 0, birthDateUtc: born }), { coins: 30, level: 1, staff: [], age: 0, done: 1 }, 'a new player starts from the beginning');
  assert.deepEqual(await carry({ clovers: 700, pigDays: 40, birthDateUtc: born, roster: [{ id: 'k1', namedId: 'kuki' }, { id: 'n1', namedId: 'ned' }] }), { coins: 700, level: 5, staff: ['ned'], age: 40, done: 1 }, 'an old player keeps the pigs, the age and the clovers');
  await p.click('#menuBtn'); await p.click('[data-act="view:reset"]'); await p.click('[data-act=erase]');
  await state({ clovers: 700, pigDays: 40, roster: [{ id: 'k1', namedId: 'kuki' }] });
  assert.equal(await p.evaluate(() => GAME.s.coins), 30, 'starting again does not bring the clovers back');

  // 2. a copy opened from the disk
  const q = await open(); await q.goto('file://' + ROOT + '/index.html'); await q.waitForSelector('#sheet:not([hidden])');

  assert.deepEqual(bad.filter(x => !/^failed .*(sw\.js|webmanifest)$/.test(x)), [], 'no missing files, no errors');
  console.log('PASS'); await b.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
