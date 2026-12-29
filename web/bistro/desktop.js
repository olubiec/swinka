// The Windows app. There the same page lives in a small window and the pigs walk on the real screen.
// In a browser or on a phone this file does nothing. Messages: docs/BRIDGE.md.
(function () {
  'use strict';
  const host = window.chrome && window.chrome.webview, B = { on: !!host, needs: null, poops: 0, roster: {}, updateInfo: null };
  let api, asked = {}, ready = false, lastUpdSig = '';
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
    host.addEventListener('message', e => {
      const m = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
      if (m && m.type === 'state') state(m);
      else if (m && m.type === 'toast' && m.text) api.toast(m.text);
      else if (m && m.type === 'pig_drop') {
        const id = Object.keys(B.roster).find(k => B.roster[k] === m.pigId) || (window.DATA.STAFF[String(m.pigId || '').toLowerCase()] ? String(m.pigId).toLowerCase() : 'kuki');
        const target = ['room', 'garden', 'kitchen', 'bistro'].includes(window.SCENE.place) ? window.SCENE.place : 'room';
        B.assign(id, target);
        if (target === 'room' && window.ROOMS) { window.ROOMS.id = id; window.ROOMS.enter(); }
        api.toast(window.DATA.STAFF[id].name + ' moved to ' + (target === 'room' ? 'the room' : 'the ' + target) + '!', 'i_heart');
      }
    });
    window.WALKERS.onPet = () => post('pet');
  };
  function state(m) {
    const s = api.s; if (!s) return; B.needs = m.needs; B.poops = m.poops || 0; B.updateInfo = m.update || null; B.update = m.update && m.update.available ? String(m.update.version || '').replace(/[^\w.-]/g, '') || '!' : ''; B.roster = {};
    const updSig = JSON.stringify(m.update || null); if (updSig !== lastUpdSig) { lastUpdSig = updSig; if (ready && api.refresh) api.refresh(); }
    for (const p of m.roster || []) { const id = String(p.namedId || '').toLowerCase(); if (window.DATA.STAFF[id]) B.roster[id] = p.id; }
    if (m.needsNaming && !asked.name) { asked.name = 1; post('setname', { name: 'Cuy' }); }
    // One-time automatic migration from the desktop save.json (roster, age, bond, clovers, level).
    // A desktop that has just been set up has nothing to bring over. Kuki's gardening is still to be taught.
    if (!s.migratedDesktop && m.roster && m.roster.length) {
      const staffIds = Object.keys(B.roster), bond = m.bond || {};
      if (m.pigDays >= 1 || staffIds.length > 1 || (m.clovers || 0) >= 200 || bond.level > 0) {
        for (const id of staffIds) if (id !== 'kuki' && !s.staff[id]) s.staff[id] = 1;
        const born = Date.parse(m.birthDateUtc || '');
        if (born > 0 && born < s.since) s.since = born;
        const bp = Math.min(45, (bond.level || 0) * 6 + Math.floor((bond.points || 0) / 10));
        if (bp > 0) for (const id of staffIds) if ((s.bond[id] || 0) < bp) s.bond[id] = bp;
        if (s.level <= 1 && s.coins < 100 && m.clovers > 0) s.coins = Math.max(s.coins, Math.min(50000, Math.floor(m.clovers)));
        if (s.level === 1) s.level = Math.min(10, 1 + (staffIds.length > 1 ? staffIds.length * 2 : 0) + Math.floor((bond.level || 0) / 2));
        if (api.refresh) api.refresh();
        api.toast('Your pigs and progress were restored!', 'i_heart');
      }
      s.migratedDesktop = 1;
      if (api.save) api.save();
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
  B.strict = id => B.on || !!(api && api.s && api.s.spot && api.s.spot[id]);
  B.where = id => (B.on && B.onScreen(id)) ? 'desktop' : window.CORE.pigSpot(api.s, id);
  B.assign = (id, place) => {
    if (place === 'desktop') return B.on ? B.walk(id, true) : false;
    if (B.on && B.onScreen(id)) B.walk(id, false);
    const ok = window.CORE.setSpot(api.s, id, place);
    if (ok && api.save) api.save();
    if (ok && api.refresh) api.refresh();
    return ok;
  };
  window.DESKTOP = B;
})();
