import {createRequire} from 'module';
import assert from 'assert';
const require = createRequire(import.meta.url);
const music = require('../music.js');

const trios = [
  ['palillos', 'palillos-m', 'palillos-a'],
  ['danubio', 'danubio-m', 'danubio-a'],
  ['cancan', 'cancan-m', 'cancan-a'],
  ['animador', 'animador-m', 'animador-a']
];
const grades = ['fácil', 'medio', 'avanzado'];
for (const ids of trios) {
  ids.forEach((id, index) => {
    const song = music.SONGS.find(item => item.id === id);
    assert.ok(song, id);
    assert.equal(song.grade, grades[index], id);
    assert.equal(song.genre, 'clásica', id);
    assert.equal(song.premium, false, id);
    const notes = music.normalizeScore(song.notes);
    assert.ok(notes.length >= 8, id);
    notes.forEach(step => music.stepPitches(step).forEach(name => assert.ok(music.NOTES[name], id + ' ' + name)));
  });
  assert.equal(music.songHand(music.SONGS.find(item => item.id === ids[2])), 'both', ids[2]);
}
assert.deepEqual(music.validateCatalog(), []);
const old = {xp: 9, favourites: ['ode']};
const migrated = {...old, ...music.sanitizeProgress(old)};
assert.equal(migrated.xp, 9);
assert.deepEqual(migrated.favourites, ['ode']);
const advanced = music.filterSongs(music.SONGS, {grade: 'avanzado', query: 'palillos'});
assert.ok(advanced.some(song => song.id === 'palillos-a'));
const lists = music.sanitizeProgress({
  favourites: ['palillos-m', 'ode', '../x', 'palillos-a'],
  recentSongs: ['danubio-a'],
  songViews: {'cancan-m': 'fall', 'bad id': 'staff', animador: 'staff'}
});
assert.deepEqual(lists.favourites, ['palillos-m', 'ode', 'palillos-a']);
assert.deepEqual(lists.recentSongs, ['danubio-a']);
assert.deepEqual(lists.songViews, {'cancan-m': 'fall', animador: 'staff'});
console.log('v34 tests ok');
