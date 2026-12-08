import {createRequire} from 'module';
import assert from 'assert';
import {readFileSync} from 'fs';
const require = createRequire(import.meta.url);
const music = require('../music.js');
assert.match(readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8'), /sonata-mvp-v\d+/);

const step = {right:['Do','Mi'], left:['Do3'], dur:'q', rest:false};
assert.deepEqual(music.duetNotes(step, 'right'), ['Do3']);
assert.deepEqual(music.duetNotes(step, 'left'), ['Do','Mi']);
const overlay = music.takeOverlay([step], [
  {note:'Do', t:0, ok:true},
  {note:'Do3', t:10, ok:true, app:true},
  {note:'Mi', t:20, ok:true}
], 'right');
assert.equal(overlay.expected, 2);
assert.equal(overlay.matched, 2);
assert.equal(overlay.rows.length, 2);

const kept = music.sanitizeTakes({musette:[{id:'t1', bpm:80, hand:'right', events:[{note:'Do', t:0, ok:true},{note:'Do3', t:5, ok:true, app:true}]}]});
assert.equal(kept.musette[0].events[1].app, true);
assert.equal(kept.musette[0].events[0].app, false);

const migrated = {...{xp:12, favourites:['ode']}, ...music.sanitizeProgress({xp:12, favourites:['ode']})};
assert.equal(migrated.xp, 12);
assert.deepEqual(migrated.favourites, ['ode']);
assert.equal(migrated.duetPart, 'primo');
assert.equal(music.sanitizeProgress({duetPart:'secondo'}).duetPart, 'secondo');
console.log('v39 tests ok');
