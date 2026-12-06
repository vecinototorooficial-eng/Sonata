import {createRequire} from 'module';
import assert from 'assert';
const require = createRequire(import.meta.url);
const music = require('../music.js');

assert.equal(music.effectiveBpm(80, 100), 80);
assert.equal(music.effectiveBpm(80, 50), 40);
assert.equal(music.effectiveBpm(100, 50), 50);
assert.equal(music.bumpTempo(80), 85);
assert.equal(music.bumpTempo(100), 100);
assert.equal(music.bumpTempo(97), 100);

const both = {right:['Do','Mi'], left:['Do3'], rest:false, dur:'q'};
assert.deepEqual(music.focusedPitches(both, 'right'), ['Do','Mi']);
assert.deepEqual(music.focusedPitches(both, 'left'), ['Do3']);
assert.equal(music.focusedPitches({right:[], left:[], rest:true}, 'both').length, 0);

const old = {xp:15, completed:{l1:{stars:1}}, bpm:90, waitMode:undefined};
const clean = music.sanitizeProgress(old);
assert.equal(clean.waitMode, true);
assert.equal(clean.tempoScale, 100);
assert.equal(clean.bpm, 90);
const kept = {...old, ...clean};
assert.equal(kept.xp, 15);
assert.equal(kept.completed.l1.stars, 1);
console.log('v20 tests ok');
