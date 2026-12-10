import {createRequire} from 'module';
import assert from 'assert';

const require = createRequire(import.meta.url);
const music = require('../music.js');

assert.equal(music.micPenalty('Do5', 'Do', 0.9), 'octave');
assert.equal(music.micPenalty('Do3', 'Do', 0.4), 'octave');
assert.equal(music.micPenalty('Re', 'Do', 0.6), 'weak');
assert.equal(music.micPenalty('Re', 'Do', 0.9), '');
assert.equal(music.micPenalty('Do', 'Do', 0.4), '');

const beside = music.scoreReason('wrong', {
  heard:'Re', expected:'Do', heardLabel:'D (Re)', expectedLabel:'C (Do)', source:'micrófono'
});
assert.match(beside, /Has tocado D \(Re\)/);
assert.match(beside, /Busca C \(Do\)/);
assert.match(beside, /Está al lado de la nota pedida/);
assert.match(beside, /El micrófono la oyó así/);

const midi = music.scoreReason('wrong', {
  heard:'Fa', expected:'Do', heardLabel:'F (Fa)', expectedLabel:'C (Do)', source:'midi'
});
assert.match(midi, /No es la nota de este paso/);
assert.match(midi, /Llegó por MIDI/);

assert.match(music.scoreReason('late', {ms:180, latency:40}), /180 ms después del pulso/);
assert.match(music.scoreReason('late', {ms:180, latency:40}), /40 ms/);
assert.match(music.scoreReason('early', {ms:90}), /90 ms antes del pulso/);
assert.match(music.scoreReason('octave'), /otra octava/);
assert.match(music.scoreReason('weak'), /no fue clara/);
assert.match(music.scoreReason('rest'), /cuenta como fallo/);
assert.match(music.scoreReason('missed'), /cuenta como fallo/);

const reason = /Has tocado ([^.]+)\. Busca ([^.]+)\.(?: (.+))?/;
const parts = beside.match(reason);
assert.equal(parts[1], 'D (Re)');
assert.equal(parts[2], 'C (Do)');
assert.equal(parts[3], 'Está al lado de la nota pedida. El micrófono la oyó así.');

console.log('score reason tests ok');
