import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';

const require = createRequire(import.meta.url);
const music = require('../music.js');
assert.match(readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8'), /sonata-mvp-v\d+/);

const grooves = music.improvList();
assert.equal(grooves.length, 7);
assert.ok(grooves.some(item => item.kind === 'blues' && item.bars === 12));
assert.ok(grooves.some(item => item.kind === 'pentatonic'));
const names = new Set(Object.keys(music.NOTES));
grooves.forEach(item => {
  item.scale.forEach(note => assert.ok(names.has(note), note));
  for (let beat = 0; beat < item.bars * item.meter; beat++) {
    music.improvBeatEvents(item.id, beat).forEach(ev => {
      ev.notes.forEach(note => {
        assert.ok(names.has(note), note);
        assert.equal(/[#b]/.test(note), false);
      });
    });
  }
});
assert.equal(music.improvGroove('nope').id, 'blues-do');
assert.deepEqual(music.improvBeatEvents('blues-do', 0)[0].notes, ['Do3']);
assert.deepEqual(music.improvBeatEvents('blues-do', 16)[0].notes, ['Fa3']);
assert.deepEqual(music.improvBeatEvents('blues-do', 17)[0].notes, ['Fa', 'La', 'Do5']);
assert.equal(music.improvInScale('penta-do', 'Do5'), true);
assert.equal(music.improvInScale('penta-do', 'Do3'), true);
assert.equal(music.improvInScale('penta-do', 'Fa'), false);
assert.equal(music.improvInScale('penta-sol', 'Sol5'), true);
assert.equal(music.improvInScale('blues-do', 'Fa'), false);
assert.equal(music.improvInScale('penta-do', 'Do#'), false);
const score = music.improvScore([{inScale:true, timing:'on'}, {inScale:true, timing:'early'}, {inScale:false, timing:'on'}]);
assert.equal(score.total, 3);
assert.equal(score.scale, 2);
assert.equal(score.beat, 2);
assert.equal(score.loose, 67);
const old = music.sanitizeProgress({xp:22, favourites:['ode']});
assert.deepEqual(old.favourites, ['ode']);
assert.equal(old.improvGroove, 'blues-do');
assert.deepEqual(old.improvTakes, []);
const saved = music.sanitizeProgress({improvGroove:'penta-fa', improvTakes:[{id:'<x>', groove:'penta-fa', bpm:90, events:[{note:'Fa', t:10, inScale:true, timing:'on'}, {note:'Nope', t:20}]}]});
assert.equal(saved.improvGroove, 'penta-fa');
assert.equal(saved.improvTakes.length, 1);
assert.equal(saved.improvTakes[0].events.length, 1);
assert.equal(saved.improvTakes[0].events[0].note, 'Fa');
console.log('v45-ok');
