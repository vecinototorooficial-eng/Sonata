import {createRequire} from 'module';
import assert from 'assert';
import {readFileSync} from 'fs';
const require = createRequire(import.meta.url);
assert.match(readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8'), /sonata-mvp-v\d+/);
const music = require('../music.js');

const level1 = music.rhythmPattern(1, 4);
assert.equal(level1.level, 1);
assert.equal(level1.meter, 4);
assert.equal(level1.events.length, 4);
assert.ok(level1.events.every(ev => ev.dur === 'q' && !ev.rest && ev.beats === 1));
assert.deepEqual(music.rhythmPattern(1, 4), level1);

for (let level = 1; level <= 8; level++) {
  for (let seed = 1; seed <= 12; seed++) {
    const pattern = music.rhythmPattern(level, seed);
    const plan = music.rhythmPlan(level);
    const sum = pattern.events.reduce((total, ev) => total + ev.beats, 0);
    assert.equal(sum, plan.meter * plan.bars);
    assert.equal(pattern.meter, plan.meter);
    assert.ok(pattern.events.some(ev => !ev.rest));
    pattern.events.forEach(ev => {
      assert.ok(ev.beats === 0.5 || ev.beats === 1 || ev.beats === 2);
      assert.ok(ev.dur === 'q' || ev.dur === 'h' || ev.dur === 'e');
    });
  }
}
assert.equal(music.rhythmPlan(6).meter, 3);
let sawRest = false;
for (let seed = 1; seed <= 20; seed++) {
  if (music.rhythmPattern(4, seed).events.some(ev => ev.rest)) sawRest = true;
}
assert.equal(sawRest, true);

const origin = 1000;
const beatMs = 400;
const latency = 200;
const onBeat = music.rhythmDelta(origin + latency, origin, latency, 0, beatMs);
assert.equal(onBeat, 0);
assert.equal(music.judgeTiming(onBeat), 'on');
const uncorrected = music.rhythmDelta(origin + latency, origin, 0, 0, beatMs);
assert.equal(music.judgeTiming(uncorrected), 'late');
assert.equal(music.judgeTiming(music.rhythmDelta(origin + latency - beatMs * 0.3, origin, latency, 0, beatMs)), 'early');

assert.equal(music.rhythmLateLimit(1), 0.45);
assert.equal(music.rhythmLateLimit(0.5), 0.25);
assert.equal(music.rhythmLateLimit(0), 0.45);
const eighths = music.rhythmClose([0, 0.5], 0.28, 0);
assert.deepEqual(eighths.missed, [0]);
assert.equal(eighths.index, 1);
assert.equal(music.judgeTiming(0.28 - 0.5), 'on');
const stillOpen = music.rhythmClose([0, 0.5], 0.24, 0);
assert.deepEqual(stillOpen.missed, []);
assert.equal(stillOpen.index, 0);
const delayed = music.rhythmClose([0], 0.3, 0);
assert.deepEqual(delayed.missed, []);

assert.equal(music.nextRhythmLevel(1, 95), 2);
assert.equal(music.nextRhythmLevel(3, 70), 3);
assert.equal(music.nextRhythmLevel(3, 40), 2);
assert.equal(music.nextRhythmLevel(1, 10), 1);
assert.equal(music.nextRhythmLevel(8, 100), 8);
assert.equal(music.nextRhythmLevel(4, null), 4);

const migrated = music.sanitizeProgress({xp: 18, favourites: ['ode']});
assert.equal(migrated.rhythmLevel, 1);
assert.equal(music.sanitizeProgress({rhythmLevel: 9}).rhythmLevel, 8);
assert.equal(music.sanitizeProgress({rhythmLevel: 5}).rhythmLevel, 5);
console.log('v41 tests ok');
