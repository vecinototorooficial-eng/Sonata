import {createRequire} from 'module';
import assert from 'assert';
import {readFileSync} from 'fs';
const require = createRequire(import.meta.url);
assert.match(readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8'), /sonata-mvp-v\d+/);
const music = require('../music.js');

const names = new Set(Object.keys(music.NOTES));
function pitches(exercise){
  return exercise.notes.flatMap(step => step.right.concat(step.left));
}
const easy = music.sightExercise(1, 7);
assert.equal(easy.level, 1);
assert.equal(easy.hands, 'right');
assert.equal(easy.key, 'do');
assert.equal(easy.notes.length, 4);
assert.ok(easy.notes.every(step => step.dur === 'q' && step.right.length === 1 && step.left.length === 0));
assert.ok(pitches(easy).every(name => names.has(name)));
assert.deepEqual(music.sightExercise(1, 7), easy);

const left = music.sightExercise(4, 3);
assert.equal(left.hands, 'left');
assert.ok(left.notes.every(step => step.left.length === 1 && step.right.length === 0));
assert.ok(pitches(left).every(name => name.endsWith('3')));

const both = music.sightExercise(8, 11);
assert.equal(both.hands, 'both');
assert.equal(both.key, 'fa');
assert.ok(both.notes.some(step => step.right.length) && both.notes.some(step => step.left.length));
assert.ok(both.notes.every(step => step.right.length + step.left.length === 1));
assert.ok(pitches(both).every(name => names.has(name)));
assert.ok(both.notes.every(step => step.dur === 'q' || step.dur === 'e'));
for (let level = 1; level <= 8; level++) {
  for (let seed = 1; seed <= 12; seed++) {
    const exercise = music.sightExercise(level, seed);
    exercise.notes.forEach(step => {
      step.left.forEach(name => assert.ok(Object.prototype.hasOwnProperty.call(music.BASS_Y, name), name));
      step.right.forEach(name => assert.ok(Object.prototype.hasOwnProperty.call(music.TREBLE_Y, name), name));
    });
  }
}
function heard(level, hand){
  const names = new Set();
  for (let seed = 1; seed <= 80; seed++) {
    music.sightExercise(level, seed).notes.forEach(step => step[hand].forEach(name => names.add(name)));
  }
  return names.size;
}
assert.equal(heard(7, 'left'), 5);
assert.equal(heard(7, 'right'), 5);
assert.equal(heard(8, 'left'), 8);
assert.equal(heard(8, 'right'), 8);
for (const name of ['Mi', 'Fa']) {
  const svg = music.drawCurrent({left:[name], right:[], dur:'q', rest:false});
  const box = svg.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
  const top = music.BASS_Y[name] - 12;
  assert.ok(box[1] <= top, `${name} notehead above viewBox ${box[1]}`);
  assert.ok(box[1] + box[3] >= music.BASS_Y.Do3 + 8);
}

assert.equal(music.nextSightLevel(1, 95), 2);
assert.equal(music.nextSightLevel(3, 70), 3);
assert.equal(music.nextSightLevel(3, 40), 2);
assert.equal(music.nextSightLevel(1, 10), 1);
assert.equal(music.nextSightLevel(8, 100), 8);
assert.equal(music.nextSightLevel(4, null), 4);

const migrated = {...{xp: 18, favourites: ['ode']}, ...music.sanitizeProgress({xp: 18, favourites: ['ode']})};
assert.equal(migrated.xp, 18);
assert.deepEqual(migrated.favourites, ['ode']);
assert.equal(migrated.sightLevel, 1);
assert.equal(music.sanitizeProgress({sightLevel: 9}).sightLevel, 8);
assert.equal(music.sanitizeProgress({sightLevel: 5}).sightLevel, 5);
console.log('v37 tests ok');
