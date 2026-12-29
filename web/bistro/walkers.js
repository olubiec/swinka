// Pigs that walk around on the screen, above every place of the game.
// Tap a pig to pet it, drag it to carry it, swing it to throw it. In the garden it stays where it was put down, near or far.
// It bounces off the edges and lands on tables, the counter or the floor.
(function () {
  'use strict';
  const TOSS = window.DATA.TOSS, G = TOSS.screen; // the numbers of the desktop pig, see docs/PHYSICS.md
  const S = window.SCENE, C = window.CORE, W = { away: [] }, list = {};
  let api, layer, t = 0;
  // A helper that is already busy in the shown place is not drawn twice. The gardener is always one of these pigs, so it can be carried.
  const working = (s, id) => (!!s.staff[id] && C.dutyOf(s, id) !== 'garden' && window.DATA.DUTIES[C.dutyOf(s, id)].place === S.place) || (id === 'kuki' && !s.duty.kuki && !C.onDuty(s, 'kitchen').length && S.place === 'kitchen');
  const PLAN = [['walk', 0], ['walk', 0], ['walk', 0], ['idle', 3], ['eat', 3.5], ['happy', 1.6], ['pop', 1.2], ['sleep', 7]];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const ground = () => S.H * S.k - S.bottom * S.k + 6;
  const gardener = (s, id) => !!s.staff[id] && C.dutyOf(s, id) === 'garden' && S.place === 'garden';
  // The height at which a pig stands: in a place with a lawn its own, anywhere between the far edge and the bottom.
  const lawn = () => { const f = S.places[S.place] && S.places[S.place].lawn; return f ? f() * S.k : null; };
  const clampY = y => { const l = lawn(); return l == null ? ground() : Math.max(l, Math.min(ground(), y)); };
  const floorOf = p => p.base == null ? ground() : clampY(p.base);

  function add(id) {
    const el = document.createElement('div'); el.className = 'walker'; el.setAttribute('role', 'button'); el.setAttribute('aria-label', 'Pet ' + id);
    const c = document.createElement('canvas'); c.width = c.height = 64; el.append(c); layer.append(el);
    const p = { id, el, c, x: rnd(60, layer.clientWidth - 60), y: -40, vx: 0, vy: 0, on: null, hard: 0, dir: 1, act: 'idle', left: .5, goal: 0, goalY: null, base: null, rest: 0, held: false }; list[id] = p;
    let from = null, moved = false, trail = [];
    el.onpointerdown = e => { e.stopPropagation(); api.snd.unlock(); try { el.setPointerCapture(e.pointerId); } catch (_) { /* pointer already gone */ } from = [e.clientX, e.clientY, p.x, p.y]; moved = false; trail = []; };
    el.onpointermove = e => { if (!from) return; const dx = e.clientX - from[0], dy = e.clientY - from[1]; if (!moved && Math.hypot(dx, dy) < 8) return; trail.push([performance.now(), e.clientX, e.clientY]); while (trail.length > 2 && trail[trail.length - 1][0] - trail[0][0] > 80) trail.shift(); if (!moved) { moved = true; p.held = true; p.on = null; api.snd.play('pig_up', .3); } p.x = from[2] + dx; p.y = from[3] + dy; };
    const drop = e => { if (!from) return; from = null; if (p.held) {
      p.held = false; p.on = null; p.vx = p.vy = p.hard = 0; p.act = 'idle'; p.left = rnd(3, 6); p.rest = 10; p.base = p.y; const a = trail[0], z = trail[trail.length - 1], ms = trail.length > 1 ? z[0] - a[0] : 0; if (e.type !== 'pointerup' || ms < 8 || performance.now() - z[0] > 80) return;
      const v = i => Math.max(-G.max, Math.min(G.max, (z[i] - a[i]) / ms * 1000)); p.vx = v(1); p.vy = v(2); if (lawn() != null) { p.base = p.y + p.vy * .12; if (Math.abs(p.vx) > 120) p.vy = Math.min(p.vy, -250); } const spd = Math.hypot(p.vx, p.vy); if (spd > 150) api.snd.play('throw', Math.min(.35, .15 + spd / 4000)); if (spd > 500) api.snd.play('pig_wee', .3); if (Math.abs(p.vx) > 40) p.dir = p.vx < 0 ? -1 : 1; return;
    } if (e.type === 'pointerup' && !api.under(e)) W.pet(id); };
    el.onpointerup = drop; el.onpointercancel = drop;
  }
  W.pet = id => { const p = list[id]; if (p) { p.act = 'happy'; p.left = 1.8; hearts(p); } api.snd.pig(id, 'hello', .3); api.pet(id); if (W.onPet) W.onPet(id); };
  W.eat = id => { const p = list[id]; if (p) { p.act = 'eat'; p.left = 3; hearts(p); } };
  const hearts = p => api.float(p.x / S.k, (p.y - 46 * S.k) / S.k, api.ic('i_heart', 1.5));
  W.start = a => { api = a; layer = document.querySelector('#walkers'); };
  // Table tops, the counter and the like in the shown place: [left, right, height] in CSS pixels.
  const tops = s => { const f = S.places[S.place] && S.places[S.place].tops, k = S.k; return f ? f.call(S.places[S.place], s).map(q => q.map(v => v * k)) : []; };
  // One step of a pig in the air. Returns true when it has landed for good.
  function fall(p, dt, floor, m, w, s) {
    const y0 = p.y; p.vy += G.gravity * dt; p.y += p.vy * dt; p.x += p.vx * dt;
    if (p.x < m || p.x > w - m) { const e = p.x < m ? m : w - m; if (Math.abs(p.vx) > 200) api.snd.play('bump', Math.min(.3, Math.abs(p.vx) / 2500)); p.x = e - (p.x - e) * TOSS.wall; p.vx *= -TOSS.wall; }
    const top = p.vy > 0 && p.skip !== true && tops(s).filter(q => p.x > q[0] && p.x < q[1] && y0 <= q[2] + 1 && p.y >= q[2]).sort((a, b) => a[2] - b[2])[0], g = top ? top[2] : floor; if (p.y < g) return false;
    const v = p.vy; p.y = g; p.hard = Math.max(p.hard, v); if (v > 60) { if (v > G.hard) { api.snd.play('land_hard', .35); setTimeout(() => api.snd.play('pig_oof', .25), 150); } else if (top) api.snd.play('land_table', .3); else api.snd.play('land_soft', Math.min(.25, .08 + v / 6000)); S.burst(p.x / S.k, p.y / S.k, 'dust', v > G.hard ? 8 : 4); }
    if (v > G.hop) { p.vy = -v * G.bounce; p.vx *= .6; return false; }
    p.on = top || null; p.skip = false; p.vx = p.vy = 0; if (p.hard > G.hard) { p.act = 'front'; p.left = 1.8; } else { p.act = 'idle'; p.left = top ? rnd(...G.stay) : 1; } p.hard = 0; return true;
  }
  W.tick = (s, dt) => {
    t += dt; const k = S.k, on = S.place === 'room' ? [] : C.team(s).filter(id => {
      if (window.DESKTOP.strict(id)) {
        if (window.DESKTOP.where(id) !== S.place) return false;
        return gardener(s, id) || !working(s, id);
      }
      return gardener(s, id) || s.walk[id] && !working(s, id) && !W.away.includes(id);
    });
    if (W.place !== S.place) { W.place = S.place; for (const id in list) { const p = list[id]; p.base = p.on = p.goalY = null; p.vx = p.vy = 0; if (p.y > 0) p.y = ground(); if (p.act === 'walk') p.act = 'idle'; } }
    for (const id of Object.keys(list)) if (!on.includes(id)) { list[id].el.remove(); delete list[id]; }
    for (const id of on) if (!list[id]) add(id);
    for (const id of on) {
      const p = list[id], w = layer.clientWidth, m = 26 * k, floor = floorOf(p), job = gardener(s, id) && S.act[id] && S.act[id].plot != null && S.act[id]; let anim = p.act; p.rest -= dt;
      if (p.held) anim = 'front';
      else if (p.on) { // standing on a table: after a while it hops down
        p.left -= dt; const q = tops(s).find(q => p.x > q[0] - 1 && p.x < q[1] + 1 && Math.abs(q[2] - p.y) < 3); if (!q) p.on = null; else if (p.left <= 0) { p.on = null; p.skip = true; p.vy = -330; p.vx = (p.x < w / 2 ? 1 : -1) * 70; p.y -= 2; p.act = 'idle'; }
      }
      else if (p.y < floor - 1 || p.vy < 0) { for (let n = Math.max(1, Math.ceil(dt * 120)), i = 0; i < n; i++) if (fall(p, dt / n, floor, m, w, s)) break; anim = p.on || p.y >= floor && !p.vy ? p.act : 'pop'; }
      else {
        p.y = floor; p.vy = 0; p.left -= dt;
        if (job && p.rest <= 0 && S.time() - job.t < 2.6 && p.job !== job.t) { const L = S.places.garden.layout()[job.plot]; p.job = job.t; p.act = 'walk'; p.busy = true; p.goal = (L.cx - 6) * k; p.goalY = clampY((L.y + 36) * k); }
        if (p.act === 'walk') {
          const dx = p.goal - p.x, dy = p.goalY == null ? 0 : p.goalY - p.y, d = Math.hypot(dx, dy), q = d ? Math.min(1, (p.busy ? 46 : 26) * k * dt / d) : 1; if (Math.abs(dx) > 2) p.dir = dx < 0 ? -1 : 1; p.x += dx * q; p.y += dy * q; if (p.goalY != null) p.base = p.y;
          if (d < 2) { p.act = p.busy ? 'eat' : 'idle'; p.busy = false; p.goalY = null; p.left = rnd(1, 3); }
        }
        else if (p.left <= 0) { const n = PLAN[Math.floor(Math.random() * PLAN.length)]; p.act = n[0]; p.left = n[1]; if (n[0] === 'walk') { p.busy = false; p.goal = rnd(m, Math.max(m, w - m)); p.goalY = lawn() == null ? null : clampY(p.y + rnd(-26, 26) * k); } }
      }
      p.x = Math.min(Math.max(p.x, m), w - m);
      S.pigCanvas(id, p.c, anim, gardener(s, id)); const dim = S.place === 'garden' ? Math.round(S.amb * 20) / 20 : 1; if (p.dim !== dim) { p.dim = dim; p.c.style.filter = dim < 1 ? `brightness(${dim})` : ''; } p.el.style.zIndex = Math.round(p.y) + 100; p.c.style.transform = p.dir < 0 ? 'scaleX(-1)' : '';
      p.el.style.transform = `translate(${Math.round(p.x - 24 * k)}px,${Math.round(p.y - 38 * k)}px)`;
      p.el.style.width = 48 * k + 'px'; p.el.style.height = 38 * k + 'px'; p.c.style.width = p.c.style.height = 64 * k + 'px'; p.c.style.left = -8 * k + 'px'; p.c.style.top = -21 * k + 'px';
    }
  };
  W.list = list;
  window.WALKERS = W;
})();
