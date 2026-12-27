// Builds web/bistro/crystals-data.js, the pictures of the crystal book.
//   node tools/art/crystals/build.js [preview.png]
// Big pictures come from drawings.js, small ones from the game sprites (atlas and pig sheets), pixel for pixel.
'use strict';
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../..'), WEB = path.join(ROOT, 'web/bistro');
global.window = {};
require('./drawings.js'); require(path.join(WEB, 'assets/atlas.js')); const DATA = require(path.join(WEB, 'data.js'));
const png = f => 'data:image/png;base64,' + fs.readFileSync(path.join(WEB, 'assets', f)).toString('base64');
const BIG = 80;                       // cells on one side
const MAX_COLOURS = 14;
const SMALL = [['i_carrot', 'Carrot', '#bfe0c2'], ['i_cherry_tomato', 'Tomato', '#f6e2a0'], ['i_blueberry', 'Blueberries', '#f7b9b4'], ['i_bell_pepper', 'Pepper', '#b5dcea'],
  ['dish_carrot_muffin', 0, '#b5dcea'], ['dish_garden_salad', 0, '#f7b9b4'], ['dish_tomato_soup', 0, '#bfe0c2'], ['dish_garden_pizza', 0, '#c9b8e0'], ['dish_blueberry_pie', 0, '#f6e2a0'], ['dish_rainbow_bowl', 0, '#f7b9b4'], ['dish_berry_parfait', 0, '#bfe0c2'], ['dish_party_cake', 0, '#b5dcea']];
