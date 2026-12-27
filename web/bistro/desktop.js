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
    // One-time automatic migration from desktop save.json (roster, age, bond, clovers, level)
    if (!s.migratedDesktop && m.roster && m.roster.length) {
      let changed = false, unlocked = 0;
      const staffIds = Object.keys(B.roster);
      for (const id of staffIds) {
        if (!s.staff[id]) { s.staff[id] = 1; changed = true; }
        unlocked++;
      }
      if (m.birthDateUtc) {
        const ms = Date.parse(m.birthDateUtc);
        if (isFinite(ms) && ms > 0 && (!s.started || ms < s.started)) { s.started = ms; changed = true; }
      }
      if (m.bond && staffIds.length) {
        const bp = Math.min(45, (m.bond.level || 0) * 6 + Math.floor((m.bond.points || 0) / 10));
        if (bp > 0) for (const id of staffIds) { if ((s.bond[id] || 0) < bp) { s.bond[id] = bp; changed = true; } }
      }
      if (s.level <= 1 && s.coins < 100 && m.clovers > 0) {
        s.coins = Math.max(s.coins, Math.min(50000, Math.floor(m.clovers)));
        changed = true;
      }
      if (s.level === 1 && (m.pigDays >= 1 || unlocked > 1 || (m.clovers || 0) >= 200)) {
        const lv = Math.max(s.level, Math.min(10, 1 + (unlocked > 1 ? unlocked * 2 : 0) + Math.floor(((m.bond && m.bond.level) || 0) / 2)));
        if (lv > s.level) { s.level = lv; changed = true; }
      }
      s.migratedDesktop = 1;
      if (changed) {
        if (api.save) api.save();
        if (api.refresh) api.refresh();
        api.toast('Your pigs and progress were restored!', 'i_heart');
      }
    }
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
