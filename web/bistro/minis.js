// The two small games: catching the harvest and dish pairs.
(function () {
  'use strict';
  const D = window.DATA, C = window.CORE, S = window.SCENE, X = {}; let api;
  const quit = () => { const b = api.full(false); api.save(); return b; };
  const head = t => `<div class="top"><button class="sq" data-a="back" aria-label="Back">${api.ic('i_back_arrow', 2)}</button><h2>${t}</h2><b id="mTime" style="color:#fbf0d9;min-width:44px;text-align:center;font-size:19px"></b></div>`;
  function result(game, score, line, again) {
    const r = C.miniReward(api.s, game, score, api.dayKey()), o = document.createElement('div'); api.save(); api.snd.play('game_end', .45);
    o.className = 'over'; o.innerHTML = `<h2>${line}</h2><p>Score ${score}${r.best ? ', your best so far' : ''}</p><div class="big">${api.ic('i_clover', 2)} +${r.coins}</div>${r.full ? '' : '<p>Full rewards return tomorrow</p>'}<div class="row" style="width:240px"><button class="btn plain" data-a="back">Back</button><button class="btn gold" data-a="again">Again</button></div>`;
    document.getElementById('full').append(o); o.querySelector('[data-a=again]').onclick = e => { e.stopPropagation(); again(); };
  }
  X.open = (k, a) => { api = a; api.snd.play('game_start', .35); (k === 'catch' ? katch : memory)(); };

  function katch() {
    const box = api.full(true); let dead = false;
    box.innerHTML = head('Veggie catch') + '<div class="play"><canvas></canvas></div>';
    box.onclick = e => { if (e.target.closest('[data-a=back]')) { dead = true; box.onclick = null; quit(); } };
    const pl = box.querySelector('.play'), cv = pl.querySelector('canvas'), g = cv.getContext('2d'), r = pl.getBoundingClientRect(), k = Math.max(1, Math.floor(r.width / 184 * devicePixelRatio)) / devicePixelRatio;
    const W = cv.width = Math.ceil(r.width / k), H = cv.height = Math.ceil(r.height / k); cv.style.width = W * k + 'px'; cv.style.height = H * k + 'px'; g.imageSmoothingEnabled = false;
    const A = window.ATLAS.s, at = S.img.atlas, spr = (n, x, y) => { const a = A[n]; g.drawImage(at, a[0], a[1], a[2], a[3], Math.round(x), Math.round(y), a[2], a[3]); };
    const good = C.crops(api.s), LEN = 40, items = [], pops = []; let x = W / 2, tx = x, left = false, t = 0, next = .8, score = 0, combo = 0, last = 0, stun = 0;
    const move = e => { tx = Math.max(24, Math.min(W - 24, (e.clientX - r.left) / k)); }; pl.onpointerdown = e => { api.snd.unlock(); move(e); }; pl.onpointermove = e => { if (e.pointerType === 'mouse' || e.buttons) move(e); };
    const bg = S.img['garden_day'], hz = Math.round(H * .5);
    function loop(ms) {
      if (dead || !cv.isConnected) return; const dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms; t += dt; stun = Math.max(0, stun - dt); next -= dt;
      if (next <= 0 && t < LEN - 2) { next = Math.max(.34, .85 - t * .012) * (.8 + Math.random() * .4); const bad = Math.random() < .2 + t * .002, gold = !bad && Math.random() < .07; items.push({ x: 14 + Math.random() * (W - 28), y: -16, v: 62 + t * 1.9 + Math.random() * 22, n: bad ? 'i_onion' : gold ? 'i_star' : 'i_' + good[Math.floor(Math.random() * good.length)], bad, gold, r: Math.random() * 6 }); }
      const d = tx - x, v = (stun ? 60 : 260) * dt; if (Math.abs(d) > 1) { x += Math.sign(d) * Math.min(Math.abs(d), v); if (Math.abs(d) > 3) left = d < 0; }
      const fy = H - 26;
      for (const i of items) { i.y += i.v * dt; if (!i.hit && i.y > fy - 50 && i.y < fy - 26 && Math.abs(i.x - x) < 25) { i.hit = 1; if (i.bad) { combo = 0; stun = 1; score = Math.max(0, score - 3); pops.push([i.x, i.y, '-3', 0, '#f7c0ae']); api.snd.play('game_miss', .3); } else { combo++; const p = (i.gold ? 5 : 1) + (combo >= 10 ? 1 : 0); score += p; pops.push([i.x, i.y, '+' + p, 0, i.gold ? '#ffd166' : '#fbf0d9']); api.snd.play('game_catch', .35); } } else if (!i.hit && i.y > H + 10) { i.hit = 1; if (!i.bad) combo = 0; } }
      for (let i = items.length; i--;) if (items[i].hit) items.splice(i, 1);
      g.fillStyle = '#b9c9c4'; g.fillRect(0, 0, W, H); const ox = Math.round((W - 256) / 2); g.drawImage(bg, 0, 1, 256, 1, ox, 0, 256, hz); g.drawImage(bg, ox, hz - 52); for (let y = hz + 92, q = 0; y < H; y += 74, q++) { g.save(); if (q % 2) g.drawImage(bg, 0, 70, 256, 74, ox, y, 256, 74); else { g.translate(0, y + 74); g.scale(1, -1); g.drawImage(bg, 0, 70, 256, 74, ox, 0, 256, 74); } g.restore(); }
      const mv = Math.abs(d) > 3, f = Math.floor(t * (mv ? 14 : 8)) % (mv ? 8 : 16), row = mv ? 1 : 0;
      g.fillStyle = 'rgba(36,24,36,.25)'; g.beginPath(); g.ellipse(x, fy + 1, 22, 4, 0, 0, 7); g.fill(); g.save(); g.translate(Math.round(x), fy); if (left) g.scale(-1, 1); if (stun && Math.floor(t * 12) % 2) g.globalAlpha = .6; g.drawImage(S.img.kuki, f * 64, row * 64, 64, 64, -32, -59, 64, 64); g.restore();
      const b = A.veg_basket; g.drawImage(at, b[0], b[1] + 16, b[2], b[3] - 16, Math.round(x - 26), fy - 50, b[2], b[3] - 16);
      for (const i of items) spr(i.n, i.x - 8 + Math.sin(t * 3 + i.r) * 1.5, i.y - 8);
      g.font = '14px "Jersey 20"'; g.textAlign = 'center'; for (let i = pops.length; i--;) { const p = pops[i]; p[3] += dt; if (p[3] > .7) { pops.splice(i, 1); continue; } g.fillStyle = '#47281c'; g.fillText(p[2], p[0] + 1, p[1] - p[3] * 28 + 1); g.fillStyle = p[4]; g.fillText(p[2], p[0], p[1] - p[3] * 28); }
      document.getElementById('mTime').textContent = Math.max(0, Math.ceil(LEN - t)); box.querySelector('h2').textContent = 'Caught ' + score;
      if (t >= LEN) return result('catch', score, 'What a harvest', katch); requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  function memory() {
    const box = api.full(true), pool = Object.keys(D.DISHES).sort(() => Math.random() - .5).slice(0, 8), cards = pool.concat(pool).map(d => [Math.random(), d]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    box.innerHTML = head('Dish memory') + `<div class="mem">${cards.map((_, i) => `<button data-i="${i}" aria-label="Card ${i + 1}"></button>`).join('')}</div>`;
    let up = [], busy = false, tries = 0, found = 0; const back = api.ic('i_pig_head', 3), el = [...box.querySelectorAll('.mem button')]; el.forEach(e => { e.innerHTML = back; }); const count = document.getElementById('mTime'); count.textContent = '0';
    box.onclick = e => {
      if (e.target.closest('[data-a=back]')) { box.onclick = null; return quit(); }
      const b = e.target.closest('.mem button'); if (!b || busy || b.classList.contains('up') || b.classList.contains('ok')) return; api.snd.unlock();
      const i = +b.dataset.i; b.classList.add('up'); b.innerHTML = api.ic('dish_' + cards[i], 2); b.setAttribute('aria-label', D.DISHES[cards[i]].name); api.snd.play('card_flip', .3); up.push(i); if (up.length < 2) return;
      count.textContent = ++tries; const [p, q] = up; up = [];
      if (cards[p] === cards[q]) { for (const n of [p, q]) { el[n].classList.remove('up'); el[n].classList.add('ok'); } api.snd.play('card_pair', .35); if (++found === 8) setTimeout(() => { if (box.querySelector('.mem')) result('memory', Math.max(8, 44 - tries), `All pairs in ${tries} tries`, memory); }, 500); }
      else { busy = true; setTimeout(() => { for (const n of [p, q]) { el[n].classList.remove('up'); el[n].innerHTML = back; el[n].setAttribute('aria-label', 'Card ' + (n + 1)); } busy = false; }, 750); }
    };
  }
  window.MINIS = X;
})();
