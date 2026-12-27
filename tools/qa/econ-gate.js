// The economy gate of CI: the whole game must stay winnable and must not run out of things to save for.
// It runs the rules tests, then plays weeks of the game with econ-sim.js. Usage: node tools/qa/econ-gate.js
'use strict';
const assert = require('assert');
require('./bistro-test.js');
require('./rooms-test.js');
const { run } = require('./econ-sim.js'), sum = o => Object.values(o).reduce((a, b) => a + b, 0);
const at = (r, what) => (r.firsts[what] || [1e9])[0], day = (r, n) => r.log[n - 1];

const casual = run('casual', 60, 7), regular = run('regular', 60, 7), desk = run('desk', 12, 7);
for (const r of [casual, regular]) {
  assert(r.firsts.kuki[1] < 3 && r.firsts.ned[1] < 15 && r.firsts['level 5'][1] < 20, r.name + ': the first minutes are quick');
  assert(r.s.coins < sum(r.inn) * .15, r.name + ': coins do not pile up');
  for (const l of r.log) assert(l.useful > 0, `${r.name}: day ${l.day} has something to save for`);
  for (let n = 14; n < 60; n += 7) assert(sum(r.out) > 0 && day(r, n + 7 > 60 ? 60 : n + 7).stars + day(r, n + 7 > 60 ? 60 : n + 7).feasts > day(r, n).stars + day(r, n).feasts, `${r.name}: week from day ${n} moves on`);
  assert((r.inn.offline || 0) < r.inn.guests * .5, r.name + ': playing pays more than waiting');
}
assert(at(casual, 'everything pretty') > 30 && at(regular, 'everything pretty') > 12, 'the shop lasts for weeks');
assert(casual.s.goal >= 20 && regular.s.goal >= 30, 'goals move on');
assert(day(desk, 12).earned < day(regular, 12).earned * 1.8, 'a window left open is not the best way to play');
console.log('econ-gate: PASS');
