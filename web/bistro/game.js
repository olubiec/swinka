// Screens, touch and the main loop.
(function () {
  'use strict';
  const D = window.DATA, C = window.CORE, PS = window.PREPSCENE, S = window.SCENE, A = window.ATLAS, SND = window.SOUND, RS = window.ROOMS;
  const $ = q => document.querySelector(q), KEY = 'cuy-bistro-1', keys = Object.keys;
  let s, sheet = null, seen = {}, warned = {};

  const ic = (n, k, frames) => { const a = A.s[n]; if (!a) return ''; k = k || 2; return `<i class="px" style="width:${a[2] / (frames || 1) * k}px;height:${a[3] * k}px;background-size:${A.w * k}px ${A.h * k}px;background-position:${-a[0] * k}px ${-a[1] * k}px"></i>`; };
  const coin = n => `${ic('i_clover', 1.5)}${fmt(n)}`;
  const fmt = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e5 ? Math.floor(n / 1e3) + 'k' : String(Math.floor(n));
  const toast = (t, icon) => { const e = document.createElement('div'); e.className = 'toast'; e.innerHTML = (icon ? ic(icon, 1.5) : '') + `<span>${t}</span>`; const b = $('#toasts'); while (b.children.length > 1) b.firstChild.remove(); b.append(e); setTimeout(() => e.remove(), 2800); };
  const float = (x, y, html, cls) => { const e = document.createElement('div'); e.className = 'fl ' + (cls || ''); e.style.left = Math.max(46, Math.min(innerWidth - 46, x * S.k)) + 'px'; e.style.top = y * S.k + 'px'; e.innerHTML = html; $('#floats').append(e); setTimeout(() => e.remove(), 1200); };
  const buzz = ms => { if (ms && s.settings.sound && navigator.vibrate) navigator.vibrate(ms); };
  const dayKey = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };

  let saveOk = true, stale = false; // stale: another tab saved the game, this one must not write over it
  const save = () => { if (stale) return; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { if (saveOk) { saveOk = false; toast('This browser cannot save the game'); } } };
  // A save that cannot be read is kept under another name, so the new game does not wipe it out.
  const read = () => { let t = null; try { t = localStorage.getItem(KEY); return JSON.parse(t); } catch (e) { try { if (t) localStorage.setItem(KEY + '-broken', t); } catch (x) { /* full or blocked */ } return null; } };
  const use = raw => { s = C.load(raw, Date.now()); SND.on = s.settings; };

  // ---- top bar, goal, navigation ----
  const NAV = [['garden', 'Garden', 'i_place_garden'], ['kitchen', 'Kitchen', 'i_place_kitchen'], ['bistro', 'Bistro', 'i_place_bistro'], ['room', 'Rooms', 'i_bed'], ['shop', 'Shop', 'i_shop'], ['fun', 'Fun', 'i_palette']];
  let shown = '';
  function hud() {
    const g = C.goal(s), done = C.goalDone(s), now = Date.now();
    const kDot = keys(s.stations).some(a => s.stations[a].jobs.some(j => C.jobProgress(j, now) >= 1)), gDot = s.plots.some(p => p.crop && C.growth(p, now) >= 1), bDot = s.tables.some(t => t.phase === 'wait' && s.stock[t.dish] > 0);
    const sig = [s.coins, s.level, Math.floor(s.xp), s.goal, g && Math.min(g.n, s.stats[g.stat] || 0), kDot, gDot, bDot, S.place, C.orderReady(s), !!s.order, keys(D.DISHES).some(d => C.starReady(s, d) && s.coins >= C.starCost(s, d)), C.nextPig(s), C.atDoor(s), s.present.day, s.settings.music, rushSig(), RS.sig(s)].join();
    if (sig === shown || pressing) return; shown = sig; // never redraw a button under the finger
    $('#hudLevel').textContent = s.level; $('#hudXp').style.width = Math.min(100, s.xp / C.xpNeed(s.level) * 100) + '%'; $('#hudCoins').textContent = fmt(s.coins);
    $('#ordersBtn').hidden = !s.order && s.level < D.ORDER.level; $('#ordersBtn').classList.toggle('dot', C.orderReady(s));
    const b = $('#goal'); b.hidden = !g || S.place === 'room' && (RS.edit || !done && !g.room); if (g) { b.className = done ? 'done' : ''; b.innerHTML = ic(done ? 'i_gift' : 'i_star', 1.5) + `<span>${g.text}</span><small>${done ? 'Collect +' + g.coins : Math.min(g.n, s.stats[g.stat] || 0) + '/' + g.n}</small>`; }
    RS.hud(s);
    const nx = C.nextPig(s), at = C.atDoor(s), w = $('#wait'); w.hidden = !nx || nx === 'kuki' || S.place === 'room'; if (!w.hidden) { w.className = at ? 'here' : ''; w.innerHTML = ic(at ? 'i_heart' : D.ARRIVALS[nx] ? 'i_x_timer' : 'i_pig_head', 1.5) + `<span>${D.STAFF[nx].name}</span>` + (at ? 'is here!' : D.ARRIVALS[nx] ? until(nx, true) : 'level ' + D.STAFF[nx].level); }
    rushHud(); $('#note').innerHTML = ic(s.settings.music ? 'i_music_note' : 'i_x_music_off', 1.5);
    const dots = { garden: gDot, kitchen: kDot, bistro: bDot, room: keys(s.wish).length > 0, shop: keys(D.DISHES).some(d => C.starReady(s, d) && s.coins >= C.starCost(s, d)), fun: C.presentReady(s, dayKey()) };
    document.querySelectorAll('#nav button').forEach(e => { e.classList.toggle('on', e.dataset.p === S.place); e.classList.toggle('dot', !!dots[e.dataset.p] && S.place !== e.dataset.p); });
  }
  function playerSfx(p, stop) {
    if (stop) { if (p === 'player_turntable' || p === 'player_portable' || p === 'player_gramophone') SND.play('rec_stop', .25); return; }
    if (p === 'player_cassette') SND.play('rec_tape', .25);
    else if (p === 'player_jukebox') SND.play('rec_coin', .25);
    else if (p === 'player_boombox') SND.play('ui_switch_on', .25);
    else SND.play('rec_needle', .25);
  }
  function syncAmb() {
    if (!s) return;
    const now = Date.now(), w = S.weather && S.weather.type, sky = S.sky(now), night = (sky.t > .5 ? sky.b : sky.a) === 'night' || (sky.t > .5 ? sky.b : sky.a) === 'evening';
    if (S.place === 'kitchen') {
      const pot = s.stations.pot && s.stations.pot.jobs.length > 0, oven = s.stations.oven && s.stations.oven.jobs.length > 0;
      SND.loop('kitchen', pot ? 'simmer_loop' : oven ? 'oven_loop' : null, .08);
    } else SND.loop('kitchen', null);
    if (w === 'rain') return SND.loop('amb', S.place === 'garden' ? 'amb_rain_out' : 'amb_rain_in', S.place === 'garden' ? .16 : .10);
    if (S.place === 'garden') return SND.loop('amb', night ? 'amb_garden_night' : 'amb_garden_day', night ? .10 : .12);
    if (S.place === 'bistro') {
      const fire = /fireplace_on|brazier_on/.test(s.decor.hearth) && !s.dark.hearth;
      const busy = s.tables.some(t => t.open && t.phase !== 'empty');
      return SND.loop('amb', fire ? 'amb_fire' : busy ? 'amb_bistro' : null, fire ? .10 : .08);
    }
    if (S.place === 'room' && RS.live) {
      const fire = RS.live.room.items.some(i => /fireplace_on|brazier_on/.test(i.id) && !i.l);
      return SND.loop('amb', fire ? 'amb_fire' : null, .10);
    }
    SND.loop('amb', null);
  }
  function goTo(p) { const prev = S.place; RS.leave(); S.place = p; const low = p === 'garden' || p === 'room'; $('#app').classList.toggle('inroom', p === 'room'); $('#roombar').hidden = $('#plate').hidden = p !== 'room'; S.fx = []; $('#floats').textContent = ''; $('#seeds').hidden = p !== 'garden'; if (p === 'garden') { seeds(); if (prev !== 'garden') SND.play('gate', .15); } S.bottom = Math.ceil((66 + (low ? 74 : 0) + safeB()) / S.k); if (p === 'room') RS.enter(); syncAmb(); shown = ''; hud(); }
  const safeB = () => parseFloat(getComputedStyle($('#nav')).paddingBottom) || 0;
  let seedSig = '', seedListSig = '', dragBar = null, barDragged = false;
  function seeds() {
    const crops = C.crops(s), next = keys(D.CROPS).find(c => D.CROPS[c].level > s.level);
    const listSig = crops.join(',') + '|' + (next || '');
    const sig = s.seed + '|' + listSig + '|' + JSON.stringify(s.veg); if (sig === seedSig || pressing) return; seedSig = sig;
    const box = $('#seeds');
    if (listSig !== seedListSig) {
      seedListSig = listSig; const x = box.scrollLeft;
      box.innerHTML = crops.map(c => `<button data-c="${c}" class="${c === s.seed ? 'on' : ''}" aria-label="Plant ${D.CROPS[c].name}">${ic('i_' + c, 2)}<span>${D.CROPS[c].name}</span><sup>${s.veg[c] || 0}</sup></button>`).join('') + (next ? `<button disabled style="opacity:.6">${ic('i_padlock', 2)}<span>Level ${D.CROPS[next].level}</span></button>` : '');
      box.scrollLeft = x;
    } else {
      box.querySelectorAll('button[data-c]').forEach(b => {
        const c = b.dataset.c; b.classList.toggle('on', c === s.seed);
        const sup = b.querySelector('sup'); const v = String(s.veg[c] || 0); if (sup && sup.textContent !== v) sup.textContent = v;
      });
    }
  }
  $('#seeds').addEventListener('click', e => { if (barDragged) { barDragged = false; return; } const b = e.target.closest('[data-c]'); if (b) { s.seed = b.dataset.c; SND.play('pop', .3); b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' }); seeds(); } });
  const HBAR = '#seeds, #roombar, .tabs, .pal';
  addEventListener('wheel', e => {
    const bar = e.target.closest && e.target.closest(HBAR); if (!bar || bar.scrollWidth <= bar.clientWidth) return;
    if (Math.abs(e.deltaY) >= Math.abs(e.deltaX) && e.deltaY) { bar.scrollLeft += e.deltaY; e.preventDefault(); }
  }, { passive: false });
  addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const bar = e.target.closest && e.target.closest(HBAR); if (!bar || bar.scrollWidth <= bar.clientWidth) return;
    const r = bar.getBoundingClientRect(); if (e.clientY > r.top + bar.clientHeight) return;
    dragBar = { bar, x: e.clientX, sl: bar.scrollLeft, moved: false };
  }, true);
  addEventListener('pointermove', e => {
    if (!dragBar) return; const dx = e.clientX - dragBar.x;
    if (!dragBar.moved && Math.abs(dx) > 5) dragBar.moved = true;
    if (dragBar.moved) { e.preventDefault(); dragBar.bar.scrollLeft = dragBar.sl - dx; }
  }, true);
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => {
    if (!dragBar) return; if (dragBar.moved) { barDragged = true; setTimeout(() => { barDragged = false; }, 0); } dragBar = null;
  }, true);
  addEventListener('click', e => { if (barDragged && e.target.closest && e.target.closest(HBAR)) { e.preventDefault(); e.stopPropagation(); barDragged = false; } }, true);

  // ---- sheets ----
  const VIEW = {};
  const open = (name, arg) => { const was = !!sheet; sheet = { name, arg }; $('#sheet').hidden = false; if (!was) SND.play(name === 'diary' ? 'diary_page' : 'ui_open', name === 'diary' ? .25 : .2); paint(true); };
  const close = () => { if (sheet) SND.play('ui_close', .15); sheet = null; $('#sheet').hidden = true; save(); };
  function paint(top) { if (!sheet) return; const v = VIEW[sheet.name](sheet.arg), b = $('#sheet .body'), y = b.scrollTop; $('#sheet h2').textContent = v[0]; b.innerHTML = v[1]; b.scrollTop = top ? 0 : y; b.querySelectorAll('.tabs').forEach(t => { const on = t.querySelector('.on'); if (on) t.scrollLeft = on.offsetLeft - t.offsetLeft - 60; }); b.querySelectorAll('canvas.pig').forEach(c => S.pigCanvas(c.dataset.pig, c, c.dataset.anim)); }
  const btn = (act, html, off, cls) => `<button class="btn ${cls || ''}" data-act="${act}" ${off ? 'disabled' : ''}>${html}</button>`;
  const pigEl = (id, anim) => `<canvas class="pig" width="64" height="64" data-pig="${id}" data-anim="${anim || 'idle'}"></canvas>`;

  const starRow = d => `<div class="stars">${D.RECIPE.cost.map((_, i) => ic(i < C.stars(s, d) ? 'i_star' : 'i_x_star_empty', 1)).join('')}</div>`;
  const recipeShop = () => {
    const cost = C.feastCost(s), more = d => Math.round(C.price(s, d)) + ' to ' + Math.round(D.DISHES[d].price * (1 + (C.stars(s, d) + 1) * D.RECIPE.more)), done = d => s.stats['dish_' + d] || 0;
    const feast = s.level < D.FEAST.level ? '' : `<div class="card">${ic('dish_party_cake', 2)}<div class="t"><b>A feast for the whole town</b><span>${D.FEAST.charm} charm for good: more guests, bigger tips.${s.feasts ? ' Feasts so far: ' + s.feasts + '.' : ''}</span></div>${btn('feast', coin(cost), s.coins < cost, 'gold')}</div>`;
    return `<p style="margin-bottom:10px">Cook a dish often to earn its stars. Every star makes it sell for more.</p><div class="list">${feast}` + C.dishes(s).reverse().map(d => {
      const n = C.stars(s, d), need = D.RECIPE.cooked[n], c = C.starCost(s, d);
      return `<div class="card">${ic('dish_' + d, 2)}<div class="t"><b>${D.DISHES[d].name}</b>${starRow(d)}<span>${!c ? 'Perfect. Sells ' + Math.round(C.price(s, d)) : done(d) < need ? `Cooked ${done(d)} of ${need} times` : 'Sells ' + more(d)}</span></div>${!c ? ic('i_check', 2) : done(d) < need ? '' : btn('perfect:' + d, coin(c), s.coins < c, 'gold')}</div>`;
    }).join('') + '</div>';
  };

  VIEW.station = at => {
    const st = s.stations[at], cost = D.UPGRADE_COST[st.lv - 1], now = Date.now();
    const list = keys(D.DISHES).filter(d => D.DISHES[d].at === at), known = list.filter(d => D.DISHES[d].level <= s.level).reverse(), next = list.find(d => D.DISHES[d].level > s.level);
    const why = { busy: 'Busy', full: 'Counter full', veg: 'Need veg' };
    const jobs = st.jobs.map(j => { const l = Math.ceil(j.dur * (1 - C.jobProgress(j, now))); return `<span>${ic('dish_' + j.dish, 1.5)} ${l ? l + ' s' : 'ready'}</span>`; }).join('');
    return [`${D.STATIONS[at].name}, level ${st.lv}`, `${jobs ? `<div class="need" style="margin:0 0 8px">${jobs}</div>` : ''}<div class="list"><button class="card" data-act="hand" aria-pressed="${s.settings.hand}">${ic('i_star', 2)}<div class="t"><b>Cook by hand</b><span>${s.settings.hand ? 'A perfect batch gives one more portion' : 'Off: plain batches, no steps'}</span></div><b>${s.settings.hand ? 'On' : 'Off'}</b></button>` + known.map(d => {
      const x = D.DISHES[d], w = C.whyNot(s, d), want = s.tables.filter(t => t.phase === 'wait' && t.dish === d).length;
      return `<div class="card">${ic('dish_' + d, 2)}<div class="t"><b>${x.name}</b>${C.stars(s, d) ? starRow(d) : ''}<div class="need">${keys(x.need).map(v => `<span class="${(s.veg[v] || 0) < x.need[v] ? 'no' : ''}">${ic('i_' + v, 1)}${s.veg[v] || 0}/${x.need[v]}</span>`).join('')}</div><span>${want ? `<b style="display:inline;font-size:15px;color:#a1392a">${want} waiting</b>, ` : ''}${s.stock[d] || 0} ready, sells ${Math.round(C.price(s, d))}</span></div>${btn('cook:' + d, w ? why[w] : D.STATIONS[at].verb, !!w)}</div>`;
    }).join('') + (next ? `<div class="card off">${ic('i_padlock', 2)}<div class="t"><b>${D.DISHES[next].name}</b><span>New recipe at level ${D.DISHES[next].level}</span></div></div>` : '') + '</div>' +
      (cost ? btn('upgrade:' + at, `Upgrade: ${D.STATION_SLOTS[st.lv] > D.STATION_SLOTS[st.lv - 1] ? 'one more dish at once' : 'faster cooking'} ${coin(cost)}`, s.coins < cost, 'gold wide') : '')];
  };
  // ---- cooking by hand: four small games, see D.PREP ----
  let prep = null;
  const WORD = ['Missed', 'Good', 'Perfect'], RESULT = { perfect: ['Perfect batch', () => `+${D.PREP.extra} portion, and it is ready sooner`], good: ['Good batch', () => 'It is ready sooner'], plain: ['Plain batch', () => 'Tasty all the same'], botched: ['Spoiled batch', () => `${D.PREP.botch} portion less`] };
  const flawsOf = p => p.flaws.filter(Boolean);
  function resultView(p, at) {
    const bad = flawsOf(p), last = bad[bad.length - 1], full = p.points.length === 3 && p.points.every(n => n === 2);
    const title = p.done === 'botched' ? last[0] + '!' : RESULT[p.done][0], look = p.done === 'botched' ? last[1] : p.done === 'perfect' ? 'gold' : bad.length ? last[1] : '';
    const why = p.done === 'botched' ? `${RESULT.botched[0]}: ${bad.map(f => f[0].toLowerCase()).join(' and ')}. ` : bad.length ? `A bit ${last[0].toLowerCase()}. ` : full ? D.PREP.praise[at] + '. ' : '';
    return { title, look, text: why + RESULT[p.done][1]() };
  }
  function startPrep(d, job) { prep = { d, job, points: [], flaws: [], x: 0, t: 0, last: 0, wait: 0 }; PS.reset(); aim(); open('prep'); requestAnimationFrame(movePrep); }
  const stepOf = p => D.PREP.steps[D.DISHES[p.d].at][Math.min(p.points.length, 2)];
  function aim() { const p = prep, k = stepOf(p)[1]; p.kind = k; p.t = 0; p.x = 0; p.wait = 0; p.hold = false; p.thrown = []; p.count = D.PREP.count.n * D.PREP.count.each; p.tick = 0; p.mid = .28 + Math.random() * .56; p.g = k === 'beat' ? C.beatNew(s, p.d) : k === 'heat' ? C.heatNew(s, p.d) : k === 'order' ? C.orderNew(s, p.d) : null; }
  const pc = v => (v * 100).toFixed(2) + '%', zone = (mid, w, c) => `<i class="${c}" style="left:${pc(mid - w / 2)};width:${pc(w)}"></i>`;
  const HINT = { stop: 'Stop on the gold', beat: 'Tap when it is under the knife', heat: 'Hold to push up, let go to drop. Stay in the green', order: 'Remember the order' };
  const hint = (p, name) => name === 'Knead' ? 'Tap when the dough is under the paw' : HINT[p.kind];
  // the scene of the step, with the countdown or the verdict on top of it
  const stage = p => `<div class="stage"><canvas class="scene" width="${PS.W}" height="${PS.H}"></canvas>${pigEl(s.staff.ned ? 'ned' : 'kuki', p.wait && p.points[p.points.length - 1] ? 'happy' : 'idle')}${p.wait ? `<b class="stamp p${p.points[p.points.length - 1]}">${said(p)}!</b>` : p.count > 0 ? `<b class="count">${Math.ceil(p.count / D.PREP.count.each)}</b>` : ''}</div>`;
  const word = (p, i) => p.flaws[i] ? p.flaws[i][0] : WORD[p.points[i]];
  const said = p => word(p, p.points.length - 1);
  function prepBoard(p, name) {
    const off = p.wait || p.count > 0 ? 'disabled' : '', main = `<button class="btn gold wide stop" ${off}>${name}</button>`, g = p.g;
    if (p.kind === 'order') {
      const ready = p.count <= 0, shown = ready && p.t < g.show;
      return `<div class="seq">${g.seq.map((v, i) => `<span class="${i < g.at ? 'done' : ''}">${shown || i < g.at ? ic('i_' + v, 2) : '?'}</span>`).join('')}</div><p aria-live="polite">${p.wait ? said(p) : !ready || shown ? HINT.order : 'Now tap them back'}</p><div class="ings">${g.items.map(v => `<button class="btn ing" data-v="${v}" ${off || shown ? 'disabled' : ''} aria-label="${D.CROPS[v].name}">${ic('i_' + v, 2)}</button>`).join('')}</div>`;
    }
    const bar = p.kind === 'beat' ? g.notes.map((v, i) => zone(PS.lane(v, p.x), g.window * 2 * PS.SPREAD, 'note' + (g.hit.includes(i) ? ' hit' : ''))).join('') : p.kind === 'heat' ? zone(C.heatMid(g), g.zone, 'ok zone') : zone(p.mid, D.PREP.good, 'ok') + zone(p.mid, C.prepGold(s, p.d), 'top');
    return `<div class="gauge ${p.kind}">${bar}<em style="left:${pc(p.kind === 'heat' ? g.x : p.kind === 'beat' ? PS.HIT : p.x)}"></em></div>${p.kind === 'heat' ? `<div class="meter"><i style="width:${pc(Math.min(1, g.in / D.PREP.heat.len / D.PREP.heat.gold))}"></i></div>` : ''}<p aria-live="polite">${p.wait ? said(p) : hint(p, name)}</p>${main}`;
  }
  const tally = p => `<div class="tally">${[0, 1, 2, 3, 4, 5].map(i => `<span style="animation-delay:${i * .12}s">${ic(i < p.points.reduce((a, b) => a + b, 0) ? 'i_star' : 'i_x_star_empty', 2)}</span>`).join('')}</div>`;
  VIEW.prep = () => {
    const p = prep, at = D.DISHES[p.d].at, names = D.PREP.steps[at].map(x => x[0]), n = p.points.length, now = Math.min(p.wait ? n - 1 : n, 2);
    const steps = `<div class="steps">${names.map((t, i) => `<span class="${i < n ? 'p' + p.points[i] : i === now ? 'on' : ''}"><b>${t}</b><small>${i < n ? word(p, i) : p.done ? 'Skipped' : i + 1 + ' of 3'}</small></span>`).join('')}</div>`, pig = pigEl(s.staff.ned ? 'ned' : 'kuki', p.done && p.done !== 'botched' ? 'happy' : 'idle');
    if (p.done) { const r = resultView(p, at); return [D.DISHES[p.d].name, `<div class="center prep">${steps}<div class="who">${pig}<span class="dish ${r.look}">${ic('dish_' + p.d, 3)}</span></div>${tally(p)}<div class="big">${r.title}</div><p>${r.text}</p>${btn('station:' + at, 'Cook more', false, 'wide')}${btn('close', 'Done', false, 'plain wide')}</div>`]; }
    return [D.DISHES[p.d].name, `<div class="center prep">${steps}${stage(p)}${prepBoard(p, names[now])}</div>`];
  };
  function movePrep(ms) {
    const p = prep; if (!p || p.done || !sheet || sheet.name !== 'prep') return; requestAnimationFrame(movePrep);
    const dt = Math.min(.05, (ms - p.last) / 1000 || 0); p.last = ms; // a slow frame slows the marker down, it never jumps
    const cv = $('#sheet canvas.scene'); if (cv) PS.draw(cv, p, stepOf(p.wait ? { d: p.d, points: p.points.slice(0, -1) } : p)[0], ms);
    if (p.wait) { p.wait -= dt; if (p.wait <= 0) { if (p.points.length < 3 && !p.spoiled) aim(); else { p.done = p.spoiled || C.prepare(s, p.job, p.points.reduce((a, b) => a + b, 0), 0); if (p.done === 'botched') SND.play('ui_no', .35); else SND.note(p.done === 'perfect' ? [523, 659, 784, 1046] : p.done === 'good' ? [523, 659] : [440]); save(); } paint(); } return; }
    if (p.count > 0) { // nothing moves and nothing counts until the count is over
      p.count -= dt; const n = Math.ceil(p.count / D.PREP.count.each), el = $('#sheet .count');
      if (p.count <= 0) { p.count = 0; SND.note([1046], .18); paint(); } else if (n !== p.tick) { p.tick = n; SND.note([523], .12); if (el) { el.textContent = n; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; } }
      return;
    }
    if (p.kind === 'order') { const was = p.t < p.g.show; p.t += dt; if (was && p.t >= p.g.show) paint(); return; }
    if (p.kind === 'heat') {
      const g = p.g, over = C.heatStep(g, p.hold, dt), em = $('#sheet .gauge em'), z = $('#sheet .gauge .zone'), m = $('#sheet .prep .meter i');
      if (em) { em.style.left = pc(g.x); z.style.left = pc(C.heatMid(g) - g.zone / 2); m.style.width = pc(Math.min(1, g.in / D.PREP.heat.len / D.PREP.heat.gold)); }
      if (over) score(C.heatPoints(g)); return;
    }
    if (p.kind === 'beat') { p.x += dt * p.g.speed; if (p.x >= 1) { p.x = 1; score(C.beatPoints(p.g)); return; } }
    else { p.t += dt * C.prepSpeed(p.d, p.points.length); const u = p.t % 2; p.x = u > 1 ? 2 - u : u; }
    if (p.kind === 'beat') { const l = document.querySelectorAll('#sheet .gauge .note'); p.g.notes.forEach((v, i) => { if (l[i]) l[i].style.left = pc(PS.lane(v, p.x) - p.g.window * PS.SPREAD); }); return; }
    const m = $('#sheet .gauge em'); if (m) m.style.left = p.x * 100 + '%';
  }
  const cookSound = v => { const at = D.DISHES[prep.d].at; SND.play(at === 'pot' ? 'pot' : at === 'oven' ? 'oven' : 'chop', v); };
  function score(n) {
    const p = prep, [name, kind] = stepOf(p), list = D.PREP.flaws[name]; buzz(n === 2 ? 18 : n ? 8 : 0);
    p.flaws.push(n ? null : list[Math.min(C.flaw(kind, p.g, p.x, p.mid), list.length - 1)]); p.points.push(n);
    if (flawsOf(p).length >= D.PREP.botchAt) { p.spoiled = C.prepare(s, p.job, 0, flawsOf(p).length); save(); } // at once: closing the sheet does not save the batch
    p.wait = D.PREP.count.verdict; p.hold = false; PS.verdict(n); if (n) SND.note(n === 2 ? [784, 1046] : [659]); else SND.play('ui_no', .25); cookSound(.35); paint(); }
  const playing = () => prep && !prep.wait && !(prep.count > 0) && !prep.done && sheet && sheet.name === 'prep';
  function press() { // the big button: stop the marker, hit a note, or turn the flame up
    if (!playing()) return; const p = prep;
    if (p.kind === 'stop') score(C.prepPoints(p.x, p.mid, C.prepGold(s, p.d)));
    else if (p.kind === 'heat') p.hold = true;
    else if (p.kind === 'beat') { const i = C.beatTap(p.g, p.x); PS.tap(i < 0 ? '' : stepOf(p)[0] === 'Knead' ? '#fbefd8' : '#8fc06a'); if (i < 0) SND.play('ui_no', .2); else { buzz(8); cookSound(.3); const n = document.querySelectorAll('#sheet .gauge .note')[i]; if (n) n.classList.add('hit'); } }
  }
  function tapIng(v) {
    if (!playing() || prep.t < prep.g.show) return; const g = prep.g;
    const ok = C.orderTap(g, v); PS.add(prep, v, ok); if (ok) { buzz(8); cookSound(.3); SND.note([523 + g.at * 90], .15); } else SND.play('ui_no', .25);
    if (g.at >= g.seq.length || g.bad > 1) score(C.orderPoints(g)); else paint();
  }
  // a game reacts when the finger lands, not when it leaves; a click without a finger is the keyboard
  $('#sheet').addEventListener('pointerdown', e => { const b = e.target.closest('.stop, .ing'); if (!b) return; e.preventDefault(); SND.unlock(); if (b.classList.contains('ing')) tapIng(b.dataset.v); else press(); });
  $('#sheet').addEventListener('click', e => { if (e.detail) return; const b = e.target.closest('.stop, .ing'); if (!b) return; if (b.classList.contains('ing')) { tapIng(b.dataset.v); const n = $(`#sheet .ing[data-v="${b.dataset.v}"]`); if (n) n.focus(); } else if (prep && prep.kind !== 'heat') { press(); setTimeout(() => { const n = $('#sheet .stop'); if (n) n.focus(); }, 700); } });
  $('#sheet').addEventListener('contextmenu', e => { if (e.target.closest('.prep')) e.preventDefault(); });
  for (const t of ['pointerup', 'pointercancel', 'keyup', 'blur']) addEventListener(t, () => { if (prep) prep.hold = false; });
  addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && playing() && prep.kind === 'heat') { e.preventDefault(); prep.hold = true; } });

  // ---- rush hour ----
  let rushPick = 0;
  const mmss = ms => { const w = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(w / 60) + ':' + String(w % 60).padStart(2, '0'); };
  const rushStars = n => `<span class="rstars">${[0, 1, 2].map(i => ic(i < n ? 'i_star' : 'i_x_star_empty', 2)).join('')}</span>`;
  const rushSig = () => { const o = s.rush.on; return o ? [o.ok, o.lost].join('/') : s.level < D.RUSH.level ? '' : Math.ceil(Math.max(0, s.rush.at - Date.now()) / 1000); };
  function rushHud() {
    const o = s.rush.on, b = $('#rush'), wait = s.rush.at - Date.now(); b.hidden = s.level < D.RUSH.level || !o && S.place !== 'bistro'; if (b.hidden) return;
    b.className = o ? 'live' : wait > 0 ? 'rest' : ''; b.innerHTML = o ? `${ic('i_heart', 1.5)}<span>${o.ok}/${C.rushPlan(s, o.grade).n}</span>${o.lost ? `<small>${o.lost} gone</small>` : ''}` : `${ic('i_x_timer', 1.5)}<span>${wait > 0 ? mmss(wait) : 'Rush'}</span>`;
  }
  VIEW.rush = () => {
    const r = s.rush, o = r.on, g = rushPick = Math.max(1, Math.min(r.grade, rushPick || r.grade)), p = C.rushPlan(s, g), wait = r.at - Date.now(), have = C.dishes(s).filter(d => s.stock[d] > 0).length, all = C.dishes(s).length;
    if (o) return ['Rush hour', `<div class="center">${pigEl(s.staff.ned ? 'ned' : 'kuki', 'happy')}<p>Guests are coming in. Serve them before they lose patience.</p>${btn('close', 'Back to work', false, 'wide')}</div>`];
    return ['Rush hour', `<p>Many guests, less patience, and they order anything on the menu. Nothing is lost when it goes wrong.</p>
      <div class="card grade">${btn('grade:-1', '-', g <= 1, 'plain')}<div class="t"><b>Grade ${g}</b>${rushStars(r.best[g] || 0)}</div>${btn('grade:1', '+', g >= r.grade, 'plain')}</div>
      <div class="list" style="margin-top:8px">${p.need.map((n, i) => `<div class="card">${rushStars(i + 1)}<div class="t"><span>Serve ${n} of ${p.n}</span></div><b>${coin(p.pay[i])}</b></div>`).join('')}</div>
      <p style="margin:10px 0">On the counter: ${have} of ${all} dishes. ${have < all * .6 ? 'Cook a few of each first, it helps a lot.' : 'Well prepared!'}</p>${btn('rush', wait > 0 ? 'Rest for ' + mmss(wait) : 'Open the doors', wait > 0, 'gold wide')}${g === r.grade && g < D.RUSH.grades ? `<p style="margin-top:8px;font-size:14px">${D.RUSH.pass} stars open grade ${g + 1}.</p>` : ''}`];
  };
  VIEW.rushEnd = e => ['Rush hour', `<div class="center">${pigEl(e.stars ? (s.staff.ned ? 'ned' : 'kuki') : 'kuki', e.stars ? 'happy' : 'idle')}<div class="big">${rushStars(e.stars)}</div><p>${e.ok} of ${e.n} guests went home happy.</p>${e.coins ? `<div class="big">${ic('i_clover', 2)} +${fmt(e.coins)}</div>` : '<p>Fill the counter with different dishes and try again in a minute.</p>'}${e.up ? `<p>Grade ${e.grade + 1} is open.</p>` : ''}${btn('close', e.stars ? 'Lovely' : 'All right', false, 'wide')}</div>`];

  // a countdown that ticks by itself (see tick)
  const left = (id, short) => { const t = C.countdown(C.waitFor(s, id, Date.now())); return short ? t.split(' ').slice(0, 2).join(' ') : t; }, until = (id, short) => `<em class="until" data-pig="${id}" ${short ? 'data-short="1"' : ''}>${left(id, short)}</em>`, dateOf = id => new Date(C.arrival(s, id)).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  VIEW.arrivals = () => {
    const door = C.atDoor(s), all = keys(D.STAFF), here = C.team(s);
    return ['Who comes next', `<p style="margin-bottom:10px">Pigs move in one after another, always in this order. The clock also runs while the game is closed, and a pig that has arrived waits for you.</p><div class="list line">${all.map((id, i) => {
      const p = D.STAFF[id], mine = here.includes(id), left = C.waitFor(s, id, Date.now()), whole = D.ARRIVALS[id] * 864e5, state = mine ? 'Lives here' : door === id ? 'Is at the door!' : left ? `Arrives in ${until(id)}` : !D.ARRIVALS[id] ? `Comes at level ${p.level}, you have ${s.level}` : 'Comes after ' + D.STAFF[all[i - 1]].name;
      return `<div class="card ${mine || door === id ? '' : 'off'}"><b class="nr">${i + 1}</b>${pigEl(id, mine || door === id ? 'happy' : 'idle')}<div class="t"><b>${p.name}, ${p.job.toLowerCase()}</b><span>${state}</span>${!mine && left ? `<br><span>${dateOf(id)}</span><span class="meter"><em style="width:${Math.max(2, 100 - left / whole * 100)}%"></em></span>` : ''}</div>${mine ? ic('i_check', 2) : door === id ? btn('hire:' + id, 'Invite ' + coin(p.cost[0]), s.coins < p.cost[0], 'gold') : ic(left ? 'i_x_timer' : 'i_padlock', 2)}</div>`;
    }).join('')}</div>`];
  };
  // ---- the music player ----
  const time = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  let shelf = 's1';
  VIEW.music = () => {
    const m = s.music, r = D.RECORDS[m.rec], on = s.settings.music, own = C.players(s), P = Object.keys(D.PLAYERS), left = keys(D.RECORDS).length - keys(s.records).length, sq = (act, icon, label, cls) => `<button class="sq ${cls || ''}" data-act="${act}" aria-label="${label}">${ic(icon, 2)}</button>`;
    return ['Music', `<div class="card now"><div class="disc ${on ? 'spin' : ''}">${ic('album_' + m.rec, 3)}<span>${ic('rec_' + m.rec, 3)}</span></div><div class="t"><b>${r.name}</b><span>${D.SERIES[r.series].name}</span><span class="meter" id="mTime"><em></em></span><span id="mAt"></span></div></div>
      <div class="keys">${sq('mus:shuffle', 'i_x_shuffle', 'Shuffle', m.shuffle ? 'on' : '')}${sq('mus:prev', 'i_x_prev', 'Previous record')}${sq('mus:play', on ? 'i_pause' : 'i_play', on ? 'Pause' : 'Play', 'big')}${sq('mus:next', 'i_x_next', 'Next record')}${sq('mus:repeat', 'i_x_repeat', 'Repeat', m.repeat ? 'on' : '')}</div>
      <label class="vol">${ic('i_sound_on', 1.5)}<input id="vol" type="range" min="0" max="100" value="${Math.round(m.vol * 100)}" aria-label="Music volume"></label>
      <h3>Player</h3><div class="shelf">${P.map(p => { const has = own.includes(p), n = p + (has && p === m.player && on ? '_on' : ''), fr = /_on$/.test(n) ? 4 : 1; return `<button class="card ${p === m.player ? 'on' : ''} ${has ? '' : 'off'}" data-act="${has ? 'player:' + p : 'shopMusic'}">${ic(n, 1.5, fr)}<span>${D.PLAYERS[p].name}</span>${has ? '' : `<span>${coin(D.FURNITURE[p + '_on'].price)}</span>`}</button>`; }).join('')}</div>
      <h3>Records <small>${left ? left + ' to collect' : 'all collected'}</small></h3><div class="tabs" style="position:static">${keys(D.SERIES).map(k => `<button data-act="shelf:${k}" class="${k === shelf ? 'on' : ''}">${D.SERIES[k].name}</button>`).join('')}</div>
      <div class="grid three">${keys(D.RECORDS).filter(k => D.RECORDS[k].series === shelf).map(k => { const q = D.RECORDS[k], has = s.records[k]; return `<div class="card ${q.rarity} ${k === m.rec ? 'on' : ''}">${ic('album_' + k, 2)}<span>${q.name}</span>${has ? k === m.rec ? '<b class="fill">Playing</b>' : btn('rec:' + k, 'Play') : btn('rec:' + k, coin(q.price), s.coins < q.price, 'gold')}</div>`; }).join('')}</div>`];
  };
  function musicBar() { const e = $('#mTime em'); if (!e) return; const [a, b] = window.MUSIC.at(); if (b < 2) return; e.style.width = a / b * 100 + '%'; $('#mAt').textContent = `${time(a)} / ${time(b)}`; }
  let shopTab = 'staff', decorTab = 'hearth', roomTab = 'bed';
  const stars = n => Array.from({ length: 5 }, (_, i) => `<i class="${i < n ? '' : 'dim'}">${ic('i_star', 1)}</i>`).join('');
  VIEW.shop = () => {
    const tabs = `<div class="tabs">${[['staff', 'Pigs'], ['room', 'Rooms'], ['decor', 'Decor'], ['recipes', 'Recipes'], ['space', 'Space']].map(t => `<button data-act="tab:${t[0]}" class="${shopTab === t[0] ? 'on' : ''}">${t[1]}</button>`).join('')}</div>`;
    if (shopTab === 'staff') return ['Shop', tabs + '<div class="list">' + (keys(s.staff).length ? `<button class="card" data-act="view:rota">${ic('i_pig_head', 2)}<div class="t"><b>Duties and training</b><span>Who works where, and how fast and how much</span></div><b>Open</b></button>` : '') + keys(D.STAFF).map(id => { const p = D.STAFF[id], lv = s.staff[id] || 0, mine = C.team(s).includes(id), days = !mine && C.waitFor(s, id, Date.now()), no = s.level < p.level && (mine || !D.ARRIVALS[id]), wait = !mine && C.nextPig(s) !== id ? D.STAFF[keys(D.STAFF)[keys(D.STAFF).indexOf(id) - 1]].name : '', info = days ? `Arrives in ${until(id)}<br>${dateOf(id)}${wait ? ', after ' + wait : ''}` : wait ? 'Comes after ' + wait : lv >= 3 ? `Level 3/3 (Master). ${p.steps ? p.steps[2] : p.text}` : lv > 0 ? `Level ${lv}/3. Next: ${p.steps ? p.steps[lv] : p.text}` : (p.steps ? p.steps[0] : p.text), label = lv === 0 ? (id === 'kuki' ? 'Teach ' : 'Invite ') : `Lv ${lv + 1} `; return `<div class="card ${no || wait ? 'off' : ''}">${mine ? `<button data-act="pig:${id}" aria-label="${p.name}">${pigEl(id)}</button>` : pigEl(id)}<div class="t"><b>${p.name}, ${(s.staff[id] && D.DUTIES[C.dutyOf(s, id)].home !== id ? 'on ' + D.DUTIES[C.dutyOf(s, id)].name : p.job).toLowerCase()}</b><span>${info}</span>${mine ? `<br><button class="link" data-act="pig:${id}">Feed and walk</button>` : ''}</div>${wait || days ? ic(days ? 'i_x_timer' : 'i_padlock', 2) : no ? `<span>Level ${p.level}</span>` : lv >= 3 ? '<span>Master</span>' : btn('hire:' + id, label + coin(p.cost[lv]), s.coins < p.cost[lv], 'gold')}</div>`; }).join('') + '</div>'];
    if (shopTab === 'room') return ['Shop', tabs + roomShop()];
    if (shopTab === 'recipes') return ['Shop', tabs + recipeShop()];
    if (shopTab === 'space') { const i = C.nextPlot(s), t = s.tables.findIndex(x => !x.open); return ['Shop', tabs + '<div class="list">' + [[ic('bed', 1), 'Garden bed', i < 0 ? 'All 12 beds are yours' : `You have ${i} of 12`, 'plot', i < 0 ? null : D.PLOT_COST[i], 1], [ic(s.decor.table, 1.5), 'Table', t < 0 ? 'All 6 tables are yours' : `You have ${t} of 6`, 'table', t < 0 ? null : D.TABLE_COST[t], t < 0 ? 1 : D.TABLE_LEVEL[t]]].map(r => `<div class="card">${r[0]}<div class="t"><b>${r[1]}</b><span>${r[2]}</span></div>${r[4] == null ? '' : s.level < r[5] ? `<span>Level ${r[5]}</span>` : btn('buy:' + r[3], coin(r[4]), s.coins < r[4], 'gold')}</div>`).join('') + '</div>']; }
    const g = D.DECOR[decorTab], fr = n => /_on$/.test(n) && A.s[n][2] >= 64 ? 4 : 1;
    return ['Shop', tabs + `<p style="margin-bottom:8px">Charm ${C.charm(s)}: bigger tips and more guests</p><button class="card" style="margin-bottom:8px" data-act="view:lighting">${ic('i_lamp', 2)}<div class="t"><b>Main light & atmosphere</b><span>Switch room lights, time of day, colour & glow</span></div><b>Open</b></button><div class="tabs" style="position:static">${keys(D.DECOR).map(k => `<button data-act="decorTab:${k}" class="${k === decorTab ? 'on' : ''}">${D.DECOR[k].name}</button>`).join('')}</div><div class="grid">` + keys(g.items).map(id => { const it = g.items[id], own = !it[1] || s.owned[id], on = s.decor[decorTab] === id, a = A.s[id], swatch = a && a[2] === 16 && (decorTab === 'wallpaper' || decorTab === 'floor'); return `<div class="card ${on ? 'on' : ''}"><div class="pic">${swatch ? (ic(id, 1.5) + ic(id, 1.5) + ic(id, 1.5)).replace(/^/, '<span style="font-size:0;line-height:0">') + '</span>' : id === 'none' ? '' : ic(id, a[3] > 34 ? 1 : a[2] / fr(id) > 40 ? 1.25 : 1.5, fr(id))}</div><span>${it[0]}${it[2] ? ' +' + it[2] : ''}</span>${on ? '<b style="min-height:44px;display:grid;place-items:center">In use</b>' : btn('decor:' + id, own ? 'Use' : coin(it[1]), !own && s.coins < it[1], own ? '' : 'gold')}</div>`; }).join('') + '</div>'];
  };
  function roomShop() {
    const id = RS.id, r = C.room(s, id), c = C.cosy(s, id), pic = (n, fr) => { const a = A.s[n], w = a[2] / (fr || 1); return `<div class="pic tall">${ic(n, Math.min(1.5, Math.floor(Math.min(104 / w, 74 / a[3]) * 4) / 4), fr)}</div>`; };
    const team = `<div class="tabs" style="position:static">${C.team(s).map(p => `<button data-act="room:${p}" class="${p === id ? 'on' : ''}">${D.STAFF[p].name}</button>`).join('')}</div>`;
    const cats = `<div class="tabs" style="position:static">${keys(D.FURN_CATS).map(k => `<button data-act="roomTab:${k}" class="${k === roomTab ? 'on' : ''}">${D.FURN_CATS[k]}</button>`).join('')}</div>`;
    const head = team + `<p style="margin-bottom:8px">Cosy ${c.n}${c.next ? `, next star at ${c.next}` : ''}. Every star makes ${D.STAFF[id].name} work ${D.ROOM.work * 100}% faster.</p>` + cats;
    if (roomTab === 'size') { const p = D.ROOM.grow[r.size - 1]; return head + `<div class="card">${ic('i_place_house', 2)}<div class="t"><b>${p ? 'A wider room' : 'The widest room'}</b><span>${p ? 'More floor for ' + D.STAFF[id].name + ', and +3 cosy' : 'There is no bigger one'}</span></div>${p ? btn('grow', coin(p), s.coins < p, 'gold') : ''}</div>`; }
    if (D.SKINS[roomTab]) return head + '<div class="grid">' + keys(D.SKINS[roomTab]).map(k => { const x = D.SKINS[roomTab][k], on = r[roomTab] === k, own = C.hasSkin(s, id, roomTab, k); return `<div class="card ${on ? 'on' : ''}"><div class="pic"><div class="swatch">${ic(k, 1.5).repeat(6)}</div></div><span>${x[0]} +${x[2]}</span>${on ? '<b style="min-height:44px;display:grid;place-items:center">In use</b>' : btn('skin:' + k, own ? 'Use' : coin(x[1]), !own && s.coins < x[1], own ? '' : 'gold')}</div>`; }).join('') + '</div>';
    const F = D.FURNITURE; return head + '<div class="grid">' + keys(F).filter(f => F[f].cat === roomTab && (!F[f].own || s.box[f])).sort((a, b) => F[a].level - F[b].level).map(f => { const x = F[f], no = s.level < x.level, n = r.items.filter(i => i.id === f).length, box = s.box[f] || 0; return `<div class="card ${no && !box ? 'off' : ''}">${pic(f === 'window' ? 'window_sun_day' : f, x.n)}<b>${x.name}</b><span>+${x.cosy} cosy${n ? `, ${n} here` : ''}</span>${box ? btn('put:' + f, `Place (${box})`) : no ? `<span style="min-height:44px;display:grid;place-items:center">Level ${x.level}</span>` : btn('furn:' + f, coin(x.price), s.coins < x.price, 'gold')}</div>`; }).join('') + '</div>';
  }
  VIEW.pig = id => {
    const p = D.STAFF[id], n = s.bond[id] || 0, h = D.FRIEND_STEPS.filter(x => n >= x).length, veg = C.crops(s).filter(v => s.veg[v] > 0), on = walking(id), N = window.DESKTOP.needs;
    const cur = window.DESKTOP.where(id), spots = (window.DESKTOP.on ? [['desktop', 'Desktop']] : []).concat([['room', 'Room'], ['garden', 'Garden'], ['kitchen', 'Kitchen'], ['bistro', 'Bistro']]);
    const locBar = `<h3>Where ${p.name} stays</h3><div class="tabs" style="position:static">${spots.map(sp => `<button data-act="spot:${id}/${sp[0]}" class="${window.DESKTOP.strict(id) && cur === sp[0] ? 'on' : ''}">${sp[1]}</button>`).join('')}</div>`;
    const duty = s.staff[id] ? `<button class="card" data-act="view:rota"><div class="t"><b>Duty: ${D.DUTIES[C.dutyOf(s, id)].name}</b><span>${dutyWork(id)}</span></div><b>Change</b></button>` : '';
    return [p.name, `<div class="center">${pigEl(id, 'happy')}<div>${Array.from({ length: 5 }, (_, i) => ic(i < h ? 'i_heart' : 'i_heart_empty', 1.5)).join('')}</div><p>${p.about}</p></div>${locBar}<div class="list" style="margin-top:4px">${duty}${window.DESKTOP.on ? '' : `<button class="card" data-act="walk:${id}"><div class="t"><b>Walk around the screen</b><span>Up to ${C.WALKERS} pigs at once. Tap one to pet it, drag to carry it.</span></div><b>${on ? 'On' : 'Off'}</b></button>`}<button class="card" data-act="visit:${id}"><div class="t"><b>${p.name}'s room ${stars(C.cosy(s, id).lv)}</b><span>${C.cosy(s, id).lv ? `Works ${Math.round((C.boost(s, id) - 1) * 100)}% faster in a cosy home` : 'Furnish it and ' + p.name + ' works faster'}</span></div><b>Visit</b></button>${N ? `<div class="card"><div class="t"><b>How your pigs feel</b>${[['Tummy', N.fullness], ['Mood', N.mood], ['Energy', N.energy], ['Clean', N.cleanliness]].map(r => `<div class="need" style="align-items:center"><span style="width:62px">${r[0]}</span><span class="meter" style="flex:1"><em style="width:${r[1]}%"></em></span></div>`).join('')}</div>${window.DESKTOP.poops ? btn('clean', 'Tidy up') : ''}</div>` : ''}</div>${tricks(id)}<h3>Give a snack</h3>${veg.length ? `<div class="grid">${veg.map(v => `<button class="card" data-act="snack:${id}/${v}">${ic('i_' + v, 2)}<b>${D.CROPS[v].name}</b><span>${s.veg[v]}</span></button>`).join('')}</div>` : '<p>The basket is empty. Harvest something first.</p>'}<div class="row" style="margin-top:12px">${btn('petPig:' + id, 'Pet ' + p.name)}${btn('view:shop', 'Back', false, 'plain')}</div>`];
  };
  // ---- the duty board ----
  const pct = x => Math.round(x * 100) + '%';
  const dutyWork = id => { const k = C.dutyOf(s, id), own = D.DUTIES[k].home === id, lv = s.staff[id] - 1; return D.DUTIES[k].active ? `a turn every ${C.interval(s, id).toFixed(1)} s` : `${k === 'till' ? '+' + pct(D.STAFF.james.tip[lv] * C.boost(s, id) * (own ? 1 : D.ROTA.awayBonus) * (1 + D.ROTA.skill * C.trained(s, k, 'skill'))) + ' tips' + (id === 'james' ? ', earns while you are away' : '') : '+' + pct(D.STAFF.racuch.host[lv] * C.boost(s, id) * (own ? 1 : D.ROTA.awayBonus) * (1 + D.ROTA.skill * C.trained(s, k, 'skill'))) + ' guests and patience'}`; };
  const dots = (n, max) => Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('');
  VIEW.rota = () => {
    const pigs = keys(D.STAFF).filter(id => s.staff[id]), c = C.chain(s), R = D.ROTA;
    if (!pigs.length) return ['Duties', `<div class="center">${pigEl('kuki')}<p>Teach Kuki or invite a pig first. Then you decide who does what.</p>${btn('view:shop', 'Back', false, 'plain')}</div>`];
    const links = [['garden', 'Garden'], ['kitchen', 'Kitchen'], ['serve', 'Tables'], ['guests', 'Guests']], top = Math.max(1, ...links.map(l => c[l[0]] || 0));
    const chain = `<div class="card chain"><div class="t"><b>The chain, portions a minute</b>${links.map(([k, n]) => `<div class="link-row ${c.slow === k ? 'slow' : ''}"><span>${n}</span><span class="meter"><em style="width:${c[k] === null ? 0 : c[k] / top * 100}%"></em></span><span>${c[k] === null ? 'by hand' : c[k].toFixed(1)}</span></div>`).join('')}<span>Slowest link: ${links.find(l => l[0] === c.slow)[1].toLowerCase()}. ${c.slow === 'guests' ? 'Your team keeps up: add tables, charm or a door pig.' : 'Put a pig or training points there.'}</span></div></div>`;
    const who = '<h3>Who does what</h3><div class="list">' + pigs.map(id => `<div class="card duty">${pigEl(id)}<div class="t"><b>${D.STAFF[id].name}</b><span>${D.DUTIES[C.dutyOf(s, id)].name}, ${dutyWork(id)}</span><div class="picks">${keys(D.DUTIES).map(k => `<button data-act="duty:${id}/${k}" class="${C.dutyOf(s, id) === k ? 'on' : ''}" aria-label="${D.STAFF[id].name}: ${D.DUTIES[k].name}">${ic(D.DUTIES[k].icon, 1)}<small>${D.DUTIES[k].name}</small></button>`).join('')}</div></div></div>`).join('') + '</div>';
    const pip = (k, kind, label, max) => { const v = C.trained(s, k, kind), cost = kind === 'strength' ? R.strengthCost : 1; return `<div class="pips"><span>${label}</span><button data-act="train:${k}/${kind}/-1" ${v ? '' : 'disabled'} aria-label="Less ${label}">-</button><span class="dots">${dots(v, max)}</span><button data-act="train:${k}/${kind}/1" ${v < max && C.freePoints(s) >= cost ? '' : 'disabled'} aria-label="More ${label}">+</button></div>`; };
    const training = `<h3>Training: ${C.freePoints(s)} of ${C.points(s)} points free</h3><p style="margin-bottom:8px">Every pig level above 1 gives a point, move them any time. Speed: ${pct(R.speed)} more turns (1 point). Strength: one more job each turn (${R.strengthCost} points). Skill: ${pct(R.skill)} more tips or guests (1 point).</p><div class="list">` + keys(D.DUTIES).map(k => { const who = C.onDuty(s, k); return `<div class="card ${who.length ? '' : 'off'}">${ic(D.DUTIES[k].icon, 2)}<div class="t"><b>${D.DUTIES[k].name}</b><span>${who.length ? who.map(id => D.STAFF[id].name).join(', ') : D.DUTIES[k].active ? 'No pig: by hand' : 'No pig: no bonus'}</span>${D.DUTIES[k].active ? pip(k, 'speed', 'Speed', R.speedMax) + pip(k, 'strength', 'Strength', R.strengthMax) : pip(k, 'skill', 'Skill', R.skillMax)}</div></div>`; }).join('') + '</div>';
    return ['Duties', chain + who + training + `<div class="row" style="margin-top:12px">${btn('view:shop', 'Back', false, 'plain')}</div>`];
  };
  const walking = id => window.DESKTOP.on ? window.DESKTOP.onScreen(id) : !!s.walk[id];
  const tricks = id => '<h3>Tricks</h3><div class="grid">' + keys(D.TRICKS).map(t => { const ok = C.hasTrick(s, id, t), n = D.TRICKS[t]; return `<button class="card ${ok ? '' : 'off'}" data-act="trick:${id}/${t}" ${ok ? '' : 'disabled'}><b>${n[0]}</b><span>${ok ? 'Show it' : n[1] + (n[1] > 1 ? ' hearts' : ' heart')}</span></button>`; }).join('') + '</div>';
  const date = d => { const [y, m, n] = d.split('-').map(Number), t = new Date(y, m - 1, n); return isNaN(t) ? d : t.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }); };
  VIEW.trophies = () => { const l = keys(D.TROPHIES), n = l.filter(k => s.trophies[k]).length; return ['Trophies', `<p style="margin-bottom:10px">${n} of ${l.length} won.</p><div class="list">` + l.sort((a, b) => (s.trophies[a] || 0) - (s.trophies[b] || 0)).map(k => { const t = D.TROPHIES[k], got = s.trophies[k], c = Math.min(t[3], C.count(s, t[2])); return `<div class="card ${got ? 'on' : ''}">${ic(got ? 'i_trophy' : 'i_x_star_empty', 2)}<div class="t"><b>${t[0]}</b><span>${t[1]}</span>${got ? '' : `<br><span class="meter" style="display:block;margin-top:5px"><em style="width:${c / t[3] * 100}%"></em></span>`}</div><b>${got ? ic('i_check', 1.5) : c + '/' + t[3]}</b></div>`; }).join('') + '</div>']; };
  VIEW.diary = () => { const p = s.diary.pages; return ['Diary', '<div class="list">' + [[s.diary.day, C.writer(s), C.page(s), true]].concat(p.slice().reverse()).map(x => `<div class="card">${pigEl(x[1])}<div class="t"><b>${x[3] ? 'Today' : date(x[0])}, ${D.STAFF[x[1]].name}</b><span>${x[2]}</span></div></div>`).join('') + '</div>']; };
  VIEW.present = p => ['Present of the day', `<div class="center">${p.record ? ic('album_' + p.record, 4) : ic(p.veg ? 'i_' + p.veg : 'i_clover', 4)}<div class="big">${p.record ? D.RECORDS[p.record].name : p.veg ? p.n + ' x ' + D.CROPS[p.veg].name : '+' + p.coins}</div><p>${p.record ? 'A new record for your collection.' : p.veg ? 'Fresh for the kitchen.' : 'A little something for the bistro.'} The next one comes tomorrow.</p></div><div class="row">${p.record ? btn('rec:' + p.record, 'Play it') : ''}${btn('close', 'Thank you', false, p.record ? 'plain' : '')}</div>`];
  VIEW.fun = () => ['Fun', `<div class="fun"><button class="card ${C.presentReady(s, dayKey()) ? 'on' : 'off'}" data-act="present" ${C.presentReady(s, dayKey()) ? '' : 'disabled'}>${ic('i_gift', 3)}<div class="t"><b>Present of the day</b><span>${C.presentReady(s, dayKey()) ? 'Tap to open it.' : 'Opened. The next one comes tomorrow.'}</span></div></button><div class="grid two"><button class="card" data-act="view:trophies">${ic('i_trophy', 2)}<b>Trophies</b><span>${keys(s.trophies).length} of ${keys(D.TROPHIES).length}</span></button><button class="card" data-act="view:diary">${ic('i_diary', 2)}<b>Diary</b><span>What the pigs think</span></button></div><button class="card" data-act="coloring">${ic('i_album_book', 3)}<div class="t"><b>Crystal book</b><span>${window.PICTURES.length} pictures to fill with crystals by number. A finished one hangs in the bistro.</span></div></button><button class="card" data-act="mini:catch">${ic('i_basket', 3)}<div class="t"><b>Veggie catch</b><span>Best ${s.mini.best.catch || 0}. Catch the harvest, skip the onions.</span></div></button><button class="card" data-act="mini:memory">${ic('dish_blueberry_pie', 2)}<div class="t"><b>Dish memory</b><span>Best ${s.mini.best.memory || 0}. Find the pairs.</span></div></button></div>`];
  VIEW.guests = () => ['Guest book', `<p style="margin-bottom:10px">Level ${s.level}. ${Math.max(0, Math.ceil(C.xpNeed(s.level) - s.xp))} points to the next one.</p><div class="list">` + keys(D.GUESTS).map(g => { const x = D.GUESTS[g], v = s.friends[g] || 0, h = C.hearts(s, g); if (!v) return `<div class="card off">${ic('i_pig_head', 2.5)}<div class="t"><b>Not met yet</b><span>${(x.level || 1) > s.level ? 'Comes from level ' + x.level : 'Will drop in soon'}</span></div></div>`; return `<div class="card">${pigEl(g)}<div class="t"><b>${x.name}</b>${Array.from({ length: 5 }, (_, i) => ic(i < h ? 'i_heart' : 'i_heart_empty', 1)).join('')}<br><span>${x.note}</span><br><span>Favourite: ${h >= 1 ? D.DISHES[x.fav].name : 'reach one heart to learn it'}</span></div></div>`; }).join('') + '</div>'];
  VIEW.orders = () => { const o = s.order; if (!o) { const w = Math.max(0, Math.ceil((s.orderAt - Date.now()) / 1000)); return ['Party order', s.level < D.ORDER.level ? `<p>Party orders start at level ${D.ORDER.level}.</p>` : `<div class="card">${ic('i_x_timer', 2)}<div class="t"><b>Nobody is planning a party right now</b><span>${w ? `The next order comes in ${Math.floor(w / 60)}:${String(w % 60).padStart(2, '0')}.` : 'The next order is on its way.'}</span></div></div>`]; } const ok = C.orderReady(s); return ['Party order', `<div class="card">${pigEl(o.who, 'happy')}<div class="t"><b>${D.GUESTS[o.who].name} is throwing a party</b><span>Take your time, the order waits.</span></div></div><div class="list" style="margin-top:8px">${keys(o.need).map(d => `<div class="card">${ic('dish_' + d, 2)}<div class="t"><b>${D.DISHES[d].name}</b><span>${s.stock[d] || 0} of ${o.need[d]}</span></div>${(s.stock[d] || 0) >= o.need[d] ? ic('i_check', 2) : ''}</div>`).join('')}</div><div class="row" style="margin-top:12px">${btn('swap', 'Another order', false, 'plain')}${btn('deliver', 'Deliver ' + coin(o.coins), !ok, 'gold')}</div>`]; };
  VIEW.lighting = () => {
    const l = s.light || { time: 'auto', tone: 'warm', dim: 1, glow: 1, flicker: true };
    const mainRow = (k, label) => `<button class="card ${s.dark[k] ? 'off' : 'on'}" data-act="mainLight:${k}">${ic('i_lamp', 2)}<div class="t"><b>${label}</b><span>${s.dark[k] ? 'Switched off' : 'Switched on'}</span></div><b>${s.dark[k] ? 'Off' : 'On'}</b></button>`;
    return ['Lighting & mood',
      `<h3>Main overhead lights</h3><div class="list">${mainRow('main_bistro', 'Bistro main light')}${mainRow('main_kitchen', 'Kitchen main light')}${mainRow('main_room', 'Rooms main light')}</div>` +
      `<h3>Time of day</h3><div class="tabs" style="position:static">${keys(D.LIGHT_MODES).map(k => `<button data-act="lightTime:${k}" class="${l.time === k ? 'on' : ''}">${D.LIGHT_MODES[k]}</button>`).join('')}</div>` +
      `<h3>Main light colour</h3><div class="grid three">${keys(D.LIGHT_TONES).map(k => { const t = D.LIGHT_TONES[k]; return `<button class="card ${l.tone === k ? 'on' : ''}" data-act="lightTone:${k}"><span class="tone-dot" style="background:${t[2]}"></span><span>${t[0]}</span></button>`; }).join('')}</div>` +
      `<h3>Brightness & atmosphere</h3>` +
      `<label class="vol"><span>Main</span><input id="lightDim" type="range" min="25" max="150" step="5" value="${Math.round(l.dim * 100)}" aria-label="Main light brightness"><b id="dimVal">${Math.round(l.dim * 100)}%</b></label>` +
      `<label class="vol"><span>Lamps</span><input id="lightGlow" type="range" min="50" max="150" step="5" value="${Math.round(l.glow * 100)}" aria-label="Lamp glow brightness"><b id="glowVal">${Math.round(l.glow * 100)}%</b></label>` +
      `<div class="list" style="margin-top:8px"><button class="card" data-act="lightFlicker">${ic('i_sparkle', 2)}<div class="t"><b>Candle & fire flicker</b><span>${l.flicker ? 'Gentle warm shimmer' : 'Steady calm light'}</span></div><b>${l.flicker ? 'On' : 'Off'}</b></button></div>` +
      `<div class="row" style="margin-top:12px">${btn('allLamps:on', 'All lights on')}${btn('allLamps:cozy', 'Cosy evening', false, 'plain')}</div>`
    ];
  };
  VIEW.menu = () => {
    const u = window.DESKTOP.updateInfo || {}, ver = u.currentVersion || '', st = u.status || 'idle';
    let updCard = '';
    if (window.DESKTOP.on) {
      if (u.downloading || st === 'downloading' || st === 'applying') {
        const pct = Math.max(0, Math.min(100, u.progress || 0));
        updCard = `<div class="card">${ic('i_upgrade_arrow', 2)}<div class="t"><b>${st === 'applying' ? 'Installing update...' : `Downloading ${u.version || ''} (${pct}%)`}</b><span class="meter" style="width:100%;margin-top:4px"><em style="width:${pct}%"></em></span></div></div>`;
      } else if (u.available || window.DESKTOP.update) {
        const nv = u.version || window.DESKTOP.update;
        updCard = `<button class="card on" data-act="update">${ic('i_upgrade_arrow', 2)}<div class="t"><b>New version ${nv}</b><span>Current: ${ver}. Downloads and restarts. The game is kept.</span></div><b>Update</b></button>`;
      } else {
        const note = st === 'up_to_date' ? ' · Up to date' : st === 'error' ? ' · Check failed, tap to retry' : ' · Tap to check now';
        updCard = `<button class="card" data-act="checkUpdate" ${st === 'checking' ? 'disabled' : ''}>${ic('i_upgrade_arrow', 2)}<div class="t"><b>${st === 'checking' ? 'Checking for updates...' : 'Check for updates'}</b><span>Version ${ver}${st === 'checking' ? '' : note}</span></div><b>${st === 'checking' ? '...' : 'Check'}</b></button>`;
      }
    }
    return ['Settings', `<div class="list"><button class="card" data-act="view:music">${ic(s.settings.music ? 'i_music_note' : 'i_x_music_off', 2)}<div class="t"><b>Music player</b><span>${D.RECORDS[s.music.rec].name}</span></div><b>${s.settings.music ? 'On' : 'Off'}</b></button><button class="card" data-act="set:sound">${ic(s.settings.sound ? 'i_sound_on' : 'i_sound_off', 2)}<div class="t"><b>Sounds</b></div><b>${s.settings.sound ? 'On' : 'Off'}</b></button><button class="card" data-act="view:lighting">${ic('i_lamp', 2)}<div class="t"><b>Lighting & mood</b><span>${D.LIGHT_MODES[s.light.time]} · ${D.LIGHT_TONES[s.light.tone][0]}</span></div><b>Open</b></button>${updCard}<button class="card" data-act="view:help">${ic('i_help', 2)}<div class="t"><b>How to play</b></div></button><button class="card" data-act="view:backup">${ic('i_phone', 2)}<div class="t"><b>Move the game to another phone</b></div></button></div><p style="margin-top:12px;font-size:14px">Music: Cuy original soundtrack. Font: Jersey 20 (OFL).</p>`];
  };
  VIEW.help = () => ['How to play', `<div class="list">${[['i_carrot', 'Garden', 'Pick a seed below, then tap or swipe over the beds. Swipe again to harvest. Seeds are free. Carry a pig anywhere on the grass and it stays there.'], ['dish_carrot_soup', 'Kitchen', 'Tap a station and choose a dish. Cooking by hand has three steps: stop the marker, tap the notes in time, hold inside the green, or repeat the order you were shown. A good batch is ready sooner, a perfect one gives three portions instead of two. Two failed steps spoil it: burnt, lumpy or worse, and one portion only. Tapping a station while it cooks speeds it up.'], ['i_heart', 'Bistro', 'Tap a guest when the bubble turns green. Serve quickly for a bigger tip, a favourite dish pays a quarter more. Cook a dish often to earn recipe stars in the shop. When nobody touches the game for ten minutes, fewer guests come.'], ['i_x_timer', 'Rush hour', 'From level 4 you can open the doors for a crowd. Prepare different dishes first. Three stars pay best, two stars open the next grade.'], ['i_pig_head', 'Pigs', 'Kuki is here from the start. Ned comes next, then James, Glen and Racuch, each on their own day. The countdown is at the top. Tap a walking pig to pet it.'], ['i_place_garden', 'Duties', 'Shop, Pigs, Duties: send any pig to any job and move training points around. Till and door points earn more, station points win rush hour. The chain card shows the slowest link from the bed to the guest.'], ['i_music_note', 'Music', 'Tap the note at the top or any player in a room. Collect records, choose a player, and the pigs dance to it.'], ['i_lamp', 'Light', 'Tap a lamp, a candle or a fireplace to switch it on or off. New lamps are in the shop.'], ['i_bed', 'Rooms', 'Every pig has a room. Tap the pig to pet it, throw a ball, grant wishes. Decorate moves the furniture. A cosy room makes the pig work faster.'], ['i_album_book', 'Crystals', 'Every number is a colour. Drag to lay crystals, use two fingers to zoom. Tap another number to switch to it.']].map(r => `<div class="card">${ic(r[0], 2)}<div class="t"><b>${r[1]}</b><span>${r[2]}</span></div></div>`).join('')}</div>`];
  VIEW.backup = () => ['Move the game', `<p>Copy this code and paste it on the other phone.</p><textarea id="code" style="width:100%;height:92px;margin:8px 0;font:16px monospace;user-select:text;-webkit-user-select:text">${btoa(unescape(encodeURIComponent(JSON.stringify(s))))}</textarea><div class="row">${btn('copy', 'Copy code')}${btn('paste', 'Load pasted code', false, 'plain')}</div>`];
  VIEW.level = l => { const nd = keys(D.DISHES).filter(d => D.DISHES[d].level === l), nc = keys(D.CROPS).filter(c => D.CROPS[c].level === l), ns = keys(D.STAFF).filter(k => D.STAFF[k].level === l && !D.ARRIVALS[k]); return ['Level ' + l, `<div class="center">${pigEl(s.staff.ned ? 'ned' : 'kuki', 'pop')}<p>The bistro is getting famous.</p><div class="list" style="width:100%">${l === D.RUSH.level ? `<div class="card">${ic('i_x_timer', 2)}<div class="t"><b>Rush hour</b><span>Start it in the bistro when the counter is full</span></div></div>` : ''}${l > D.FAME.from ? `<div class="card">${ic('i_heart', 2)}<div class="t"><b>${D.FAME.charm} more charm</b><span>The town talks about you: more guests, bigger tips</span></div></div>` : ''}${nd.map(d => `<div class="card">${ic('dish_' + d, 2)}<div class="t"><b>${D.DISHES[d].name}</b><span>New recipe: ${D.STATIONS[D.DISHES[d].at].name.toLowerCase()}</span></div></div>`).join('')}${nc.map(c => `<div class="card">${ic('i_' + c, 2)}<div class="t"><b>${D.CROPS[c].name}</b><span>New seed in the garden</span></div></div>`).join('')}${ns.map(k => `<div class="card">${pigEl(k)}<div class="t"><b>${D.STAFF[k].name}</b><span>${k === 'kuki' ? 'Ready to learn gardening' : 'Would like to move in'}. See Shop, Pigs.</span></div></div>`).join('')}</div>${btn('close', 'Lovely', false, 'wide')}</div>`]; };
  VIEW.news = () => { s.news = D.NEWS.v; save(); return ['What is new', `<div class="list">${D.NEWS.items.map(r => `<div class="card">${ic(r[0], 2)}<div class="t"><b>${r[1]}</b><span>${r[2]}</span></div></div>`).join('')}</div><p style="margin-top:8px;font-size:14px">Version ${D.NEWS.v}. Your bistro is as you left it.</p>${btn('close', 'Back to the bistro', false, 'wide')}`]; };
  VIEW.away = c => ['Welcome back', `<div class="center">${pigEl('james', 'happy')}<p>Your helpers kept the bistro open.</p><div class="big">${ic('i_clover', 2)} +${fmt(c)}</div>${btn('close', 'Thank you', false, 'wide')}</div>`];

  const ACT = {
    mus(k) { const m = s.music; if (k === 'play') { s.settings.music = !s.settings.music; playerSfx(m.player, !s.settings.music); } else if (k === 'shuffle' || k === 'repeat') m[k] = !m[k]; else { m.rec = C.nextRecord(s, k === 'next' ? 1 : -1); shelf = D.RECORDS[m.rec].series; s.settings.music = true; playerSfx(m.player, false); } SND.apply(); },
    rec(k) { const had = s.records[k]; if (!had && !C.buyRecord(s, k)) { SND.play('ui_no', .25); return; } if (!had) { toast('New record: ' + D.RECORDS[k].name, 'rec_' + k); SND.play('buy', .4); } s.music.rec = k; s.settings.music = true; playerSfx(s.music.player, false); SND.apply(); },
    player(p) { s.music.player = p; s.settings.music = true; playerSfx(p, false); SND.apply(); }, shelf(k) { shelf = k; }, shopMusic() { shopTab = 'room'; roomTab = 'music'; if (!sheet) return; open('shop'); return true; },
    close, go(p) { close(); goTo(p); return true; }, cook(d) { if (C.cook(s, d, Date.now())) { const at = D.DISHES[d].at; S.act.cook = { at, t: S.time() }; SND.play(at === 'pot' ? 'pot' : at === 'oven' ? 'oven' : 'chop', .35); syncAmb(); if (s.settings.hand) { startPrep(d, s.stations[at].jobs.slice(-1)[0]); return true; } if (C.whyNot(s, d) === 'busy') close(); } else SND.play('ui_no', .25); },
    grade(n) { rushPick += +n; }, rush() { if (C.startRush(s, rushPick)) { close(); goTo('bistro'); SND.play('game_start', .35); buzz(30); toast('The doors are open!', 'i_heart'); return true; } else SND.play('ui_no', .25); },
    station(k) { open('station', k); return true; }, hand() { s.settings.hand = !s.settings.hand; SND.play(s.settings.hand ? 'ui_switch_on' : 'ui_switch_off', .25); },
    upgrade(a) { if (C.upgradeStation(s, a)) { SND.play('buy', .4); toast('Station upgraded', 'i_upgrade_arrow'); } else SND.play('ui_no', .25); },
    tab(t) { shopTab = t; paint(true); }, decorTab(t) { decorTab = t; },
    hire(id) { const had = s.staff[id]; if (C.hire(s, id)) { if (!had) { SND.play('pig_joins', .5); SND.duck(); } else SND.pig(id, 'happy', .35); const msg = !had ? (id === 'kuki' ? 'Kuki looks after the garden now' : D.STAFF[id].name + ' joined the team') : (id === 'kuki' && s.staff[id] === 2 ? 'Kuki learned smart stock control!' : id === 'kuki' && s.staff[id] === 3 ? 'Kuki mastered the garden!' : D.STAFF[id].name + ' reached level ' + s.staff[id]); toast(msg, 'i_heart'); if (!had && id !== 'kuki') C.setWalk(s, id, true); } else SND.play('ui_no', .25); },
    duty(arg) { const [id, k] = arg.split('/'); if (C.setDuty(s, id, k)) { delete S.act[id]; SND.play('pop', .25); toast(`${D.STAFF[id].name} -> ${D.DUTIES[k].name}`, D.DUTIES[k].icon); } },
    train(arg) { const [k, kind, by] = arg.split('/'); SND.play(C.train(s, k, kind, +by) ? 'pop' : 'ui_no', .25); },
    update() { save(); window.DESKTOP.send('apply_update'); toast('Downloading the new version'); },
    checkUpdate() { window.DESKTOP.send('check_update'); toast('Checking for updates...'); },
    present() { const p = C.openPresent(s, dayKey()); if (!p) return; SND.play('present_open', .45); open('present', p); return true; },
    trick(a) { const [id, t] = a.split('/'); if (window.DESKTOP.strict(id) && window.DESKTOP.where(id) !== 'room') window.DESKTOP.assign(id, 'room'); RS.id = id; close(); goTo('room'); if (RS.trick(id, t)) C.trick(s, id, t, pend); return true; },
    spot(arg) { const [id, pl] = arg.split('/'); window.DESKTOP.assign(id, pl); SND.play('pop', .25); toast(D.STAFF[id].name + ' -> ' + (pl === 'desktop' ? 'Desktop' : pl[0].toUpperCase() + pl.slice(1)), 'i_pig_head'); },
    pig(id) { open('pig', id); return true; }, petPig(id) { window.WALKERS.pet(id); RS.react(id, 'happy'); }, visit(id) { RS.id = id; close(); goTo('room'); return true; },
    room(id) { RS.id = id; if (S.place === 'room') RS.enter(); }, roomTab(t) { roomTab = t; paint(true); return true; },
    furn(f) { if (C.buyFurniture(s, f)) { SND.play('buy', .4); ACT.put(f); } else SND.play('ui_no', .25); return true; }, put(f) { close(); if (S.place !== 'room') goTo('room'); RS.put(f); return true; },
    skin(k) { if (C.setSkin(s, RS.id, roomTab, k)) SND.play('buy', .4); else SND.play('ui_no', .25); }, grow() { if (C.growRoom(s, RS.id)) { SND.play('buy', .4); toast('More space for ' + D.STAFF[RS.id].name, 'i_place_house'); } else SND.play('ui_no', .25); }, clean() { window.DESKTOP.send('clean'); },
    walk(id) { const on = !walking(id); delete s.spot[id]; if (window.DESKTOP.on) { if (!window.DESKTOP.walk(id, on)) toast(D.STAFF[id].name + ' is still packing'); } else if (!C.setWalk(s, id, on)) toast('Two pigs are walking already', 'i_pig_head'); },
    snack(x) { const [id, v] = x.split('/'); if (C.feedPig(s, id, v, pend)) { RS.react(id, 'eat'); SND.play('crunch', .3); SND.pig(id, 'happy', .3); window.WALKERS.eat(id); window.DESKTOP.send('bistro.snack', { item: v }); window.DESKTOP.send('feed', { item: v }); toast(D.STAFF[id].name + ' says thank you', 'i_heart'); } else SND.play('ui_no', .25); },
    buy(k) { if (k === 'plot' ? C.buyPlot(s) : C.buyTable(s)) { SND.play('buy', .4); toast(k === 'plot' ? 'New bed in the garden' : 'New table in the bistro', 'i_check'); } else SND.play('ui_no', .25); },
    perfect(d) { if (C.perfect(s, d)) { SND.play('goal', .4); toast(D.DISHES[d].name + ': star ' + C.stars(s, d), 'i_star'); } else SND.play('ui_no', .25); }, feast() { if (C.feast(s)) { SND.play('level_up', .5); SND.duck(); toast('What a feast! The whole town came', 'i_gift'); } else SND.play('ui_no', .25); },
    decor(id) { const n = s.owned[id]; if (C.decorate(s, decorTab, id)) { SND.play(n ? 'pop' : 'buy', .4); syncAmb(); } else SND.play('ui_no', .25); },
    coloring() { close(); window.COLORING.open(API); }, mini(k) { close(); window.MINIS.open(k, API); },
    swap() { C.swapOrder(s); }, deliver() { const c = C.deliver(s, pend); if (c) { SND.play('coin', .4); toast('Party delivered, +' + c, 'i_gift'); close(); } else SND.play('ui_no', .25); },
    set(k) { s.settings[k] = !s.settings[k]; SND.on = s.settings; SND.apply(); SND.play(s.settings[k] ? 'ui_switch_on' : 'ui_switch_off', .25); },
    mainLight(k) { if (s.dark[k]) delete s.dark[k]; else s.dark[k] = 1; SND.play(s.dark[k] ? 'ui_switch_off' : 'ui_switch_on', .25); syncAmb(); },
    lightTime(k) { s.light.time = k; SND.play('pop', .2); syncAmb(); },
    lightTone(k) { s.light.tone = k; SND.play('pop', .2); },
    lightFlicker() { s.light.flicker = !s.light.flicker; SND.play(s.light.flicker ? 'ui_switch_on' : 'ui_switch_off', .2); },
    allLamps(mode) { s.dark = {}; if (mode === 'cozy') { s.dark.main_bistro = 1; s.dark.main_kitchen = 1; s.dark.main_room = 1; s.light.time = 'night'; s.light.tone = 'candle'; SND.play('ui_switch_off', .25); } else { s.light.time = 'auto'; s.light.dim = 1; s.light.glow = 1; SND.play('ui_switch_on', .25); } syncAmb(); },
    view(v) { open(v); },
    copy() { const t = $('#code'); (navigator.clipboard ? navigator.clipboard.writeText(t.value) : Promise.reject()).then(() => toast('Copied', 'i_check')).catch(() => { t.select(); toast('Selected. Use Copy on your keyboard.'); }); return true; },
    paste() { try { const o = JSON.parse(decodeURIComponent(escape(atob($('#code').value.trim())))); if (!o || o.v !== 1) throw 0; use(o); stale = false; frame(); save(); close(); goTo('bistro'); toast('Game loaded', 'i_check'); } catch (e) { toast('That code is not complete'); } return true; }
  };
  $('#sheet').addEventListener('input', e => {
    if (e.target.id === 'vol') { s.music.vol = e.target.value / 100; SND.apply(); }
    else if (e.target.id === 'lightDim') { s.light.dim = e.target.value / 100; const el = $('#dimVal'); if (el) el.textContent = e.target.value + '%'; }
    else if (e.target.id === 'lightGlow') { s.light.glow = e.target.value / 100; const el = $('#glowVal'); if (el) el.textContent = e.target.value + '%'; }
  });
  $('#sheet').addEventListener('click', e => {
    if (e.detail && !inSheet) return; // the tap that opened this sheet ends on top of it and must not press anything
    if (e.target.closest('.shade,.close')) return close();
    const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
    const [a, x] = b.dataset.act.split(':'); if (!ACT[a](x)) paint(); shown = ''; save();
  });

  // ---- touching the scene ----
  const at = e => { const r = $('#scene').getBoundingClientRect(); return [(e.clientX - r.left) / S.k, (e.clientY - r.top) / S.k]; };
  let drag = null;
  function plot(i, tap) {
    const now = Date.now(), p = s.plots[i], L = S.places.garden.layout()[i];
    if (!p.open) { if (tap && i === C.nextPlot(s)) { if (C.buyPlot(s)) { SND.play('buy', .4); S.burst(L.cx, L.y + 12, 'dirt', 12); toast('New bed in the garden', 'i_check'); } else { SND.play('ui_no', .25); toast('A new bed costs ' + D.PLOT_COST[i], 'i_clover'); } } return ''; }
    if (!p.crop) { if (drag && drag.mode === 'cut') return ''; if (C.plant(s, i, s.seed, now)) { S.burst(L.cx, L.y + 14, 'dirt', 8); SND.play('plant', .3); return 'plant'; } return ''; }
    if (drag && drag.mode === 'plant') return '';
    const c = C.harvest(s, i, now); if (c) { S.burst(L.cx, L.y + 10, 'spark', 10); SND.play('harvest', .4); float(L.cx, L.y, `+${D.CROP_YIELD} ${ic('i_' + c, 1.5)}`, 'g'); seeds(); return 'cut'; }
    if (tap) float(L.cx, L.y, Math.ceil(D.CROPS[p.crop].time * (1 - C.growth(p, now))) + ' s', 'g'); return '';
  }
  function tapScene(h) {
    const now = Date.now();
    if (h.type === 'station') {
      if (!C.stationOpen(s, h.at)) return toast(`${D.STATIONS[h.at].name} opens at level ${D.STATIONS[h.at].level}`, 'i_padlock');
      const ready = s.stations[h.at].jobs.filter(j => C.jobProgress(j, now) >= 1), got = C.collect(s, h.at, now, pend);
      if (got.length) { SND.note([659, 880]); S.burst(h.x, h.y, 'spark', 12); got.forEach((d, i) => float(h.x + i * 26 - (got.length - 1) * 13, h.y, `+${C.portions(ready[i])} ${ic('dish_' + d, 1.5)}`)); return; }
      if (s.stations[h.at].jobs.length >= C.slots(s, h.at)) { if (C.stir(s, h.at)) { S.burst(h.x, h.y, 'spark', 4); SND.play(h.at === 'pot' ? 'pot' : h.at === 'oven' ? 'oven' : 'chop', .25); } return; }
      return open('station', h.at);
    }
    if (h.type === 'lamp') { if (h.slot === 'hearth' && s.decor.hearth === 'player_jukebox_on') return open('music'); return lampSwitch(h.slot, h.x, h.y); }
    if (h.type === 'table') {
      const t = s.tables[h.i];
      if (!t.open) { if (s.tables.findIndex(x => !x.open) !== h.i) return; if (C.buyTable(s)) { SND.note([523, 659]); toast('New table in the bistro', 'i_check'); } else toast(s.level < D.TABLE_LEVEL[h.i] ? 'Next table at level ' + D.TABLE_LEVEL[h.i] : 'A table costs ' + D.TABLE_COST[h.i], 'i_clover'); return; }
      if (t.phase === 'wait') { if (C.serve(s, h.i, pend)) return buzz(8); const d = D.DISHES[t.dish]; toast(C.pending(s, t.dish) ? d.name + ' is being made' : `${D.GUESTS[t.guest].name} would like ${d.name}. Tap Kitchen.`, 'dish_' + t.dish); return; }
      if (t.phase !== 'empty') { SND.wheek(); S.burst(h.x, h.y, 'heart', 3); } else lampSwitch('candle_' + h.i, h.x, h.y);
      return;
    }
    if (h.type === 'counter') return open('counter');
    if (h.type === 'music') return open('music');
    if (h.type === 'door') return open('arrivals');
    if (h.type === 'frame') return window.COLORING.open(API);
    if (h.type === 'decor') { shopTab = 'decor'; open('shop'); }
  }
  function lampSwitch(slot, x, y) { if (s.dark[slot]) delete s.dark[slot]; else s.dark[slot] = 1; SND.play(s.dark[slot] ? 'ui_switch_off' : 'ui_switch_on', .25); if (!s.dark[slot]) S.burst(x, y, 'spark', 4); syncAmb(); save(); }
  VIEW.counter = () => {
    const want = {}; for (const t of s.tables) if (t.open && (t.phase === 'wait' || t.phase === 'in') && t.dish) want[t.dish] = (want[t.dish] || 0) + 1;
    const ds = keys(D.DISHES).filter(d => s.stock[d] > 0).sort((a, b) => (want[b] || 0) - (want[a] || 0) || D.DISHES[b].level - D.DISHES[a].level);
    if (!ds.length) return ['On the counter', `<p>Nothing is ready yet. Cook something in the kitchen.</p>${btn('go:kitchen', 'Go to Kitchen', false, 'wide')}`];
    const total = ds.reduce((n, d) => n + s.stock[d], 0), fullN = ds.filter(d => s.stock[d] >= D.STOCK_CAP).length;
    return ['On the counter', `<p style="margin-bottom:10px">${total} ${total === 1 ? 'portion' : 'portions'} ready across ${ds.length} ${ds.length === 1 ? 'dish' : 'dishes'} (max ${D.STOCK_CAP} per dish).${fullN ? ` <b>${fullN} ${fullN === 1 ? 'tray full' : 'trays full'}.</b>` : ''}</p><div class="list">` + ds.map(d => {
      const n = s.stock[d], full = n >= D.STOCK_CAP, w = want[d] || 0;
      return `<div class="card">${ic('dish_' + d, 2)}<div class="t"><b>${D.DISHES[d].name}</b>${C.stars(s, d) ? starRow(d) : ''}<span class="meter" style="width:100%;margin:4px 0"><em style="width:${Math.min(100, n / D.STOCK_CAP * 100)}%;background:${full ? '#ffd166' : 'var(--moss2)'}"></em></span><span>${w ? `<b style="display:inline;font-size:15px;color:#a1392a">${w} waiting</b> · ` : ''}Sells ${coin(Math.round(C.price(s, d)))}</span></div><b class="cap ${full ? 'full' : ''}">${full ? 'Full ' + n + '/' + D.STOCK_CAP : n + '/' + D.STOCK_CAP}</b></div>`;
    }).join('') + `</div>${btn('go:kitchen', 'Cook in Kitchen', false, 'wide')}`];
  };
  const cv = $('#scene');
  cv.addEventListener('pointerdown', e => { SND.unlock(); const [x, y] = at(e); if (S.place === 'room') return RS.down(e, x, y); const h = S.places[S.place].hit(x, y); drag = { mode: '', done: {} }; if (!h) return; if (h.type === 'plot') { drag.done[h.i] = 1; drag.mode = plot(h.i, true); try { cv.setPointerCapture(e.pointerId); } catch (_) { /* pointer already gone */ } } else tapScene(h); });
  cv.addEventListener('pointermove', e => { if (S.place === 'room') return RS.move(e, ...at(e)); if (!drag || S.place !== 'garden') return; const [x, y] = at(e), h = S.places.garden.hit(x, y); if (h && h.type === 'plot' && !drag.done[h.i]) { drag.done[h.i] = 1; const m = plot(h.i, false); drag.mode = drag.mode || m; } });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { drag = null; if (S.place === 'room') RS.up(e, ...at(e)); });
  cv.addEventListener('contextmenu', e => e.preventDefault());

  $('#goal').addEventListener('click', () => { const g = C.goal(s), c = C.claimGoal(s); if (c) { SND.play('goal', .4); toast('Goal done, +' + c, 'i_clover'); save(); return; } if (!g) return; if (g.stat === 'furnBought') { shopTab = 'room'; goTo('room'); open('shop'); } else if (g.place) goTo(g.place); else if (g.sheet === 'coloring') window.COLORING.open(API); else if (g.sheet === 'orders') open('orders'); else { shopTab = g.sheet; open('shop'); } });
  $('#levelBtn').addEventListener('click', () => open('guests')); $('#ordersBtn').addEventListener('click', () => open('orders')); $('#menuBtn').addEventListener('click', () => open('menu')); $('#note').addEventListener('click', () => open('music')); $('#wait').addEventListener('click', () => open('arrivals')); $('#rush').addEventListener('click', () => open('rush'));
  $('#nav').innerHTML = NAV.map(n => `<button data-p="${n[0]}">${ic(n[2], 2)}${n[1]}</button>`).join('');
  $('#nav').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; SND.unlock(); const p = b.dataset.p; SND.play('ui_tab', .2); if (S.places[p]) goTo(p); else open(p); });
  $('#hudStar').outerHTML = ic('i_star', 2); $('#hudCoin').outerHTML = ic('i_clover', 2); $('#menuBtn').innerHTML = ic('i_gear', 2); $('#ordersBtn').innerHTML = ic('i_order_scroll', 2); $('#sheet .close').innerHTML = ic('i_x_close', 2);

  // ---- events from the rules ----
  let pend = []; const queue = [];
  function events(list) {
    for (const e of list) {
      const inB = S.place === 'bistro' && $('#full').hidden, xy = e.table != null ? S.places.bistro.spot(e.table) : null;
      if (e.type === 'enter' && inB) SND.play('door_bell', .25);
      if (e.type === 'pay' && inB) { float(xy[0], xy[1], ic('i_clover', 1.5) + '+' + e.coins + (e.quick ? ' quick!' : '')); S.burst(xy[0], xy[1], e.fav ? 'heart' : 'coin', e.fav ? 9 : 6); SND.play('coin', .35); if (e.fav) SND.play('guest_happy', .3); }
      if (e.type === 'serve' && inB) { SND.play('serve', .4); setTimeout(() => SND.play('crunch', .25), 400); S.burst(xy[0], xy[1], 'heart', 4); }
      if (e.type === 'order' && inB) SND.play('order', .15);
      if (e.type === 'rush') { rushPick = 0; queue.unshift(['rushEnd', e]); if (e.stars) SND.play('goal', .4); buzz(40); }
      if (e.type === 'gaveup' && inB) { float(xy[0], xy[1], 'Next time!', 'r'); SND.play('guest_leaves', .2); }
      if (e.type === 'arrive') { SND.pig(e.who, 'hello', .35); toast(D.STAFF[e.who].name + ' is at the door and would like to stay', 'i_pig_head'); }
      if (e.type === 'level') queue.push(['level', e.level]);
      if (e.type === 'wish') { SND.play('goal', .4); SND.pig(e.who, 'happy', .3); toast(`${D.STAFF[e.who].name}'s wish came true, +${e.coins}`, 'i_heart'); RS.react(e.who, 'happy'); }
      if (e.type === 'bond') toast(`${D.STAFF[e.who].name}: heart ${e.hearts}. A gift for the room: ${D.FURNITURE[e.item].name}`, 'i_gift');
      if (e.type === 'offline') queue.push(['away', e.coins]);
      if (e.type === 'friend') toast(`${D.GUESTS[e.guest].name}: heart ${e.hearts}, gift +${e.coins}`, 'i_heart');
      if (e.type === 'auto') S.act[e.who] = { ...e, t: S.time() };
      if (e.type === 'auto' && e.duty === 'garden' && e.crop && S.place === 'garden') { const L = S.places.garden.layout()[e.plot]; float(L.cx, L.y, `+${D.CROP_YIELD} ${ic('i_' + e.crop, 1.5)}`, 'g'); }
    }
  }

  // ---- finished picture on the wall ----
  function frame() { S.frame = null; const id = s.framed; if (!id || !s.art[id] || !s.art[id].done) return; const im = window.COLORING.framed(id); if (!im) return; const c = document.createElement('canvas'), x = c.getContext('2d'), h = Math.min(im.height, im.width * 20 / 26); c.width = 26; c.height = 20; x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, (im.height - h) / 2, im.width, h, 0, 0, 26, 20); S.frame = c; }
  const finish = (id, set) => { const c = C.finishPicture(s, id, set); frame(); return c; };
  const petAt = {}, pet = id => { const now = Date.now(); if (now - (petAt[id] || 0) > 20000) { petAt[id] = now; C.petPig(s, id, pend); } else C.grant(s, id, 'pet', '', pend); };
  // A tap on a pig that stands in front of a bed also reaches the bed, so a pig never blocks the garden.
  const under = e => { if (S.place !== 'garden') return false; const h = S.places.garden.hit(...at(e)); return !!h && h.type === 'plot' && s.plots[h.i].open && (!s.plots[h.i].crop || C.growth(s.plots[h.i], Date.now()) >= 1) && !!plot(h.i, true); };
  const API = { under, music(p) { if (C.players(s).includes(p)) s.music.player = p; SND.apply(); open('music'); }, arrivals: () => open('arrivals'), pet, stars, pigEl, goTo, shop(cat) { shopTab = 'room'; if (cat) roomTab = cat; open('shop'); }, visit: id => open('pig', id), coloring: () => window.COLORING.open(API), finish, float, refresh() { if (sheet && !pressing) paint(); }, get s() { return s; }, save, toast, ic, coin, frame, snd: SND, dayKey, full(on) { $('#full').hidden = !on; if (!on) { $('#full').textContent = ''; shown = ''; } return $('#full'); }, events: e => pend.push(...e) };

  // ---- loop ----
  let tDay = 9, wx = '', wasRipe = 0, wasReady = 0;
  function daily(dt) {
    tDay += dt; if (tDay < 1) return; tDay = 0; C.newDay(s, dayKey());
    const now = Date.now(), l = C.trophies(s); if (l.length) { SND.play('trophy', .45); toast(l.length > 1 ? l.length + ' new trophies, +' + l.reduce((n, k) => n + D.TROPHIES[k][4], 0) : `Trophy: ${D.TROPHIES[l[0]][0]}, +${D.TROPHIES[l[0]][4]}`, 'i_trophy'); }
    const w = S.weather.type; if (wx && w !== wx && S.place === 'garden' && !sheet) toast(w === 'rain' ? 'It starts to rain' : w === 'overcast' ? 'Clouds are coming' : 'The sun is out again', w === 'rain' ? 'i_weather_rain' : w === 'overcast' ? 'i_weather_cloudy' : 'i_star'); wx = w;
    const nRipe = s.plots.filter(p => p.crop && C.growth(p, now) >= 1).length; if (nRipe > 0 && wasRipe === 0 && S.place === 'garden') SND.play('ripe', .15); wasRipe = nRipe;
    const nReady = keys(s.stations).reduce((a, k) => a + s.stations[k].jobs.filter(j => C.jobProgress(j, now) >= 1).length, 0); if (nReady > wasReady) SND.play('ready', .3); wasReady = nReady;
    syncAmb();
  }
  let last = 0, tSave = 0, tSheet = 0;
  function tick(ms) {
    requestAnimationFrame(tick); const dt = Math.min(.1, (ms - last) / 1000 || 0); last = ms; const now = Date.now(); s.quiet = ms - touched > D.QUIET.after * 1000;
    const ev = C.tick(s, now).concat(pend); pend = []; events(ev); daily(dt);
    if ($('#full').hidden) { S.render(s, now, dt); window.WALKERS.tick(s, dt); RS.tick(s, dt); hud(); if (S.place === 'garden') seeds(); if (!sheet && queue.length && !s.rush.on) { const q = queue.shift(); if (q[0] === 'level') { SND.play('level_up', .5); SND.duck(); } else SND.play('goal', .4); open(q[0], q[1]); } }
    tSheet += dt; if (sheet && tSheet > .5) { tSheet = 0; if ((sheet.name === 'station' || sheet.name === 'orders' || sheet.name === 'rush' || sheet.name === 'counter') && !pressing) paint(); }
    if (tSheet === 0 || !sheet) document.querySelectorAll('.until').forEach(e => { const t = left(e.dataset.pig, e.dataset.short); if (e.textContent !== t) e.textContent = t; }); if (sheet && sheet.name === 'music') musicBar();
    tSave += dt; if (tSave > 5) { tSave = 0; save(); }
  }
  addEventListener('click', () => SND.unlock(), true);
  let pressing = false, inSheet = false, touched = performance.now(); addEventListener('pointerdown', e => { pressing = true; inSheet = !!(e.target.closest && e.target.closest('#sheet')); touched = performance.now(); }, true); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => setTimeout(() => { pressing = false; }, 60), true);
  const fit = () => { if (!s) return; S.resize(); goTo(S.place); }; addEventListener('resize', fit);
  // The game in two tabs: the tab in the background gives way, and takes over the newer save when it is looked at again.
  addEventListener('storage', e => { if (e.key === KEY && e.newValue && document.hidden) stale = true; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) return save(); if (stale) { const raw = read(); stale = false; if (raw) { use(raw); fit(); frame(); } } }); addEventListener('pagehide', save);
  addEventListener('keydown', e => { touched = performance.now(); if (e.key === 'Escape' && sheet) close(); });

  S.load(p => { $('.load em').style.width = p * 100 + '%'; }).then(() => {
    const raw = read(); use(raw); SND.game = () => s; window.MUSIC.onChange = () => { if (sheet && sheet.name === 'music' && !pressing) paint(); }; S.place = raw ? 'bistro' : 'garden'; window.WALKERS.start(API); RS.start(API); fit(); frame(); window.DESKTOP.start(API); if (raw && s.news !== D.NEWS.v) queue.push(['news']); requestAnimationFrame(tick);
    const b = $('#boot'); b.style.opacity = 0; setTimeout(() => b.remove(), 400); if (!raw) open('help');
    if ('serviceWorker' in navigator && location.protocol === 'https:' && !window.DESKTOP.on) navigator.serviceWorker.register('sw.js').catch(() => {});
  }).catch(e => { $('#boot p').textContent = 'Could not load ' + e.message + '. Reload the page.'; });
  window.GAME = API;
})();
