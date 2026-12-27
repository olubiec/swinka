// Sound of the bistro (web/bistro/sound.js) with a fake browser: no sound before the first touch, no audio device,
// a missing or broken file, muted sounds, music that stops when the page is hidden. Usage: node tools/qa/audio-edge-test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const CODE = fs.readFileSync(path.join(__dirname, '../../web/bistro/sound.js'), 'utf8'), wait = () => new Promise(r => setTimeout(r, 5));

function page({ device = true, broken = false, blocked = false } = {}) {
  const log = { played: 0, music: 0, warned: 0 }, on = {}, node = () => ({ gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, frequency: {}, connect: x => x, start() { log.played++; }, stop() {} });
  const document = { hidden: false, addEventListener: (t, f) => { on[t] = f; } };
  const window = device ? { AudioContext: class { constructor() { this.state = 'running'; this.currentTime = 0; } resume() { return Promise.resolve(); } decodeAudioData(b, ok, no) { broken ? no(new Error('bad file')) : ok({}); } createBufferSource() { return node(); } createGain() { return node(); } createOscillator() { return node(); } } } : {};
  const Audio = class { play() { if (blocked) return Promise.reject(new Error('blocked')); log.music = 1; return Promise.resolve(); } pause() { log.music = 0; } };
  vm.runInNewContext(CODE, { window, document, Audio, Promise, Math, console: { warn() { log.warned++; } }, fetch: async () => ({ arrayBuffer: async () => new ArrayBuffer(1) }) });
  return { S: window.SOUND, log, document, hide(h) { document.hidden = h; on.visibilitychange(); } };
}

(async () => {
  let p = page(); p.S.play('pop'); p.S.note([440]); assert.equal(p.log.played, 0, 'silent before the first touch');
  p.S.unlock(); await wait(); p.S.play('pop'); p.S.note([440, 550]); assert.equal(p.log.played, 3); assert.equal(p.log.music, 1);
  p.hide(true); assert.equal(p.log.music, 0, 'music stops when hidden'); p.hide(false); assert.equal(p.log.music, 1);
  p.S.on = { music: false, sound: false }; p.S.apply(); p.S.play('pop'); p.S.note([440]); assert.equal(p.log.played, 3, 'muted'); assert.equal(p.log.music, 0);
  p = page({ device: false }); p.S.unlock(); p.S.play('pop'); p.S.note([440]); p.S.wheek(); assert.equal(p.log.played, 0, 'no audio device');
  p = page({ broken: true }); p.S.unlock(); await wait(); p.S.play('pop'); assert.equal(p.log.played, 0); assert(p.log.warned > 0, 'broken files are reported');
  p = page({ blocked: true }); p.S.unlock(); await wait(); p.S.unlock(); p.S.play('pop'); assert.equal(p.log.played, 1, 'blocked music does not stop the sounds');
  console.log('PASS');
})().catch(e => { console.error('FAIL', e); process.exit(1); });
