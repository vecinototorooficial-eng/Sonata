import {createRequire} from 'module';
import assert from 'assert';
const require = createRequire(import.meta.url);
const music = require('../music.js');

const ids = new Set();
for (const drill of music.TECHNIQUE) {
  assert.equal(ids.has(drill.id), false);
  ids.add(drill.id);
  const notes = music.normalizeScore(drill.notes);
  assert.ok(notes.length >= 5, drill.id);
  notes.forEach(step => {
    const pitches = music.stepPitches(step);
    assert.equal(pitches.length, 1);
    assert.ok(music.NOTES[pitches[0]], drill.id + ' ' + pitches[0]);
    if (drill.hand === 'left') assert.equal(step.left.length, 1);
    else assert.equal(step.right.length, 1);
  });
}
const pitchesOf = id => music.normalizeScore(music.TECHNIQUE.find(item => item.id === id).notes).map(step => music.stepPitches(step)[0]);
assert.deepEqual(pitchesOf('c-scale').slice(0, 8), ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si', 'Do5']);
assert.equal(pitchesOf('c-scale')[8], 'Si');
assert.deepEqual(pitchesOf('c-scale-lh').slice(0, 8), ['Do3', 'Re3', 'Mi3', 'Fa3', 'Sol3', 'La3', 'Si3', 'Do']);
assert.deepEqual(pitchesOf('g-five').slice(0, 5), ['Sol', 'La', 'Si', 'Do5', 'Re5']);
assert.deepEqual(pitchesOf('f-arp').slice(0, 4), ['Fa', 'La', 'Do5', 'Fa5']);
assert.deepEqual(pitchesOf('g-arp').slice(0, 4), ['Sol', 'Si', 'Re5', 'Sol5']);
assert.deepEqual(pitchesOf('am-arp').slice(0, 3), ['La', 'Do5', 'Mi5']);
assert.deepEqual(pitchesOf('am-five').slice(0, 5), ['La', 'Si', 'Do5', 'Re5', 'Mi5']);
const fingersOf = id => music.normalizeScore(music.TECHNIQUE.find(item => item.id === id).notes).map(step => step.finger);
assert.deepEqual(fingersOf('c-scale').slice(0, 8), [1, 2, 3, 1, 2, 3, 4, 5]);
assert.equal(fingersOf('c-scale')[3], 1);
assert.deepEqual(fingersOf('c-scale-lh').slice(0, 8), [5, 4, 3, 2, 1, 3, 2, 1]);
assert.equal(fingersOf('c-scale-lh')[5], 3);
assert.deepEqual(fingersOf('am-five').slice(0, 5), [1, 2, 3, 4, 5]);
assert.deepEqual(fingersOf('am-arp').slice(0, 3), [1, 3, 5]);
assert.equal(music.normalizeScore([{right:['Do'], dur:'q'}])[0].finger, undefined);
const old = {xp: 12, favourites: ['ode'], songScores: {twinkle: 1}};
const clean = music.sanitizeProgress(old);
assert.deepEqual(clean.gym, {});
const kept = music.sanitizeProgress({gym: {'c-scale': {stars: 3}, nope: {stars: 2}, 'g-arp': {stars: 0}}});
assert.deepEqual(kept.gym, {'c-scale': {stars: 3}});
const migrated = {...old, ...music.sanitizeProgress(old)};
assert.equal(migrated.xp, 12);
assert.deepEqual(migrated.favourites, ['ode']);
assert.deepEqual(migrated.gym, {});
assert.equal(music.bumpTempo(70), 75);
assert.equal(music.bumpTempo(100), 100);
console.log('v30 tests ok');
