import {createRequire} from 'module';
import assert from 'assert';
import {readFileSync} from 'fs';
const require = createRequire(import.meta.url);
assert.match(readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8'), /sonata-mvp-v\d+/);
const music = require('../music.js');

assert.equal(music.quantizeBeat(1.2, 'q', 8), 1);
assert.equal(music.quantizeBeat(1.2, 'e', 8), 1);
assert.equal(music.quantizeBeat(1.2, 'off', 8), 1.2);
assert.equal(music.quantizeBeat(7.996, 'off', 8), 7.99);
assert.equal(music.quantizeBeat(3.9, 'q', 4), 0);
assert.equal(music.midiFromName('Do'), 60);
assert.equal(music.midiFromName('Do3'), 48);
assert.equal(music.midiFromName('Sol5'), 79);
assert.equal(music.midiFromName('Do#'), null);

const project = {
  id: 'c1',
  title: 'Boceto',
  bpm: 100,
  bars: 2,
  quantize: 'q',
  layers: [
    {notes: [{name: 'Do', beat: 0, beats: 1}, {name: 'Mi', beat: 1.2, beats: 1}, {name: 'Nope', beat: 2, beats: 1}]},
    {notes: [{name: 'Sol3', beat: 2, beats: 1}]}
  ]
};
const saved = music.sanitizeProjects([project, {id: '<x>', title: 'no'}, ...Array.from({length: 10}, (_, i) => ({id: 'p' + i, title: 'extra', layers: []}))]);
assert.equal(saved.length, 8);
const kept = saved[saved.length - 1];
assert.equal(kept.id, 'p9');
const detailed = music.sanitizeProjects([project])[0];
assert.equal(detailed.layers[0].notes.length, 2);
assert.equal(detailed.layers[0].notes[1].beat, 1.2);
assert.equal(detailed.title, 'Boceto');
const edge = music.sanitizeProjects([{id:'c2', title:'Boceto', bpm:80, bars:2, quantize:'off', layers:[{notes:[{name:'Do', beat:7.8, beats:0.5}]}]}])[0];
assert.ok(edge.layers[0].notes[0].beat + edge.layers[0].notes[0].beats <= 8);
const migrated = music.sanitizeProgress({xp: 22, favourites: ['ode'], projects: [project]});
assert.equal(migrated.xp, undefined);
assert.equal(music.sanitizeProgress({xp: 22}).projects.length, 0);
assert.equal(detailed.layers.length, 2);

const bytes = music.encodeMidi(detailed);
const parsed = music.parseMidi(bytes);
assert.equal(parsed.ok, true);
assert.equal(parsed.meter, 4);
const names = parsed.notes.flatMap(step => step.right.concat(step.left));
assert.ok(names.includes('Do'));
assert.ok(names.includes('Mi'));
assert.ok(names.includes('Sol3'));
assert.ok(!names.includes('Nope'));
const overlap = music.encodeMidi({id:'c3', title:'Boceto', bpm:90, bars:2, quantize:'off', layers:[
  {notes:[{name:'Do', beat:0, beats:1}]},
  {notes:[{name:'Do', beat:0.5, beats:1}]}
]});
let ons = 0;
for (let i = 0; i < overlap.length - 1; i++) if (overlap[i] === 0x90 && overlap[i + 1] === 60) ons++;
assert.equal(ons, 1);
const touching = music.encodeMidi({id:'c4', title:'Boceto', bpm:90, bars:2, quantize:'off', layers:[
  {notes:[{name:'Do', beat:0, beats:1}, {name:'Do', beat:1, beats:1}]}
]});
let repeats = 0;
for (let i = 0; i < touching.length - 1; i++) if (touching[i] === 0x90 && touching[i + 1] === 60) repeats++;
assert.equal(repeats, 2);

const nearEndShorts = music.encodeMidi({id:'c5', title:'Boceto', bpm:90, bars:2, quantize:'off', layers:[
  {notes:[{name:'Do', beat:7.9, beats:0.05}, {name:'Do', beat:7.97, beats:0.02}]}
]});
let nearEndOns = 0;
for (let i = 0; i < nearEndShorts.length - 1; i++) if (nearEndShorts[i] === 0x90 && nearEndShorts[i + 1] === 60) nearEndOns++;
assert.equal(nearEndOns, 2);
console.log('v42 tests ok');
