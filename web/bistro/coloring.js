// Colouring book: gallery and editor. One finger paints, two fingers move and zoom.
(function () {
  'use strict';
  const P = window.PICTURES, PAL = window.PALETTE, svg = window.pictureSvg, X = {};
  let api, col = 5, magic = false;
  const need = p => p.shapes.filter(s => s.k === 'r').map((_, i) => i).filter(i => !p.skip.has(i));
  const prog = (p, a) => { const n = need(p); return a ? n.filter(i => a.f[i] != null).length / n.length : 0; };
  const head = (t, extra) => `<div class="top"><button class="sq" data-a="back" aria-label="Back">${api.ic('i_back_arrow', 1.6)}</button><h2>${t}</h2>${extra || '<span style="width:44px"></span>'}</div>`;
  X.image = (id, fills) => new Promise((ok, no) => { const p = P.find(x => x.id === id); if (!p) return no(new Error('no picture ' + id)); const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = 'data:image/svg+xml,' + encodeURIComponent(svg(p, fills, 400)); });

  X.open = a => { api = a; gallery(); };
  function gallery() {
    const box = api.full(true), s = api.s;
    box.innerHTML = head('Colouring book') + `<div class="body" style="padding-top:12px;flex:1"><div class="grid two">${P.map(p => { const a = s.art[p.id], v = prog(p, a); return `<button class="card ${s.framed === p.id ? 'on' : ''}" data-p="${p.id}"><span class="thumb">${svg(p, a && a.f)}</span><b>${p.name}</b><span>${a && a.done ? (s.framed === p.id ? 'Hanging in the bistro' : 'Finished') : v ? Math.max(1, Math.floor(v * 100)) + '%' : 'New'}</span></button>`; }).join('')}</div></div>`;
    box.onclick = e => { if (e.target.closest('[data-a=back]')) { box.onclick = null; api.full(false); api.save(); return; } const b = e.target.closest('[data-p]'); if (b) edit(P.find(p => p.id === b.dataset.p)); };
  }
  function edit(p) {
    const box = api.full(true), s = api.s, art = s.art[p.id] || (s.art[p.id] = { f: {}, done: false }), hist = [];
    box.innerHTML = head(p.name, `<button class="sq" data-a="undo" aria-label="Undo">${api.ic('i_undo', 1.6)}</button>`) +
      `<div class="paper">${svg(p, art.f, 400)}</div><div class="tools"><div class="row"><button class="btn plain" data-a="magic">Magic brush</button><button class="btn plain" data-a="example">Example</button><button class="btn plain" data-a="fit">Whole page</button><button class="btn gold" data-a="hang" hidden>Hang it</button></div><div class="pal">${PAL.map((c, i) => `<button data-c="${i}" style="background:${c}" aria-label="Colour ${i + 1}"></button>`).join('')}</div></div>`;
    const paper = box.querySelector('.paper'), el = paper.querySelector('svg'), sug = p.shapes.filter(q => q.k === 'r').map(q => q.c), paths = [...el.querySelectorAll('.r')];
    let z = 1, tx = 0, ty = 0, base = 1, example = false;
    const put = () => { el.style.transform = `translate(${tx}px,${ty}px) scale(${base * z})`; };
    const clamp = () => { const r = paper.getBoundingClientRect(), w = 400 * base * z; const f = (t, size) => w <= size ? (size - w) / 2 : Math.min(8, Math.max(size - w - 8, t)); tx = f(tx, r.width); ty = f(ty, r.height); put(); };
    const fit = () => { const r = paper.getBoundingClientRect(); base = (Math.min(r.width, r.height) - 16) / 400; z = 1; clamp(); };
    const show = i => { const v = example ? sug[i] : art.f[i]; paths[i].setAttribute('fill', PAL[v] || '#ffffff'); };
    const tools = () => { box.querySelectorAll('[data-c]').forEach(b => b.classList.toggle('on', !magic && +b.dataset.c === col)); box.querySelector('[data-a=magic]').classList.toggle('on', magic); box.querySelector('[data-a=example]').classList.toggle('on', example); const h = box.querySelector('[data-a=hang]'); h.hidden = !art.done || s.framed === p.id; box.querySelector('[data-a=fit]').hidden = !h.hidden; };
    const setExample = v => { example = v; paths.forEach((_, i) => show(i)); tools(); };
    const finish = () => {
      if (art.done || prog(p, art) < 1) return;
      p.skip.forEach(i => { if (art.f[i] == null) { art.f[i] = sug[i]; show(i); } });
      const c = api.finish(p.id); api.snd.note([523, 659, 784, 1046, 1319]); api.save(); tools();
      const o = document.createElement('div'); o.className = 'over'; o.innerHTML = `<div style="width:min(70vw,280px)" class="thumb">${svg(p, art.f)}</div><h2>${p.name} is finished</h2><p>It hangs in the bistro now. +${c}</p><button class="btn gold">Lovely</button>`; box.append(o); o.querySelector('button').onclick = e => { e.stopPropagation(); o.remove(); };
    };
    const paint = (i, drag) => {
      if (example) return setExample(false);
      const c = magic ? sug[i] : col, old = art.f[i]; if (old === c) return; if (drag && old != null) return;
      hist.push([i, old]); if (hist.length > 200) hist.shift(); art.f[i] = c; show(i); api.snd.play('pop', .18); finish();
    };
    const under = e => { const t = document.elementFromPoint(e.clientX, e.clientY); return t && t.classList && t.classList.contains('r') && el.contains(t) ? +t.dataset.i : -1; };
    const pts = new Map(); let two = null, moved = false, start = null, lastI = -1;
    paper.onpointerdown = e => { api.snd.unlock(); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) { moved = false; start = [e.clientX, e.clientY]; lastI = under(e); } if (pts.size === 2) { moved = true; two = gesture(); } };
    const gesture = () => { const [a, b] = [...pts.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; };
    paper.onpointermove = e => {
      if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size >= 2 && two) { const n = gesture(), r = paper.getBoundingClientRect(), z2 = Math.min(6, Math.max(1, z * n.d / Math.max(1, two.d))), q = z2 / z; tx = n.x - r.left - (two.x - r.left - tx) * q; ty = n.y - r.top - (two.y - r.top - ty) * q; z = z2; two = n; clamp(); return; }
      if (pts.size === 1 && !two && start && Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 12) { if (!moved) { moved = true; if (lastI >= 0) paint(lastI, true); } const i = under(e); if (i >= 0 && i !== lastI) { lastI = i; paint(i, true); } }
    };
    const up = e => { if (!pts.delete(e.pointerId)) return; if (!pts.size) { if (!moved && e.type === 'pointerup' && lastI >= 0) paint(lastI); two = null; start = null; } };
    paper.onpointerup = up; paper.onpointercancel = up; paper.onpointerleave = up;
    paper.onwheel = e => { e.preventDefault(); const r = paper.getBoundingClientRect(), z2 = Math.min(6, Math.max(1, z * (e.deltaY < 0 ? 1.15 : .87))), q = z2 / z, x = e.clientX - r.left, y = e.clientY - r.top; tx = x - (x - tx) * q; ty = y - (y - ty) * q; z = z2; clamp(); };
    box.onclick = e => {
      const c = e.target.closest('[data-c]'); if (c) { col = +c.dataset.c; magic = false; return tools(); }
      const a = e.target.closest('[data-a]'); if (!a) return;
      switch (a.dataset.a) {
        case 'back': api.save(); if (api.s.framed === p.id) api.frame(); removeEventListener('resize', fit); gallery(); break;
        case 'undo': { const h = hist.pop(); if (h) { if (h[1] == null) delete art.f[h[0]]; else art.f[h[0]] = h[1]; show(h[0]); } break; }
        case 'magic': magic = !magic; tools(); if (magic) api.toast('Tap a part, the brush picks the colour'); break;
        case 'example': setExample(!example); break;
        case 'fit': fit(); break;
        case 'hang': s.framed = p.id; api.frame(); api.toast('It hangs in the bistro now', 'i_check'); tools();
      }
    };
    addEventListener('resize', fit); fit(); tools();
  }
  window.COLORING = X;
})();
