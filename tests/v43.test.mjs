import {createRequire} from 'module';
import assert from 'assert';
import {readFileSync} from 'fs';
const require = createRequire(import.meta.url);
assert.match(readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8'), /sonata-mvp-v\d+/);
const music = require('../music.js');

assert.equal(music.encodeShare('song', 'twinkle'), 'v1.song.twinkle');
assert.equal(music.encodeShare('lesson', 'l1'), 'v1.lesson.l1');
assert.equal(music.encodeShare('song', '../admin'), '');
assert.equal(music.encodeShare('song', '<script>'), '');
assert.equal(music.decodeShare('#v1.song.twinkle').id, 'twinkle');
assert.equal(music.decodeShare('v1.lesson.l1').kind, 'lesson');
assert.equal(music.decodeShare('v1.song.not-a-real-song').ok, false);
assert.equal(music.decodeShare('v1.song.twinkle.<script>').ok, false);
assert.equal(music.decodeShare('#javascript:alert(1)').ok, false);

const sketch = {
  id: 'c1', title: 'Clase <b>', bpm: 90, bars: 2, quantize: 'q',
  layers: [{notes: [{name: 'Do', beat: 0, beats: 1}, {name: 'Nope', beat: 1, beats: 1}]}]
};
const hash = music.encodeShare('sketch', sketch);
const opened = music.decodeShare('#' + hash);
assert.equal(opened.ok, true);
assert.equal(opened.project.title, 'Clase b');
assert.deepEqual(opened.project.layers[0].notes.map(note => note.name), ['Do']);
assert.equal(Object.prototype.hasOwnProperty.call(opened.project, '__proto__'), false);
assert.equal(music.decodeShare('v1.sketch.@@@').ok, false);
assert.equal(music.decodeShare('v1.sketch.' + 'A'.repeat(1700)).ok, false);
const old = music.sanitizeProgress({xp: 9, favourites: ['ode']});
assert.equal(old.projects.length, 0);
console.log('v43 tests ok');
