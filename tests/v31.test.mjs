import {createRequire} from 'module';
import assert from 'assert';
const require = createRequire(import.meta.url);
const music = require('../music.js');

const added = ['auclair','avignon','lightly','hacetiempo','rhody','skilou','muffin','fontaine','fresno','diossalve'];
const grades = new Set(['fácil','medio','avanzado']);
const genres = new Set(['tradicional','clásica','original','propia']);
for (const id of added) {
  const song = music.SONGS.find(item => item.id === id);
  assert.ok(song, id);
  assert.ok(grades.has(song.grade), id);
  assert.ok(genres.has(song.genre), id);
  assert.equal(song.premium, false, id);
  const notes = music.normalizeScore(song.notes);
  assert.ok(notes.length >= 8, id);
  notes.forEach(step => {
    music.stepPitches(step).forEach(name => assert.ok(music.NOTES[name], id + ' ' + name));
  });
}
assert.deepEqual(music.validateCatalog(), []);
assert.equal(music.COURSES.length, 3);
const knownLessons = new Set(music.LESSONS.map(item => item.id));
const knownSongs = new Set(music.SONGS.map(item => item.id));
const knownGym = new Set(music.TECHNIQUE.map(item => item.id));
for (const course of music.COURSES) {
  assert.ok(course.steps.length >= 5, course.id);
  course.steps.forEach(step => {
    if (step.kind === 'lesson') assert.ok(knownLessons.has(step.id), step.id);
    else if (step.kind === 'song') assert.ok(knownSongs.has(step.id), step.id);
    else if (step.kind === 'gym') assert.ok(knownGym.has(step.id), step.id);
    else assert.fail(step.kind);
  });
}
const month = music.COURSES.find(item => item.id === 'month');
assert.equal(music.courseStepDone(month.steps[0], {completed:{l1:{stars:3}}}), true);
assert.equal(music.courseStepDone(month.steps[0], {completed:{}}), false);
assert.equal(music.courseStepDone({kind:'song', id:'auclair'}, {songScores:{auclair:2}}), true);
assert.equal(music.courseStepDone({kind:'song', id:'auclair'}, {songScores:{}}), false);
assert.equal(music.courseStepDone({kind:'gym', id:'c-scale-lh'}, {gym:{'c-scale-lh':{stars:1}}}), true);
assert.equal(music.courseStepDone({kind:'gym', id:'c-scale-lh'}, {}), false);
const old = {xp: 12, favourites: ['ode'], songScores: {twinkle: 1}};
const migrated = {...old, ...music.sanitizeProgress(old)};
assert.equal(migrated.xp, 12);
assert.deepEqual(migrated.favourites, ['ode']);
assert.deepEqual(migrated.songScores, {twinkle: 1});
const easyFrench = music.filterSongs(music.SONGS, {grade:'fácil', genre:'tradicional', query:'aviñón'});
assert.ok(easyFrench.some(song => song.id === 'avignon'));
console.log('v31 tests ok');
