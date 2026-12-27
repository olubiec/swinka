// Short sound effects and seamless ambience/kitchen loops (Web Audio, unlocked by the first touch). Starts and stops the music in music.js.
(function () {
  'use strict';
  const FILES = ['chirp', 'crunch_1', 'crunch_2', 'pop', 'wheek_1', 'wheek_2', 'wheek_3', 'purr'];
  const VARIANTS = {
    ui_tab: 2, coin: 3, plant: 3, harvest: 3, chop: 3, pot: 2, oven: 2,
    order: 2, serve: 2, crunch: 3, furn_wood: 2, ball: 3, hay: 2,
    throw: 2, pig_wee: 3, bump: 2, land_soft: 3, land_hard: 2,
    gem: 3, game_catch: 3, wheek: 3
  };
  const PIGS = { kuki: 1, ned: 1, james: 1, glen: 1, racuch: 1 };
  const MAX_VOICES = 8, THROTTLE_MS = 60, HM_COOLDOWN_MS = 40000, FADE_SEC = 1.5;

  const S = { on: { music: true, sound: true } };
  let ac = null, active = 0;
  const buf = {}, loading = {}, lastVar = {}, lastPlay = {}, lastHm = {}, loops = {};

  function load(name) {
    if (buf[name]) return Promise.resolve(buf[name]);
    if (loading[name]) return loading[name];
    if (!ac) return Promise.resolve(null);
    loading[name] = fetch(`assets/${name}.mp3`)
      .then(r => r.arrayBuffer())
      .then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no)))
      .then(b => { buf[name] = b; delete loading[name]; return b; })
      .catch(e => { delete loading[name]; console.warn('sound', name, e); return null; });
    return loading[name];
  }

  function pick(name) {
    const n = VARIANTS[name];
    if (!n) return name;
    let i = 1 + Math.floor(Math.random() * n);
    if (n > 1 && i === lastVar[name]) i = 1 + (i % n);
    lastVar[name] = i;
    return `${name}_${i}`;
  }

  function playBuf(b, vol, rate) {
    if (!ac || !S.on.sound || !b || active >= MAX_VOICES) return;
    const n = ac.createBufferSource(), v = ac.createGain();
    n.buffer = b;
    if (rate && n.playbackRate) n.playbackRate.value = rate;
    v.gain.value = vol == null ? .5 : vol;
    n.connect(v).connect(ac.destination);
    active++;
    const done = () => { active = Math.max(0, active - 1); };
    if (n.addEventListener) n.addEventListener('ended', done);
    setTimeout(done, Math.min(4000, ((b.duration || 0.5) / (rate || 1)) * 1000 + 80));
    n.start();
  }

  function stopLoop(ch, fade) {
    const l = loops[ch];
    if (!l) return;
    delete loops[ch];
    if (!l.node) return;
    const now = ac ? ac.currentTime : 0, d = fade == null ? FADE_SEC : fade;
    try {
      l.gain.gain.setTargetAtTime(0, now, Math.max(0.02, d / 3));
      const node = l.node;
      setTimeout(() => { try { node.stop(); } catch (_) { /* already stopped */ } try { node.disconnect(); } catch (_) { /* ok */ } }, d * 1000 + 120);
    } catch (_) { /* already stopped */ }
  }

  function startLoop(ch, name, vol) {
    if (!ac || !S.on.sound || document.hidden || !name) return;
    const req = { name, vol: vol == null ? .1 : vol, node: null, gain: null, active: true };
    loops[ch] = req;
    load(name).then(b => {
      if (!b || !req.active || loops[ch] !== req || !ac || !S.on.sound || document.hidden) return;
      const n = ac.createBufferSource(), v = ac.createGain();
      n.buffer = b;
      n.loop = true;
      if (b.duration && b.duration > 0.2) { n.loopStart = 0.03; n.loopEnd = Math.max(0.1, b.duration - 0.04); }
      v.gain.setValueAtTime(0.0001, ac.currentTime);
      v.gain.setTargetAtTime(req.vol, ac.currentTime, FADE_SEC / 3);
      n.connect(v).connect(ac.destination);
      n.start(0, b.duration && b.duration > 0.2 ? 0.03 : 0);
      req.node = n; req.gain = v;
    });
  }

  const desiredLoops = {};
  function syncLoops() {
    const allow = ac && S.on.sound && !document.hidden;
    for (const ch in loops) {
      if (!allow || !desiredLoops[ch] || desiredLoops[ch].name !== loops[ch].name) {
        if (loops[ch]) loops[ch].active = false;
        stopLoop(ch, FADE_SEC);
      } else if (loops[ch].gain && loops[ch].vol !== desiredLoops[ch].vol) {
        loops[ch].vol = desiredLoops[ch].vol;
        loops[ch].gain.gain.setTargetAtTime(loops[ch].vol, ac.currentTime, 0.25);
      }
    }
    if (!allow) return;
    for (const ch in desiredLoops) {
      const d = desiredLoops[ch];
      if (d && d.name && (!loops[ch] || loops[ch].name !== d.name)) startLoop(ch, d.name, d.vol);
    }
  }

  S.unlock = () => {
    if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); S.apply(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC(); ac.resume().catch(() => {});
    FILES.forEach(f => load(f));
    S.apply();
  };
  S.apply = () => {
    if (ac && S.game) window.MUSIC.sync(ac, S.game());
    syncLoops();
  };
  S.play = (f, vol, rate) => {
    if (!ac || !S.on.sound) return;
    const now = Date.now();
    if (now - (lastPlay[f] || 0) < THROTTLE_MS) return;
    lastPlay[f] = now;
    const key = pick(f);
    const r = rate != null ? rate : (VARIANTS[f] ? 0.95 + Math.random() * 0.1 : 1);
    if (buf[key]) return playBuf(buf[key], vol, r);
    const t0 = now;
    load(key).then(b => { if (b && Date.now() - t0 <= 150) playBuf(b, vol, r); });
  };
  S.note = (freqs, len) => {
    if (!ac || !S.on.sound) return;
    freqs.forEach((q, i) => {
      const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + i * .075;
      o.type = 'triangle'; o.frequency.value = q;
      v.gain.setValueAtTime(.16, t); v.gain.exponentialRampToValueAtTime(.001, t + (len || .22));
      o.connect(v).connect(ac.destination); o.start(t); o.stop(t + (len || .22));
    });
  };
  S.wheek = () => S.play('wheek', .3);
  S.pig = (id, kind, vol) => {
    if (!ac || !S.on.sound) return;
    const k = kind || 'hello';
    if (!PIGS[id]) { if (k !== 'hm') S.wheek(); return; }
    if (k === 'hm') {
      const now = Date.now();
      if (now - (lastHm[id] || 0) < HM_COOLDOWN_MS || now - (lastHm._any || 0) < HM_COOLDOWN_MS) return;
      lastHm[id] = lastHm._any = now;
    }
    const name = `${id}_${k}`, v = vol == null ? (k === 'hm' ? .12 : .3) : vol;
    if (buf[name]) return playBuf(buf[name], v, 0.96 + Math.random() * 0.08);
    const t0 = Date.now();
    load(name).then(b => { if (b && Date.now() - t0 <= 250) playBuf(b, v, 0.96 + Math.random() * 0.08); });
  };
  S.duck = () => { if (window.MUSIC && window.MUSIC.duck) window.MUSIC.duck(4, 1.5); };
  S.loop = (ch, name, vol) => {
    if (!name) delete desiredLoops[ch];
    else desiredLoops[ch] = { name, vol: vol == null ? .1 : vol };
    syncLoops();
  };
  document.addEventListener('visibilitychange', () => S.apply());
  window.SOUND = S;
})();
