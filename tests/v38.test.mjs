import {createRequire} from 'module';
import assert from 'assert';
import {readFileSync} from 'fs';
const require = createRequire(import.meta.url);
const music = require('../music.js');
assert.match(readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8'), /sonata-mvp-v3\d/);

const twinkle = music.SONGS.find(song => song.id === 'twinkle');
const ode = music.SONGS.find(song => song.id === 'ode');
assert.equal(music.leadSymbol(twinkle, 0), 'Do');
assert.equal(music.leadSymbol(twinkle, 8), 'Fa');
assert.equal(music.leadSymbol(ode, 4), 'Sol');
assert.equal(music.leadSymbol({id:'s1', meter:4}, 0), '');

const plain = music.backingEvents({genre:'tradicional', meter:4}, 0);
assert.ok(plain.some(ev => ev.kind === 'bass' && ev.notes[0] === 'Do3'));
assert.ok(plain.some(ev => ev.kind === 'kick'));
const charted = music.backingEvents(twinkle, 8, 'block');
assert.ok(charted.some(ev => ev.kind === 'bass' && ev.notes[0] === 'Fa3'));
const unchanged = music.backingEvents({genre:'tradicional', meter:4, id:'s1'}, 2, 'waltz');
assert.deepEqual(unchanged, music.backingEvents({genre:'tradicional', meter:4, id:'s1'}, 2));
const broken = music.backingEvents(twinkle, 1, 'broken');
assert.equal(broken.length, 1);
assert.equal(broken[0].notes.length, 1);
const waltz = music.backingEvents(twinkle, 1, 'waltz');
assert.ok(waltz.some(ev => ev.kind === 'chord' && ev.notes.length === 3));
assert.ok(!waltz.some(ev => ev.kind === 'kick'));
assert.deepEqual(music.backingEvents(twinkle, 0.5, 'waltz'), []);

const chords = music.leadChartNotes(twinkle);
assert.equal(chords.length, 12);
assert.equal(chords[2].chord, 'Fa');
assert.deepEqual(chords[2].left, ['Fa3']);
const melody = music.leadMelody(twinkle, 2);
assert.ok(melody.length >= 2);
assert.ok(melody.every(item => item.offset >= 0 && item.offset < 4));

const migrated = {...{xp: 21, favourites: ['ode']}, ...music.sanitizeProgress({xp: 21, favourites: ['ode']})};
assert.equal(migrated.xp, 21);
assert.deepEqual(migrated.favourites, ['ode']);
assert.equal(migrated.backingStyle, 'block');
assert.equal(migrated.leadRole, 'melody');
assert.equal(music.sanitizeProgress({backingStyle:'waltz', leadRole:'chords'}).backingStyle, 'waltz');
assert.equal(music.sanitizeProgress({backingStyle:'waltz', leadRole:'chords'}).leadRole, 'chords');
console.log('v38 tests ok');
