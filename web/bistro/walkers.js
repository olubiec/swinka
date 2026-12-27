// Pigs that walk around on the screen, above every place of the game.
// Tap a pig to pet it, drag it to carry it, let go and it lands on its feet.
(function () {
  'use strict';
  const S = window.SCENE, C = window.CORE, W = { away: [] }, list = {};
  let api, layer, t = 0;
  // A helper that is already busy in the shown place is not drawn twice.
  const HOME = { kuki: 'garden', ned: 'kitchen', james: 'bistro', glen: 'bistro', racuch: 'bistro' };
  const working = (s, id) => !!s.staff[id] && HOME[id] === S.place;
  const PLAN = [['walk', 0], ['walk', 0], ['walk', 0], ['idle', 3], ['eat', 3.5], ['happy', 1.6], ['pop', 1.2], ['sleep', 7]];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const ground = () => S.H * S.k - S.bottom * S.k + 6;

  function add(id) {
    const el = document.createElement('div'); el.className = 'walker'; el.setAttribute('role', 'button'); el.setAttribute('aria-label', 'Pet ' + id);
    const c = document.createElement('canvas'); c.width = c.height = 64; el.append(c); layer.append(el);
    const p = { id, el, c, x: rnd(60, layer.clientWidth - 60), y: -40, vy: 0, dir: 1, act: 'idle', left: .5, goal: 0, held: false }; list[id] = p;
    let from = null, moved = false;
    el.onpointerdown = e => { e.stopPropagation(); api.snd.unlock(); try { el.setPointerCapture(e.pointerId); } catch (_) { /* pointer already gone */ } from = [e.clientX, e.clientY, p.x, p.y]; moved = false; };
    el.onpointermove = e => { if (!from) return; const dx = e.clientX - from[0], dy = e.clientY - from[1]; if (!moved && Math.hypot(dx, dy) < 8) return; if (!moved) { moved = true; p.held = true; api.snd.play('chirp', .3); } p.x = from[2] + dx; p.y = from[3] + dy; };
    const drop = e => { if (!from) return; from = null; if (p.held) { p.held = false; p.vy = 0; p.act = 'idle'; p.left = 1; return; } if (e.type === 'pointerup') W.pet(id); };
    el.onpointerup = drop; el.onpointercancel = drop;
  }
  W.pet = id => { const p = list[id]; if (p) { p.act = 'happy'; p.left = 1.8; hearts(p); } api.snd.wheek(); const s = api.s, now = Date.now(); if (!p || now - (p.petAt || 0) > 20000) { if (p) p.petAt = now; s.bond[id] = (s.bond[id] || 0) + 1; } if (W.onPet) W.onPet(id); };
  W.eat = id => { const p = list[id]; if (p) { p.act = 'eat'; p.left = 3; hearts(p); } };
  const hearts = p => api.float(p.x / S.k, (p.y - 46 * S.k) / S.k, api.ic('i_heart', 1.5));
  W.start = a => { api = a; layer = document.querySelector('#walkers'); };
  W.tick = (s, dt) => {
    t += dt; const k = S.k, floor = ground(), on = Object.keys(s.walk).filter(id => C.team(s).includes(id) && !working(s, id) && !W.away.includes(id));
    for (const id of Object.keys(list)) if (!on.includes(id)) { list[id].el.remove(); delete list[id]; }
    for (const id of on) if (!list[id]) add(id);
    for (const id of on) {
      const p = list[id], w = layer.clientWidth, m = 26 * k; let anim = p.act;
      if (p.held) anim = 'front';
      else if (p.y < floor - 1) { p.vy += 1500 * dt; p.y += p.vy * dt; anim = 'pop'; if (p.y >= floor) { p.y = floor; api.snd.play('pop', .15); } }
      else {
        p.y = floor; p.vy = 0; p.left -= dt;
        if (p.act === 'walk') { const d = p.goal - p.x; p.dir = d < 0 ? -1 : 1; p.x += p.dir * Math.min(Math.abs(d), 26 * k * dt); if (Math.abs(d) < 2) { p.act = 'idle'; p.left = rnd(1, 3); } }
        else if (p.left <= 0) { const n = PLAN[Math.floor(Math.random() * PLAN.length)]; p.act = n[0]; p.left = n[1]; if (n[0] === 'walk') p.goal = rnd(m, Math.max(m, w - m)); }
      }
      p.x = Math.min(Math.max(p.x, m), w - m);
      S.pigCanvas(id, p.c, anim); p.c.style.transform = p.dir < 0 ? 'scaleX(-1)' : '';
      p.el.style.transform = `translate(${Math.round(p.x - 24 * k)}px,${Math.round(p.y - 38 * k)}px)`;
      p.el.style.width = 48 * k + 'px'; p.el.style.height = 38 * k + 'px'; p.c.style.width = p.c.style.height = 64 * k + 'px'; p.c.style.left = -8 * k + 'px'; p.c.style.top = -21 * k + 'px';
    }
  };
  W.list = list;
  window.WALKERS = W;
})();
