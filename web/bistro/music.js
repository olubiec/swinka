// The music player: composes a tune for each record, plays it through the chosen player and tells the pigs the beat.
(function () {
  'use strict';
  const D = window.DATA, C = window.CORE, SCALE = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] };
  const hash = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const rng = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const M = window.MUSIC = { onChange: () => {}, playing: false };

  // ---- composing ----
  const CHORDS = { s1: [[1, 4, 0, 5], [0, 5, 1, 4], [3, 2, 1, 0], [0, 2, 3, 4]], s2: [[0, 3, 4, 0], [0, 4, 5, 3], [0, 5, 3, 4], [0, 3, 0, 4]], s3: [[0, 3, 0, 4], [5, 3, 0, 4], [0, 5, 3, 0]], s4: [[0, 5, 3, 4], [0, 6, 5, 4], [0, 3, 6, 2], [0, 2, 5, 6]] };
  function compose(id) {
    const sr = id.slice(0, 2), r = rng(hash(id)), pick = a => a[Math.floor(r() * a.length)], [b0, b1] = D.SERIES[sr].bpm;
    const t = { id, sr, bpm: Math.round(b0 + r() * (b1 - b0)), root: 45 + Math.floor(r() * 10), scale: sr === 's4' || sr === 's1' && r() < .4 ? SCALE.minor : SCALE.major, a: pick(CHORDS[sr]), b: pick(CHORDS[sr]), lead: pick([0, 1, 2]), swing: sr === 's1' ? .12 + r() * .1 : 0 };
    // two-bar phrases in eighths: null = rest, a number = steps above the chord's root
    const phrase = busy => { let at = pick([0, 2, 4]); return Array.from({ length: 16 }, (_, i) => { if (r() > (i % 4 === 0 ? busy + .3 : i % 2 === 0 ? busy : busy - .22)) return null; at = i % 4 === 0 ? pick([0, 2, 4, 7]) : Math.max(-2, Math.min(9, at + pick([-2, -1, -1, 1, 1, 2]))); return at; }); };
    const busy = { s1: .42, s2: .62, s3: .34, s4: .55 }[sr];
    t.p = [phrase(busy), phrase(busy), phrase(busy + .1)]; t.arp = Array.from({ length: 8 }, () => pick([0, 2, 4, 6, 7, 9])); t.bars = 36; t.dur = t.bars * 240 / t.bpm; return t;
  }
  const hz = (t, deg, oct) => { const n = t.scale.length, o = Math.floor(deg / n); return 440 * 2 ** ((t.root + t.scale[deg - o * n] + 12 * (o + oct) - 69) / 12); };

  // ---- instruments ----
  function tone(k, type, f, t, len, vel, o) {
    o = o || {}; const n = k.ac.createOscillator(), v = k.ac.createGain(); n.type = type; n.frequency.value = f; if (o.det) n.detune.value = o.det;
    const at = o.at || .006; v.gain.setValueAtTime(.0001, t); v.gain.linearRampToValueAtTime(vel, t + at); if (o.hold) v.gain.setValueAtTime(vel, t + Math.max(at, len * .6)); v.gain.exponentialRampToValueAtTime(.0008, t + len);
    let z = v; if (o.cut) { z = k.ac.createBiquadFilter(); z.type = 'lowpass'; z.frequency.value = o.cut; v.connect(z); }
    n.connect(v); z.connect(k.bus); if (o.echo) z.connect(k.echo); n.start(t); n.stop(t + len + .02);
  }
  function drum(k, kind, t, vel) {
    if (kind === 'kick') { const n = k.ac.createOscillator(), v = k.ac.createGain(); n.frequency.setValueAtTime(130, t); n.frequency.exponentialRampToValueAtTime(44, t + .09); v.gain.setValueAtTime(vel, t); v.gain.exponentialRampToValueAtTime(.001, t + .24); n.connect(v).connect(k.bus); n.start(t); n.stop(t + .26); return; }
    const n = k.ac.createBufferSource(), v = k.ac.createGain(), f = k.ac.createBiquadFilter(), len = { hat: .045, open: .16, snare: .15, brush: .11, shaker: .06 }[kind]; n.buffer = k.noise; f.type = kind === 'snare' || kind === 'brush' ? 'bandpass' : 'highpass'; f.frequency.value = kind === 'snare' ? 1900 : kind === 'brush' ? 3200 : 7000;
    v.gain.setValueAtTime(vel, t); v.gain.exponentialRampToValueAtTime(.001, t + len); n.connect(f).connect(v).connect(k.bus); n.start(t, Math.random() * .5, len + .02);
  }
  // One eighth note of the tune.
  function step(k, t, i, when) {
    const bar = Math.floor(i / 8), e = i % 8, sec = bar < 4 ? 'in' : bar < 12 ? 'a' : bar < 20 ? 'b' : bar < 32 ? 'a2' : 'out', ch = (sec === 'b' ? t.b : t.a)[bar % 4], beat = 60 / t.bpm, h = beat / 2; if (e % 2) when += h * t.swing;
    const full = sec !== 'in' && sec !== 'out', ph = t.p[sec === 'b' ? 2 : (bar >> 1) % 2][(bar % 2) * 8 + e], lead = full && ph != null ? hz(t, ch + ph, 2) : 0, seven = [0, 2, 4, 6];
    if (t.sr === 's1') { // electric piano, brushed drums, soft lead
      if (e === 0 || e === 5 && bar % 2) seven.forEach((d, j) => tone(k, 'triangle', hz(t, ch + d, 1), when + j * .012, e ? beat : beat * 2.6, .085, { cut: 1500 }));
      if (e === 0 || e === 3 || e === 6 && bar % 2) tone(k, 'sine', hz(t, ch, 0), when, beat * 1.1, .3);
      if (sec !== 'in') { if (e === 0 || e === 5) drum(k, 'kick', when, .42); if (e === 2 || e === 6) drum(k, 'brush', when, .13); drum(k, 'hat', when, e % 2 ? .028 : .045); }
      if (lead) tone(k, t.lead ? 'triangle' : 'sine', lead, when, beat * .95, .13, { echo: 1, cut: 2600 });
    } else if (t.sr === 's2') { // plucked strings and a wooden marimba
      const arp = hz(t, ch + t.arp[e], 1); tone(k, 'triangle', arp, when, .34, .13, { at: .002 }); tone(k, 'sine', arp * 4, when, .07, .03, { at: .001 });
      if (e === 0 || e === 4) tone(k, 'triangle', hz(t, ch + (e ? 4 : 0), 0), when, beat * .9, .26, { cut: 700 });
      if (sec !== 'in') { if (e === 0 || e === 4 && t.lead) drum(k, 'kick', when, .3); drum(k, 'shaker', when, e % 2 ? .045 : .022); if (e === 4) drum(k, 'brush', when, .08); }
      if (lead) { tone(k, 'sine', lead, when, .5, .17, { at: .002, echo: 1 }); tone(k, 'sine', lead * 3.98, when, .09, .045, { at: .001 }); }
    } else if (t.sr === 's3') { // pads and a music box
      if (e === 0) [0, 2, 4, 7].forEach((d, j) => tone(k, 'triangle', hz(t, ch + d, 1), when, beat * 4.3, .062, { at: beat * .9, hold: 1, cut: 900, det: j % 2 ? 6 : -6 }));
      if (e === 0) tone(k, 'sine', hz(t, ch, 0), when, beat * 3.6, .24, { at: .08 });
      if (e % 2 === 0 && (sec === 'in' || sec === 'out' || e !== 0)) tone(k, 'sine', hz(t, ch + t.arp[e], 2), when, 1.1, .055, { at: .003, echo: 1 });
      if (lead) { tone(k, 'sine', lead, when, 1.5, .13, { at: .003, echo: 1 }); tone(k, 'sine', lead * 2.76, when, .3, .022, { at: .002, echo: 1 }); }
    } else { // four on the floor, octave bass, synth stabs
      if (e % 2 === 0) drum(k, 'kick', when, .48); if (sec !== 'in' || bar > 1) { if (e % 2) drum(k, 'open', when, .06); drum(k, 'hat', when + h / 2, .025); if (e === 2 || e === 6) drum(k, 'snare', when, .15); }
      tone(k, 'sawtooth', hz(t, ch + (e % 2 ? 7 : 0), 0), when, h * .85, .15, { cut: 620 });
      if (e === 1 || e === 3 && t.lead || e === 6) [0, 2, 4].forEach(d => tone(k, 'square', hz(t, ch + d, 1), when, h * .8, .034, { cut: 2200, echo: 1 }));
      if (lead) tone(k, t.lead === 1 ? 'sawtooth' : 'square', lead, when, h * 1.5, .062, { cut: 3200, echo: 1 });
    }
  }
  // The box the tune plays through: echo, the character of the player, loudness.
  function rig(ac, player, vol) {
    const k = { ac, bus: ac.createGain(), echo: ac.createGain(), out: ac.createGain() }, P = D.PLAYERS[player] || D.PLAYERS.player_turntable, lo = ac.createBiquadFilter(), hi = ac.createBiquadFilter(), de = ac.createDelay(1), fb = ac.createGain(), sq = ac.createDynamicsCompressor();
    const n = k.noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    lo.type = 'highpass'; lo.frequency.value = P.low; hi.type = 'lowpass'; hi.frequency.value = P.high; de.delayTime.value = .33; fb.gain.value = .32; k.echo.gain.value = .3; k.echo.connect(de); de.connect(fb).connect(de); de.connect(k.bus);
    k.bus.connect(lo).connect(hi); let end = hi; if (P.bass) { const b = ac.createBiquadFilter(); b.type = 'lowshelf'; b.frequency.value = 160; b.gain.value = P.bass; hi.connect(b); end = b; }
    sq.threshold.value = -14; sq.ratio.value = 4; end.connect(sq).connect(k.out).connect(ac.destination); k.loud = v => { k.out.gain.setTargetAtTime(v * v * P.gain * .9, ac.currentTime, .05); }; k.out.gain.value = vol * vol * P.gain * .9; k.stop = [];
    if (P.wobble) { const o = ac.createOscillator(), a = ac.createGain(), w = ac.createDelay(.05); o.frequency.value = .7; a.gain.value = .0006; w.delayTime.value = .004; o.connect(a).connect(w.delayTime); hi.disconnect(); hi.connect(w); w.connect(P.bass ? end : sq); o.start(); k.stop.push(o); }
    if (P.crackle) { const b = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), q = b.getChannelData(0), s = ac.createBufferSource(), v = ac.createGain(); for (let i = 0; i < q.length; i++) q[i] = (Math.random() - .5) * .012; for (let c = 0; c < 34; c++) { const at = Math.floor(Math.random() * (q.length - 60)), a = .1 + Math.random() * .3; for (let i = 0; i < 40; i++) q[at + i] += (Math.random() - .5) * a * Math.exp(-i / 9); } s.buffer = b; s.loop = true; v.gain.value = P.crackle * .32; s.connect(v).connect(k.out); s.start(); k.stop.push(s); }
    return k;
  }

  // ---- playing ----
  let k = null, tune = null, start = 0, next = 0, timer = 0, el = null, ac = null, s = null, sig = '', rest = 0, duckMul = 1, duckTimer = 0;
  const song = id => D.RECORDS[id].file ? { id, sr: id.slice(0, 2), bpm: D.RECORDS[id].bpm, file: D.RECORDS[id].file } : compose(id);
  function silence() { clearInterval(timer); timer = 0; if (el) el.pause(); if (k) { const old = k; old.stop.forEach(n => { try { n.stop(); } catch (_) { /* already stopped */ } }); old.out.gain.setTargetAtTime(0, ac.currentTime, .03); setTimeout(() => old.out.disconnect(), 250); k = null; } M.playing = false; }
  function play(id, from) {
    silence(); tune = song(id); k = rig(ac, s.music.player, s.music.vol * duckMul); M.playing = true;
    if (tune.file) {
      if (!el) { el = new Audio(tune.file); el._file = tune.file; el.addEventListener('ended', ended); try { el.node = ac.createMediaElementSource(el); } catch (e) { console.warn('music goes straight to the speaker', e); } }
      else if (el._file !== tune.file) { el.src = tune.file; el._file = tune.file; }
      if (el.node) { el.node.disconnect(); el.node.connect(k.bus); } else el.volume = s.music.vol * .4 * duckMul; if (from != null) el.currentTime = from; el.play().catch(() => { sig = ''; }); return; // blocked by the browser: the next touch tries again
    }
    const h = 30 / tune.bpm; next = Math.ceil((from || 0) / h); start = ac.currentTime + .08 - next * h; pump(); timer = setInterval(pump, 120);
  }
  function pump() { // schedules the next half second
    if (!k || ac.state !== 'running') return; const h = 30 / tune.bpm; if (ac.currentTime - start - next * h > 1) start = ac.currentTime - next * h; // slept
    while (start + next * h < ac.currentTime + .5) { if (next >= tune.bars * 8) { clearInterval(timer); timer = 0; const was = tune; setTimeout(() => { if (tune === was) ended(); }, 1800); return; } step(k, tune, next, Math.max(ac.currentTime, start + next * h)); next++; }
  }
  function ended() { if (!M.playing) return; const id = s.music.repeat ? s.music.rec : C.nextRecord(s, 1); s.music.rec = id; sig = ''; M.sync(ac, s, true); M.onChange(); }
  M.duck = (db = 4, sec = 1.5) => {
    duckMul = Math.pow(10, -db / 20);
    if (k && s) k.loud(s.music.vol * duckMul);
    if (el && !el.node && s) el.volume = s.music.vol * .4 * duckMul;
    clearTimeout(duckTimer);
    duckTimer = setTimeout(() => {
      duckMul = 1;
      if (k && s) k.loud(s.music.vol);
      if (el && !el.node && s) el.volume = s.music.vol * .4;
    }, sec * 1000);
  };
  M.at = () => { if (!tune) return [0, 1]; const len = tune.file ? el && el.duration || 266 : tune.dur; return [Math.min(len, Math.max(0, !M.playing ? rest : tune.file ? el.currentTime : ac.currentTime - start)), len]; };
  // Called after every change: starts, stops or swaps the tune so that it matches the save.
  M.sync = (ctx, state, again) => {
    ac = ctx; s = state; if (!ac || !s) return; const on = s.settings.music && !document.hidden, now = [on, s.music.rec, s.music.player].join();
    if (k) { k.loud(s.music.vol * duckMul); if (el && !el.node) el.volume = s.music.vol * .4 * duckMul; } if (now === sig && !again) return;
    const at = tune && tune.id === s.music.rec && !again ? M.at()[0] : 0; sig = now; if (on) play(s.music.rec, at); else { silence(); rest = at; }
  };
  // Where the music is: beats since the start and how the pigs dance to it.
  M.beat = () => { if (!M.playing || !tune) return null; const t = M.at()[0]; return { b: t * tune.bpm / 60, dance: D.SERIES[tune.sr].dance }; };
  // For tests: a part of a tune as samples.
  M.render = async (id, sec, player) => { const t = compose(id), o = new OfflineAudioContext(1, 44100 * sec, 44100), q = rig(o, player || 'player_turntable', 1), h = 30 / t.bpm; for (let i = 0; i * h < sec && i < t.bars * 8; i++) step(q, t, i, .05 + i * h); return { t, data: (await o.startRendering()).getChannelData(0) }; };
})();
