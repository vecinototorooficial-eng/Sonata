import {createRequire} from 'module';
import assert from 'assert';
const require = createRequire(import.meta.url);
const music = require('../music.js');

const errors = music.validateCatalog();
assert.deepEqual(errors, [], errors.join('; '));
assert.ok(music.SONGS.length >= 56, 'expected at least 40 new songs, got '+music.SONGS.length);
const ids = new Set();
for(const song of music.SONGS){
  assert.ok(!ids.has(song.id), song.id);
  ids.add(song.id);
  assert.ok(['fácil','medio','avanzado'].includes(song.grade), song.id);
  assert.ok(['original','tradicional','clásica','propia'].includes(music.songGenre(song)), song.id);
  assert.ok(['left','right','both'].includes(music.songHand(song)), song.id);
}
function pitches(id){
  const song = music.SONGS.find(item=>item.id===id);
  assert.ok(song, id);
  return music.normalizeScore(song.notes).flatMap(step=>music.stepPitches(step));
}
assert.deepEqual(pitches('pollitos').slice(0, 6), ['Do','Re','Mi','Fa','Sol','Sol']);
assert.deepEqual(pitches('rema').slice(0, 5), ['Do','Do','Do','Re','Mi']);
assert.deepEqual(pitches('regocijo').slice(0, 4), ['Do5','Si','La','Sol']);
assert.deepEqual(pitches('serenata').slice(0, 3), ['Do','Sol','Do']);
assert.deepEqual(pitches('quinta').slice(0, 4), ['Re','Re','Re','Si']);
assert.equal(pitches('cucaracha')[0], 'Sol3');
assert.equal(pitches('gymnopedie')[1], 'Mi5');
assert.ok(pitches('preludio').includes('Do3'));
assert.equal(music.songHand(music.SONGS.find(song=>song.id==='preludio')), 'both');
assert.equal(music.songGenre(music.SONGS.find(song=>song.id==='gymnopedie')), 'clásica');

const folk = music.backingEvents({genre:'tradicional', meter:4}, 0);
assert.ok(folk.some(ev=>ev.kind==='bass'&&ev.notes[0]==='Do3'));
assert.ok(folk.some(ev=>ev.kind==='kick'));
assert.ok(!folk.some(ev=>ev.kind==='snare'));
const mid = music.backingEvents({genre:'tradicional', meter:4}, 2);
assert.ok(mid.some(ev=>ev.kind==='snare'));
assert.deepEqual(music.backingEvents({genre:'tradicional', meter:4}, 0.5), []);
const classical = music.backingEvents({genre:'clásica', meter:3}, 0);
assert.ok(classical.some(ev=>ev.kind==='chord'));
assert.ok(!classical.some(ev=>ev.kind==='kick'));
const step = music.normalizeEvent({right:['Do'], left:['Do3'], dur:'q'});
assert.deepEqual(music.duetNotes(step, 'right'), ['Do3']);
assert.deepEqual(music.duetNotes(step, 'left'), ['Do']);
assert.deepEqual(music.duetNotes(step, 'both'), []);

const v24 = {xp:48, coins:20, favourites:['ode'], songScores:{twinkle:2}, completed:{l1:{stars:1}}};
const migrated = {...v24, ...music.sanitizeProgress(v24)};
assert.equal(migrated.xp, 48);
assert.equal(migrated.coins, 20);
assert.deepEqual(migrated.favourites, ['ode']);
assert.equal(migrated.songScores.twinkle, 2);
assert.equal(migrated.backing, false);
assert.equal(migrated.duet, false);
assert.equal(migrated.musicianship.highlow, 0);
const kept = music.sanitizeProgress({backing:true, duet:true, xp:9});
assert.equal(kept.backing, true);
assert.equal(kept.duet, true);
console.log('v26 tests ok', music.SONGS.length);
