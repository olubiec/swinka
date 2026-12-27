// The Windows app. There the same page lives in a small window and the pigs walk on the real screen.
// In a browser or on a phone this file does nothing. Messages: docs/BRIDGE.md.
(function () {
  'use strict';
  const host = window.chrome && window.chrome.webview, B = { on: !!host, needs: null, poops: 0, roster: {} };
  let api, asked = {}, ready = false;
  B.send = (type, data) => { if (host) host.postMessage(Object.assign({ type }, data)); };
  const post = B.send;
  B.start = a => {
    api = a; if (!host) return;
    document.body.classList.add('desktop');
    const x = document.createElement('button'); x.className = 'sq'; x.id = 'closeBtn'; x.setAttribute('aria-label', 'Close the window'); x.innerHTML = api.ic('i_x_close', 1.6); x.onclick = () => { api.save(); post('settings', { action: 'close' }); }; document.querySelector('#hud').append(x);
    // the window has no title bar: drag it by the coin plate
    const bar = document.querySelector('.chip.coins'); let drag = false;
    bar.onpointerdown = e => { drag = true; bar.setPointerCapture(e.pointerId); post('settings', { action: 'drag_start' }); };
    bar.onpointermove = () => { if (drag) post('settings', { action: 'drag_move' }); };
    bar.onpointerup = bar.onpointercancel = () => { drag = false; };
    host.addEventListener('message', e => { const m = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; if (m && m.type === 'state') state(m); else if (m && m.type === 'toast' && m.text) api.toast(m.text); });
    window.WALKERS.onPet = () => post('pet');
  };
  function state(m) {
    const s = api.s; if (!s) return; B.needs = m.needs; B.poops = m.poops || 0; B.update = m.update && m.update.available ? String(m.update.version || '').replace(/[^\w.-]/g, '') || '!' : ''; B.roster = {};
    for (const p of m.roster || []) { const id = String(p.namedId || '').toLowerCase(); if (window.DATA.STAFF[id]) B.roster[id] = p.id; }
    if (m.needsNaming && !asked.name) { asked.name = 1; post('setname', { name: 'Cuy' }); }
    // the app and the bistro share one team: whoever joined in one place is welcome in the other
    for (const id of window.CORE.team(s)) if (!B.roster[id] && !asked[id]) { asked[id] = 1; post('bistro.join', { pigId: id }); }
    if (!ready) for (const id of Object.keys(B.roster)) if (id !== 'kuki' && !s.staff[id]) { s.staff[id] = 1; api.toast(window.DATA.STAFF[id].name + ' joined the team', 'i_heart'); }
    ready = true;
    const out = m.desktopPigIds || [], away = Object.keys(B.roster).filter(id => out.includes(B.roster[id]));
    if (away.join() !== window.WALKERS.away.join()) { window.WALKERS.away = away; api.refresh(); }
  }
  B.onScreen = id => window.WALKERS.away.includes(id);
  B.walk = (id, on) => { if (!B.roster[id]) return false; post('pigs.desktopPet', { pigId: B.roster[id], on }); return true; };
  window.DESKTOP = B;
})();
