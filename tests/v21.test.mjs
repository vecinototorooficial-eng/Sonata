import {createRequire} from 'module';
import assert from 'assert';
const require = createRequire(import.meta.url);
const music = require('../music.js');

assert.deepEqual(music.planSlices(5), {warm:1, skill:1, song:2, review:1});
assert.equal(music.planSlices(10).skill, 3);
assert.equal(music.planSlices(15).song, 5);
assert.equal(music.suggestLevel({reading:'no', scaleMistakes:0, rhythmTries:4, rhythmOnTime:4}), 'beginner');
assert.equal(music.suggestLevel({reading:'yes', readMisses:3, scaleMistakes:0, rhythmTries:4, rhythmOnTime:4}), 'reading');
assert.equal(music.suggestLevel({reading:'yes', scaleMistakes:0, rhythmTries:4, rhythmOnTime:3}), 'confident');
assert.equal(music.suggestLevel({reading:'yes', scaleMistakes:1, rhythmTries:4, rhythmOnTime:0}), 'rhythm');

const today='2026-12-06';
const again=music.scheduleReview({interval:1, due:today}, today, true);
assert.equal(again.interval, 3);
assert.equal(again.due, '2026-12-09');
const fail=music.scheduleReview({interval:3, due:'2026-12-01'}, today, false);
assert.equal(fail.interval, 0);
assert.equal(fail.due, today);
assert.deepEqual(music.reviewDue({Do:{due:'2026-12-06'}, Re:{due:'2026-12-20'}}, today), ['Do']);

const old={xp:9, completed:{l1:{stars:2}}, bpm:70, waitMode:true, tempoScale:80};
const clean=music.sanitizeProgress(old);
assert.equal(clean.learnGoal, '');
assert.equal(clean.placement, null);
assert.deepEqual(clean.reviewLog, {});
assert.equal({...old, ...clean}.xp, 9);
assert.equal({...old, ...clean}.completed.l1.stars, 2);
console.log('v21 tests ok');
