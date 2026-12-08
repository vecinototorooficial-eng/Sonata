import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';

const require = createRequire(import.meta.url);
const music = require('../music.js');
assert.match(readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8'), /sonata-mvp-v\d+/);
const names = new Set(Object.keys(music.NOTES));

for (let level = 1; level <= 8; level++) {
  const plan = music.handsPlan(level);
  const pattern = music.handsPattern(level);
  assert.equal(pattern.level, level);
  assert.equal(pattern.meter, plan.meter);
  const right = pattern.events.filter(ev => ev.hand === 'right');
  const left = pattern.events.filter(ev => ev.hand === 'left');
  assert.ok(right.length && left.length);
  const signature = hand => pattern.events.filter(ev => ev.hand === hand).map(ev => `${ev.beat}:${ev.beats}`).join(',');
  assert.notEqual(signature('right'), signature('left'));
  pattern.events.forEach(ev => {
    assert.ok(names.has(ev.name), ev.name);
    assert.equal(/[#b]/.test(ev.name), false);
    assert.equal(ev.hand === 'left', ev.name.endsWith('3'));
    assert.ok(ev.beat >= 0 && ev.beat + ev.beats <= pattern.meter + 0.001);
  });
}
assert.equal(music.handsPlan(1).left.length, 1);
assert.equal(music.handsPlan(1).left[0].beats, 4);
assert.equal(music.handsPlan(6).meter, 3);
assert.equal(music.handsPlan(9).level, 8);
assert.equal(music.nextHandsLevel(1, 95), 2);
assert.equal(music.nextHandsLevel(3, 70), 3);
assert.equal(music.nextHandsLevel(3, 40), 2);
assert.equal(music.nextHandsLevel(4, null), 4);
const old = music.sanitizeProgress({xp:22, favourites:['ode']});
assert.deepEqual(old.favourites, ['ode']);
assert.equal(old.handsLevel, 1);
assert.equal(music.sanitizeProgress({handsLevel:9}).handsLevel, 8);
console.log('v46-ok');
