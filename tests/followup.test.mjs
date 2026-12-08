import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';

const require = createRequire(import.meta.url);
const music = require('../music.js');
assert.match(readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8'), /sonata-mvp-v44a/);

function noteOns(bytes, pitch=60){
  let count=0;
  for(let i=0;i<bytes.length-1;i++) if(bytes[i]===0x90 && bytes[i+1]===pitch) count++;
  return count;
}
const project={id:'c6', title:'Boceto', bpm:90, bars:2, quantize:'off'};
const tiny=music.encodeMidi({...project, layers:[{notes:[{name:'Do', beat:0, beats:0.001},{name:'Do', beat:0.001, beats:0.001}]}]});
assert.equal(noteOns(tiny), 2);
const oneTick=music.encodeMidi({...project, layers:[{notes:[{name:'Do', beat:0, beats:0.02},{name:'Do', beat:0.019, beats:0.02}]}]});
assert.equal(noteOns(oneTick), 2);
const held=music.encodeMidi({...project, layers:[{notes:[{name:'Do', beat:0, beats:1},{name:'Do', beat:0.5, beats:1}]}]});
assert.equal(noteOns(held), 1);
const kept=music.sanitizeProjects([{id:'c1', title:'Boceto', bpm:80, bars:2, quantize:'q', layers:[{notes:[{name:'Do', beat:1.2, beats:1}]}]}])[0];
assert.equal(kept.layers[0].notes[0].beat, 1.2);
assert.equal(kept.quantize, 'q');

assert.equal(music.encodeShare('song', 'uabc'), '');
assert.equal(music.decodeShare('v1.song.uabc').ok, false);
const imported={id:'uabc', title:'Clase <b>', notes:['Do','Nope'], meter:4, grade:'fácil'};
const hash=music.encodeShare('import', imported);
assert.ok(hash.startsWith('v1.import.'));
assert.ok(hash.length<=1800);
const opened=music.decodeShare('#'+hash);
assert.equal(opened.ok, true);
assert.equal(opened.song.title, 'Clase b');
assert.equal(opened.song.notes.length, 1);
assert.equal(music.decodeShare('v1.import.@@@').ok, false);
assert.equal(music.encodeShare('import', {id:'nope', title:'X', notes:['Do']}), '');
const old=music.sanitizeProgress({xp:22, favourites:['ode'], userSongs:[imported]});
assert.equal(old.userSongs.length, 1);
assert.equal(old.userSongs[0].title, 'Clase b');
console.log('followup-ok');
