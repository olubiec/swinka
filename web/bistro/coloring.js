// Crystal book: colour by number with small crystals. One finger lays crystals, two fingers move and zoom.
(function () {
  'use strict';
  const P = window.PICTURES, C = window.CORE, X = {};
  const SETS = [['small', 'Small'], ['pigs', 'Pigs'], ['big', 'Big scenes']];
  let api, tab = 'small', tool = 'one';
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t))})`;
  const WHITE = [255, 250, 240], INK = [58, 29, 23], lum = c => c[0] * .3 + c[1] * .59 + c[2] * .11;
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const cellsOf = p => p.data || (p.data = Uint8Array.from(p.cells, ch => ch.charCodeAt(0) - 97));
  const doneOf = (p, a) => a && a.done ? new Uint8Array(p.w * p.h).fill(1) : C.unpackCells(a && a.b, p.w * p.h);

  // The picture with one pixel for one cell. Cells without a crystal are pale.
  X.image = (p, done) => {
    const c = canvas(p.w, p.h), g = c.getContext('2d'), im = g.createImageData(p.w, p.h), cells = cellsOf(p), full = p.pal.map(rgb);
    const pale = full.map(v => { const l = 214 + lum(v) * .15; return [l, l - 4, l - 12]; });
    for (let i = 0; i < cells.length; i++) { const v = (!done || done[i] ? full : pale)[cells[i]]; im.data.set([v[0], v[1], v[2], 255], i * 4); }
    g.putImageData(im, 0, 0); return c;
  };
  X.framed = (id) => { const p = P.find(x => x.id === id); return p ? X.image(p) : null; };

  // One crystal, 32 x 32: four slanted sides, a flat top and a glint.
  function gem(hex) {
    const c = canvas(32, 32), g = c.getContext('2d'), v = rgb(hex), poly = (col, pts) => { g.fillStyle = col; g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.fill(); };
    g.fillStyle = mix(v, INK, .45); g.fillRect(0, 0, 32, 32);
    poly(mix(v, WHITE, .5), [[1, 1], [31, 1], [23, 9], [9, 9]]); poly(mix(v, WHITE, .25), [[1, 1], [9, 9], [9, 23], [1, 31]]);
    poly(mix(v, INK, .16), [[31, 1], [31, 31], [23, 23], [23, 9]]); poly(mix(v, INK, .3), [[1, 31], [9, 23], [23, 23], [31, 31]]);
    g.fillStyle = hex; g.fillRect(9, 9, 14, 14); poly(mix(v, WHITE, .22), [[9, 9], [23, 9], [9, 23]]);
    g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(6, 5, 5, 2); g.fillRect(5, 6, 2, 4); return c;
  }
  // An empty cell with its number.
  function slot(hex, n, on) {
    const c = canvas(48, 48), g = c.getContext('2d'); g.fillStyle = on ? '#ffd166' : mix(rgb(hex), WHITE, .8); g.fillRect(0, 0, 48, 48); g.strokeStyle = on ? '#a97a2f' : '#d9c9ab'; g.lineWidth = on ? 3 : 2; g.strokeRect(0, 0, 48, 48);
    g.fillStyle = on ? '#47281c' : '#8a6d55'; g.font = '30px "Jersey 20",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 24, 26); return c;
  }

  const head = (t, extra) => `<div class="top"><button class="sq" data-a="back" aria-label="Back">${api.ic('i_back_arrow', 2)}</button><h2>${t}</h2>${extra || '<span style="width:44px"></span>'}</div>`;
  X.open = a => { api = a; gallery(); };

  function gallery() {
    const box = api.full(true), s = api.s;
    const paint = () => {
      const list = P.filter(p => p.set === tab), fin = set => P.filter(p => p.set === set && s.art[p.id] && s.art[p.id].done).length;
      box.innerHTML = head('Crystal book') + `<div class="body" style="padding-top:12px;flex:1"><div class="tabs">${SETS.map(t => `<button data-t="${t[0]}" class="${t[0] === tab ? 'on' : ''}">${t[1]} ${fin(t[0])}/${P.filter(p => p.set === t[0]).length}</button>`).join('')}</div><div class="grid two">${list.map(p => { const a = s.art[p.id], v = a ? (a.done ? 1 : a.n / (p.w * p.h)) : 0; return `<button class="card ${s.framed === p.id ? 'on' : ''}" data-p="${p.id}"><span class="thumb"></span><b>${p.name}</b><span>${a && a.done ? (s.framed === p.id ? 'Hangs in the bistro' : 'Finished') : v ? Math.max(1, Math.floor(v * 100)) + '%' : p.w * p.h + ' crystals'}</span></button>`; }).join('')}</div></div>`;
      list.forEach(p => box.querySelector(`[data-p="${p.id}"] .thumb`).append(X.image(p, doneOf(p, s.art[p.id]))));
    };
    paint();
    box.onclick = e => {
      if (e.target.closest('[data-a=back]')) { box.onclick = null; api.full(false); api.save(); return; }
      const t = e.target.closest('[data-t]'); if (t) { tab = t.dataset.t; return paint(); }
      const b = e.target.closest('[data-p]'); if (b) edit(P.find(p => p.id === b.dataset.p));
    };
  }

  function edit(p) {
    const box = api.full(true), s = api.s, art = s.art[p.id] || (s.art[p.id] = { b: '', n: 0, done: false }), W = p.w, H = p.h, cells = cellsOf(p), done = doneOf(p, art);
    const left = p.pal.map(() => 0), total = p.pal.map(() => 0); cells.forEach((c, i) => { total[c]++; if (!done[i]) left[c]++; });
    let col = Math.max(0, left.findIndex(n => n > 0)), streak = 0, dirty = true, alive = true;
    const TOOLS = [['one', '1 x 1'], ['three', '3 x 3'], ['fill', 'Fill'], ['hand', 'Move']];
    box.innerHTML = head(p.name, `<button class="sq" data-a="find" aria-label="Find an empty cell">${api.ic('i_sparkle', 2)}</button>`) +
      `<div class="paper"><canvas></canvas></div><div class="tools"><div class="row">${TOOLS.map(t => `<button class="btn plain" data-tool="${t[0]}">${t[1]}</button>`).join('')}<button class="btn plain" data-a="fit">Whole</button><button class="btn gold" data-a="hang" hidden>Hang it</button></div><div class="pal">${p.pal.map((c, i) => `<button data-c="${i}" style="--c:${c};color:${lum(rgb(c)) > 140 ? '#3a1d17' : '#fff'}" aria-label="Colour ${i + 1}">${i + 1}<em><i></i></em></button>`).join('')}</div></div>`;
    const paper = box.querySelector('.paper'), cv = paper.firstChild, g = cv.getContext('2d'), palBox = box.querySelector('.pal'), dpr = Math.min(3, window.devicePixelRatio || 1);
    const gems = p.pal.map(gem), slots = p.pal.map((c, i) => slot(c, i + 1)), slotsOn = p.pal.map((c, i) => slot(c, i + 1, true)), light = p.pal.map(c => { const l = lum(rgb(c)); return `rgb(${Math.round(214 + l * .15)},${Math.round(210 + l * .15)},${Math.round(202 + l * .15)})`; });
    let vw = 1, vh = 1, z = 1, min = 1, tx = 0, ty = 0;      // z = css pixels for one cell
    const clamp = () => { const f = (t, size, w) => w <= size ? (size - w) / 2 : Math.min(24, Math.max(size - w - 24, t)); tx = f(tx, vw, W * z); ty = f(ty, vh, H * z); dirty = true; };
    const size = () => { const r = paper.getBoundingClientRect(); vw = r.width; vh = r.height; cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr); min = Math.min((vw - 16) / W, (vh - 16) / H); z = Math.max(z, min); clamp(); };
    const zoom = (x, y, k) => { const n = Math.min(Math.max(48, min), Math.max(min, z * k)), q = n / z; tx = x - (x - tx) * q; ty = y - (y - ty) * q; z = n; clamp(); };
    const whole = () => { z = min; clamp(); };

    function draw() {
      if (!alive) return; requestAnimationFrame(draw); if (!dirty) return; dirty = false;
      const k = z * dpr, ox = Math.round(tx * dpr), oy = Math.round(ty * dpr), at = i => Math.round(i * k);
      const x0 = Math.max(0, Math.floor(-ox / k)), x1 = Math.min(W, Math.ceil((cv.width - ox) / k)), y0 = Math.max(0, Math.floor(-oy / k)), y1 = Math.min(H, Math.ceil((cv.height - oy) / k)), num = z >= 11;
      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#d9c096'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = 'rgba(71,40,28,.35)'; g.fillRect(ox - 4, oy - 4, at(W) + 8, at(H) + 12);
      g.imageSmoothingEnabled = true;
      for (let y = y0; y < y1; y++) { const py = oy + at(y), ph = oy + at(y + 1) - py; for (let x = x0; x < x1; x++) {
        const i = y * W + x, c = cells[i], px = ox + at(x), pw = ox + at(x + 1) - px;
        if (done[i]) g.drawImage(gems[c], px, py, pw, ph); else if (num) g.drawImage((c === col ? slotsOn : slots)[c], px, py, pw, ph);
        else { g.fillStyle = c === col ? '#ffd166' : light[c]; g.fillRect(px, py, pw, ph); }
      } }
    }
    const marks = () => {
      box.querySelectorAll('[data-c]').forEach(b => { const c = +b.dataset.c; b.classList.toggle('on', c === col); b.classList.toggle('ok', !left[c]); b.querySelector('i').style.width = (1 - left[c] / total[c]) * 100 + '%'; });
      box.querySelectorAll('[data-tool]').forEach(b => { b.classList.toggle('on', b.dataset.tool === tool); b.hidden = art.done; });
      box.querySelector('[data-a=hang]').hidden = !art.done || s.framed === p.id; box.querySelector('[data-a=find]').style.visibility = art.done ? 'hidden' : '';
    };
    const pick = c => { col = c; dirty = true; marks(); const b = palBox.children[c]; palBox.scrollTo({ left: b.offsetLeft - palBox.clientWidth / 2 + 24, behavior: 'smooth' }); };
    const store = () => { if (art.done) return; art.b = C.packCells(done); art.n = done.reduce((a, b) => a + b, 0); };

    function put(list) {
      const n = list.filter(i => i >= 0 && !done[i] && cells[i] === col); if (!n.length) return 0;
      n.forEach(i => { done[i] = 1; }); left[col] -= n.length; dirty = true;
      api.snd.note([[523, 587, 659, 784, 880][streak++ % 5]], .07); api.snd.play('gem', .12); if (navigator.vibrate) navigator.vibrate(6);
      marks();
      if (!left[col]) { store(); api.save(); if (left.every(v => !v)) finish(); else { api.snd.play('gem_colour', .35); let c = col; while (!left[c]) c = (c + 1) % left.length; pick(c); } }
      return n.length;
    }
    function region(i) { const seen = new Set([i]), out = [], q = [i]; while (q.length) { const c = q.pop(); out.push(c); const x = c % W; for (const n of [x ? c - 1 : -1, x < W - 1 ? c + 1 : -1, c - W, c + W]) if (n >= 0 && n < cells.length && !seen.has(n) && cells[n] === cells[i] && !done[n]) { seen.add(n); q.push(n); } } return out; }
    const around = (x, y) => { const r = tool === 'three' ? 1 : 0, out = []; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (x + i >= 0 && x + i < W && y + j >= 0 && y + j < H) out.push((y + j) * W + x + i); return out; };
    const finish = () => {
      art.done = true; art.b = ''; const c = api.finish(p.id, p.set); api.snd.play('gem_picture', .5); api.save(); whole(); marks();
      const o = document.createElement('div'); o.className = 'over'; o.innerHTML = `<div class="thumb" style="width:min(70vw,280px)"></div><h2>${p.name} is finished</h2><p>It hangs in the bistro now. +${c}</p><button class="btn gold">Lovely</button>`; o.querySelector('.thumb').append(X.image(p)); setTimeout(() => { if (alive) box.append(o); }, 900); o.querySelector('button').onclick = e => { e.stopPropagation(); o.remove(); };
    };

    // ---- touch ----
    const pts = new Map(), local = e => { const r = paper.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const cell = q => { const x = Math.floor((q[0] - tx) / z), y = Math.floor((q[1] - ty) / z); return x >= 0 && y >= 0 && x < W && y < H ? [x, y] : null; };
    const gesture = () => { const [a, b] = [...pts.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; };
    let two = null, mode = '', start = null, last = null;
    const line = (a, b) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / z * 2)), set = new Set(); for (let i = 0; i <= n; i++) { const c = cell([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); if (c) around(c[0], c[1]).forEach(v => set.add(v)); } put([...set]); };
    const begin = () => { mode = 'draw'; if (tool !== 'fill' && start) line(start, start); };
    paper.onpointerdown = e => {
      api.snd.unlock(); const q = local(e); pts.set(e.pointerId, q); try { paper.setPointerCapture(e.pointerId); } catch (_) { /* pointer already gone */ }
      if (pts.size === 1) { start = last = q; mode = tool === 'hand' || art.done || e.button === 2 || e.button === 1 ? 'pan' : 'wait'; if (e.pointerType === 'mouse' && mode === 'wait') { const c = cell(q); if (c && cells[c[1] * W + c[0]] === col) begin(); } }
      if (pts.size === 2) { two = gesture(); mode = 'zoom'; }
    };
    paper.onpointermove = e => {
      if (!pts.has(e.pointerId)) return; const q = local(e); pts.set(e.pointerId, q);
      if (pts.size >= 2 && two) { const n = gesture(); tx += n.x - two.x; ty += n.y - two.y; zoom(n.x, n.y, n.d / Math.max(1, two.d)); two = n; return; }
      if (mode === 'pan') { tx += q[0] - last[0]; ty += q[1] - last[1]; last = q; return clamp(); }
      if (mode === 'wait' && Math.hypot(q[0] - start[0], q[1] - start[1]) > 6) begin();
      if (mode === 'draw' && tool !== 'fill') line(last, q); last = q;
    };
    const up = e => {
      if (!pts.delete(e.pointerId)) return;
      if (e.type === 'pointerup' && start && (mode === 'wait' || mode === 'draw' && tool === 'fill')) { // a tap
        const c = cell(start), i = c ? c[1] * W + c[0] : -1;
        if (i >= 0 && !done[i]) { if (cells[i] !== col) pick(cells[i]); else put(tool === 'fill' ? region(i) : around(c[0], c[1])); }
      }
      if (!pts.size) { if (!art.done) store(); two = null; mode = ''; start = null; } else { two = null; mode = 'none'; }
    };
    paper.onpointerup = up; paper.onpointercancel = up; paper.oncontextmenu = e => e.preventDefault();
    paper.onwheel = e => { e.preventDefault(); const q = local(e); zoom(q[0], q[1], e.deltaY < 0 ? 1.18 : .85); };
    // goes to the empty cell nearest to the middle of the view
    const find = () => { const mx = (vw / 2 - tx) / z, my = (vh / 2 - ty) / z; let b = -1, bd = 1e9; for (let i = 0; i < cells.length; i++) if (!done[i] && cells[i] === col) { const d = Math.hypot(i % W + .5 - mx, Math.floor(i / W) + .5 - my); if (d < bd) { bd = d; b = i; } } if (b < 0) return; z = Math.max(z, 26, min); tx = vw / 2 - (b % W + .5) * z; ty = vh / 2 - (Math.floor(b / W) + .5) * z; clamp(); };
    box.onclick = e => {
      const c = e.target.closest('[data-c]'); if (c) return pick(+c.dataset.c);
      const t = e.target.closest('[data-tool]'); if (t) { tool = t.dataset.tool; return marks(); }
      const a = e.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'back') { alive = false; if (!art.done) { store(); if (!art.n) delete s.art[p.id]; } api.save(); removeEventListener('resize', size); gallery(); }
      if (a.dataset.a === 'fit') whole(); if (a.dataset.a === 'find') find();
      if (a.dataset.a === 'hang') { s.framed = p.id; api.frame(); api.toast('It hangs in the bistro now', 'i_check'); marks(); }
    };
    addEventListener('resize', size); size(); whole(); marks(); draw();
    X.view = { p, done, cells, get col() { return col; }, xy: i => { const r = paper.getBoundingClientRect(); return [r.left + tx + (i % W + .5) * z, r.top + ty + (Math.floor(i / W) + .5) * z]; } }; // for the browser test
  }
  window.COLORING = X;
})();
