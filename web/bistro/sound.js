// Short sound effects (Web Audio, unlocked by the first touch) and the calm music loop.
(function () {
  'use strict';
  const FILES = ['chirp', 'crunch_1', 'crunch_2', 'pop', 'wheek_1', 'wheek_2', 'wheek_3', 'purr'];
  const S = { on: { music: true, sound: true } }; let ac = null, music = null; const buf = {};
  S.unlock = () => {
    if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); S.apply(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC(); ac.resume().catch(() => {});
    FILES.forEach(f => fetch(`assets/${f}.mp3`).then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no))).then(b => { buf[f] = b; }).catch(e => console.warn('sound', f, e)));
    music = new Audio('assets/music.mp3'); music.loop = true; music.volume = .3; S.apply();
  };
  S.apply = () => { if (!music) return; if (S.on.music && !document.hidden) music.play().catch(() => {}); else music.pause(); };
  S.play = (f, vol) => { if (!ac || !S.on.sound || !buf[f]) return; const n = ac.createBufferSource(), v = ac.createGain(); n.buffer = buf[f]; v.gain.value = vol || .5; n.connect(v).connect(ac.destination); n.start(); };
  S.note = (freqs, len) => { if (!ac || !S.on.sound) return; freqs.forEach((q, i) => { const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + i * .075; o.type = 'triangle'; o.frequency.value = q; v.gain.setValueAtTime(.16, t); v.gain.exponentialRampToValueAtTime(.001, t + (len || .22)); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + (len || .22)); }); };
  S.wheek = () => S.play('wheek_' + (1 + Math.floor(Math.random() * 3)), .3);
  document.addEventListener('visibilitychange', () => S.apply());
  window.SOUND = S;
})();