const PIGS = [['cuy', 'Cuy', '#b5dcea', '#a9c66c'], ['kuki', 'Kuki', '#f7b9b4', '#d9a066'], ['ned', 'Ned', '#bfe0c2', '#c98f5a'], ['james', 'James', '#f6e2a0', '#a9c66c'], ['glen', 'Glen', '#c9b8e0', '#d9a066'], ['racuch', 'Racuch', '#b5dcea', '#efd3a5'], ['maple', 'Maple', '#f7b9b4', '#a9c66c'], ['poppy', 'Poppy', '#f6e2a0', '#5aa79a']];
(async () => {
  const browser = await chromium.launch(), page = await browser.newPage();
  const out = await page.evaluate(async a => {
    const load = async u => { const i = new Image(); i.src = u; await i.decode(); return i; };
    const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; return [c, g]; };
    const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hex = p => '#' + p.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
    const far = (p, q) => 2 * (p[0] - q[0]) ** 2 + 4 * (p[1] - q[1]) ** 2 + 3 * (p[2] - q[2]) ** 2;
    const near = (list, p) => { let b = 0; list.forEach((q, i) => { if (far(p, q) < far(p, list[b])) b = i; }); return b; };
    // merges the closest pair of colours until the palette is small enough and no two look the same
    const finish = (id, name, set, w, h, px) => {
      let cols = new Map(); for (const p of px) { const k = hex(p); cols.set(k, (cols.get(k) || 0) + 1); }
      let list = [...cols].map(([k, n]) => ({ c: rgb(k), n, own: [k] }));
      for (;;) {
        let best = null; for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const d = far(list[i].c, list[j].c), v = d * Math.sqrt(Math.min(list[i].n, list[j].n)); if (!best || v < best.v) best = { v, d, i, j }; }
        const close = list.length > 1 && list.some((x, i) => list.some((y, j) => j > i && far(x.c, y.c) < 1500 && (best = { i, j })));
        if (!best || (list.length <= a.max && !close)) break;
        let [x, y] = [list[best.i], list[best.j]]; if (y.n > x.n) [x, y] = [y, x]; x.n += y.n; x.own.push(...y.own); list = list.filter(z => z !== y);
      }
      const idx = {}, cell = px.map(p => hex(p)), lum = c => c[0] * .3 + c[1] * .59 + c[2] * .11;
      list.sort((x, y) => lum(y.c) - lum(x.c)); list.forEach((l, i) => l.own.forEach(k => { idx[k] = i; }));
      return { id, name, set, w, h, pal: list.map(l => hex(l.c)), cells: cell.map(k => String.fromCharCode(97 + idx[k])).join('') };
    };
    const res = [], K = 6, INK = rgb('#4a2a20'), pal = [...a.pal.map(rgb), INK];
    for (const p of a.big) {
      const n = a.n, [, g] = cv(n * K, n * K); g.drawImage(await load('data:image/svg+xml;utf8,' + encodeURIComponent(p.svg)), 0, 0, n * K, n * K);
      const d = g.getImageData(0, 0, n * K, n * K).data, px = [];
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const c = new Array(pal.length).fill(0); for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) { const k = ((y * K + j) * n * K + x * K + i) * 4; c[near(pal, [d[k], d[k + 1], d[k + 2]])]++; }
        const ink = c.pop(); px.push(ink > K * K * .5 ? INK : pal[c.indexOf(Math.max(...c))]);
      }
      res.push(finish(p.id, p.name, 'big', n, n, px));
    }
    const atlas = await load(a.atlas);
    const grab = (img, x, y, w, h, W, H, bg, ox, oy) => { const [, g] = cv(W, H); bg(g, W, H); g.drawImage(img, x, y, w, h, ox, oy, w, h); const d = g.getImageData(0, 0, W, H).data, px = []; for (let i = 0; i < d.length; i += 4) px.push([d[i], d[i + 1], d[i + 2]]); return px; };
    for (const [n, name, col] of a.small) {
      const [x, y, w, h] = a.frames[n], W = w + 6, H = h + 6;
      res.push(finish(n.replace(/^(i|dish)_/, 's_'), name, 'small', W, H, grab(atlas, x, y, w, h, W, H, g => { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, W, H); g.fillStyle = col; g.fillRect(1, 1, W - 2, H - 2); g.fillRect(0, 3, W, H - 6); g.fillRect(3, 0, W - 6, H); }, 3, 3)));
    }
    for (const [id, name, sky, floor, src] of a.pigs) {
      const img = await load(src), [, t] = cv(64, 64); t.drawImage(img, 0, 0, 64, 64, 0, 0, 64, 64); const d = t.getImageData(0, 0, 64, 64).data; let x0 = 64, y0 = 64, x1 = 0, y1 = 0;
      for (let i = 0; i < 4096; i++) if (d[i * 4 + 3] > 200) { x0 = Math.min(x0, i % 64); x1 = Math.max(x1, i % 64); y0 = Math.min(y0, i >> 6); y1 = Math.max(y1, i >> 6); }
      const w = x1 - x0 + 1, h = y1 - y0 + 1, W = w + 10, H = h + 12;
      // keep only solid pixels, so that no half-transparent shadow makes extra colours
      const [c, g] = cv(64, 64), im = t.getImageData(0, 0, 64, 64); for (let i = 3; i < im.data.length; i += 4) im.data[i] = im.data[i] > 200 ? 255 : 0; g.putImageData(im, 0, 0);
      res.push(finish('p_' + id, name, 'pigs', W, H, grab(c, x0, y0, w, h, W, H, g => {
        g.fillStyle = sky; g.fillRect(0, 0, W, H); g.fillStyle = '#fffaf0'; for (const [x, y, w] of [[4, 4, 7], [6, 3, 4], [W - 12, 6, 8], [W - 10, 5, 4]]) g.fillRect(x, y, w, 1); g.fillStyle = floor; g.fillRect(0, H - 9, W, 9);
      }, 5, 7)));
    }
    const [c, g] = cv(8 * 168, Math.ceil(res.length / 8) * 168);
    res.forEach((p, i) => { const k = Math.floor(160 / Math.max(p.w, p.h)); [...p.cells].forEach((ch, j) => { g.fillStyle = p.pal[ch.charCodeAt(0) - 97]; g.fillRect(i % 8 * 168 + j % p.w * k, Math.floor(i / 8) * 168 + Math.floor(j / p.w) * k, k, k); }); });
    return { res, img: c.toDataURL() };
  }, { n: BIG, max: MAX_COLOURS, pal: window.PALETTE, big: window.PICTURES.map(p => ({ id: p.id, name: p.name, svg: window.pictureSvg(p, 'hint', 600, 5.4) })), atlas: png('atlas.png'), frames: window.ATLAS.s,
    small: SMALL.map(s => [s[0], s[1] || DATA.DISHES[s[0].slice(5)].name, s[2]]), pigs: PIGS.map(p => [...p, png(`pigs/${p[0]}.png`)]) });
  await browser.close();
  fs.writeFileSync(path.join(WEB, 'crystals-data.js'), '// Generated by tools/art/crystals/build.js. One letter is one cell: a = first colour of pal.\nwindow.PICTURES = [\n' + out.res.map(p => '  ' + JSON.stringify(p)).join(',\n') + '\n];\n');
  if (process.argv[2]) fs.writeFileSync(process.argv[2], Buffer.from(out.img.split(',')[1], 'base64'));
  console.log(out.res.map(p => `${p.id} ${p.w}x${p.h} ${p.pal.length}`).join('\n'));
})();
