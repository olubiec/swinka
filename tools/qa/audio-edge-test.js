// Sound of the bistro (web/bistro/sound.js) with a fake browser: no sound before the first touch, no audio device,
// a missing or broken file, muted sounds, music that stops when the page is hidden. Usage: node tools/qa/audio-edge-test.js
'use strict';
const CORE = require('../../web/bistro/core.js'), DATA = require('../../web/bistro/data.js'), assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const CODE = fs.readFileSync(path.join(__dirname, '../../web/bistro/sound.js'), 'utf8'), MUSIC = fs.readFileSync(path.join(__dirname, '../../web/bistro/music.js'), 'utf8'), wait = () => new Promise(r => setTimeout(r, 5));

function page({ device = true, broken = false, blocked = false } = {}) {
  const log = { played: 0, music: 0, warned: 0, tones: 0 }, on = {}, param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {} });
  const node = () => ({ gain: param(), frequency: param(), detune: param(), Q: param(), threshold: param(), ratio: param(), knee: param(), attack: param(), release: param(), delayTime: param(), playbackRate: param(), connect: x => x, disconnect() {}, addEventListener() {}, start() { if (log.composing) log.tones++; else log.played++; }, stop() {} });
  const document = { hidden: false, addEventListener: (t, f) => { on[t] = f; } }, state = CORE.newState(1e12);
  const window = { DATA, CORE }; if (device) window.AudioContext = class {
    constructor() { this.state = 'running'; this.currentTime = 0; this.sampleRate = 8000; } resume() { return Promise.resolve(); }
    decodeAudioData(b, ok, no) { broken ? no(new Error('bad file')) : ok({}); } createBuffer(c, n) { return { getChannelData: () => new Float32Array(n) }; }
  };
  if (device) for (const n of ['BufferSource', 'Gain', 'Oscillator', 'BiquadFilter', 'Delay', 'DynamicsCompressor', 'WaveShaper', 'MediaElementSource']) window.AudioContext.prototype['create' + n] = node;
  const Audio = class { constructor(src) { this.src = src || ''; this.currentTime = 0; log.el = this; } addEventListener(t, f) { this[t] = f; log.el = this; } play() { log.tries = (log.tries || 0) + 1; if (blocked) return Promise.reject(new Error('blocked')); log.music = 1; return Promise.resolve(); } pause() { log.music = 0; } };
  const box = vm.createContext({ window, document, Audio, Promise, Math, Float32Array, Date, setTimeout, clearTimeout, clearInterval, setInterval: f => { log.pump = f; return 1; }, console: { warn() { log.warned++; } }, fetch: async () => ({ arrayBuffer: async () => new ArrayBuffer(1) }) });
  vm.runInContext(MUSIC, box); const sync = window.MUSIC.sync; // the music starts its own nodes (needle noise, notes): counted apart from the sound effects
  window.MUSIC.sync = (...a) => { log.composing = true; try { sync(...a); } finally { log.composing = false; } }; vm.runInContext(CODE, box); window.SOUND.game = () => state; state.settings = window.SOUND.on;
  return { S: window.SOUND, M: window.MUSIC, state, log, document, hide(h) { document.hidden = h; on.visibilitychange(); } };
}

(async () => {
  let p = page(); p.S.play('pop'); p.S.note([440]); assert.equal(p.log.played, 0, 'silent before the first touch');
  p.S.unlock(); await wait(); p.S.play('pop'); p.S.note([440, 550]); assert.equal(p.log.played, 3); assert.equal(p.log.music, 1);
  p.hide(true); assert.equal(p.log.music, 0, 'music stops when hidden'); p.hide(false); assert.equal(p.log.music, 1);
  p.S.on = p.state.settings = { music: false, sound: false }; p.S.apply(); p.S.play('pop'); p.S.note([440]); assert.equal(p.log.played, 3, 'muted'); assert.equal(p.log.music, 0);
  // the player: switching between two file records updates el.src, repeat, next record, and composed fallback
  p = page(); p.S.unlock(); await wait(); Object.assign(p.state.records, { s4_disco: 1 }); p.state.music.rec = 's4_disco'; p.S.apply();
  assert.equal(p.log.el.src, 'assets/music/s4_disco.mp3', 'switches el.src to new file record'); assert.equal(p.log.music, 1, 'second file record plays');
  // composed fallback record (no file)
  DATA.RECORDS.s1_composed_test = { name: 'Test', series: 's1', rarity: 'common', price: 0 };
  try {
    p.state.records.s1_composed_test = 1; p.state.music.rec = 's1_composed_test'; p.S.apply();
    assert.equal(p.log.music, 0, 'the file stops'); assert(p.log.tones > 0 && p.M.playing, 'the tune plays');
    p.hide(true); assert(!p.M.playing); p.hide(false); assert(p.M.playing);
  } finally { delete DATA.RECORDS.s1_composed_test; delete p.state.records.s1_composed_test; }
  p.state.music.rec = 's1_poranek'; p.S.apply(); assert.equal(p.log.el.src, 'assets/music/s1_poranek.mp3', 'switches el.src back'); assert.equal(p.log.music, 1);
  p.state.music.repeat = true; p.log.el.ended(); assert.equal(p.state.music.rec, 's1_poranek'); p.state.music.repeat = false; p.log.el.ended(); assert.equal(p.state.music.rec, 's4_disco', 'the next record');
  // variants and seamless loops
  p.S.play('coin', .35); await wait(); p.S.loop('amb', 'amb_garden_day', .12); await wait();
  p.hide(true); p.hide(false); p.S.loop('amb', null);
  p.S.on = p.state.settings = { music: false, sound: false }; p.S.apply();
  p = page({ device: false }); p.S.unlock(); p.S.play('pop'); p.S.note([440]); p.S.wheek(); assert.equal(p.log.played, 0, 'no audio device');
  p = page({ broken: true }); p.S.unlock(); await wait(); p.S.play('pop'); assert.equal(p.log.played, 0); assert(p.log.warned > 0, 'broken files are reported');
  p = page({ blocked: true }); p.S.unlock(); await wait(); p.S.unlock(); p.S.play('pop'); assert.equal(p.log.played, 1, 'blocked music does not stop the sounds'); assert(p.log.tries > 1, 'tries again after a touch');
  console.log('PASS');
})().catch(e => { console.error('FAIL', e); process.exit(1); });
