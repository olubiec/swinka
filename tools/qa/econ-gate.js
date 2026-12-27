// The economy gate of CI: the whole game must stay winnable and must not run out of things to save for.
// It runs the rules tests, then plays weeks of the game with econ-sim.js. Usage: node tools/qa/econ-gate.js
'use strict';
const assert = require('assert');
require('./bistro-test.js');
require('./rooms-test.js');
const D = require('../../web/bistro/data.js'), { run } = require('./econ-sim.js'), sum = o => Object.values(o).reduce((a, b) => a + b, 0);
const at = (r, what) => (r.firsts[what] || [1e9])[0], day = (r, n) => r.log[n - 1];

const casual = run('casual', 60, 7), regular = run('regular', 60, 7), desk = run('desk', 12, 7), newcomer = run('newcomer', 45, 7), heavy = run('heavy', 7, 7);
// rush hour: easy to begin with, and the better player gets further
const three = r => r.rushes.filter(x => x[2] === 3).reduce((n, x) => Math.max(n, x[1]), 0), skill = [newcomer, casual, regular, heavy].map(three);
for (const r of [newcomer, casual, regular, heavy]) { assert(r.rushes[0][2] >= 2, r.name + ': the first rush hour goes well'); assert(r.s.rush.grade >= 8, r.name + ': rush grades move on'); assert(r.inn.rushes < r.inn.guests * .25, r.name + ': rush hours do not replace the bistro'); assert(r.name === 'heavy' || r.dry < 65, r.name + ': never waits long for the next purchase'); }
assert(skill[0] < skill[2] && skill[1] < skill[3] && newcomer.s.rush.grade < D.RUSH.grades, 'rush grades need skill: ' + skill);
assert(newcomer.firsts.kuki[1] < 4 && newcomer.firsts['level 5'][1] < 25 && newcomer.dry < 30, 'a beginner moves on');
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
