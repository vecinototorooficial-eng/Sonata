import {createRequire} from 'module';
import assert from 'assert';
const require = createRequire(import.meta.url);
const music = require('../music.js');

const notes=[{right:['Do'],left:[],dur:'q',rest:false},{right:['Re'],left:[],dur:'q',rest:false}];
const overlay=music.takeOverlay(notes, [{note:'Do',t:0,ok:true},{note:'Mi',t:400,ok:false}]);
assert.equal(overlay.matched, 1);
assert.equal(overlay.expected, 2);
assert.equal(overlay.rows[1].played, 'Mi');
const clean=music.sanitizeProgress({xp:48, favourites:['ode'], songScores:{twinkle:2}, takes:{twinkle:[{id:'t1', bpm:90, events:[{note:'Do', t:10, ok:true},{note:'Nope', t:1}]}]}});
assert.equal(clean.takes.twinkle[0].events.length, 1);
assert.equal(clean.takes.twinkle[0].bpm, 90);
const migrated={xp:48, favourites:['ode'], songScores:{twinkle:2}, ...music.sanitizeProgress({xp:48, favourites:['ode'], songScores:{twinkle:2}})};
assert.deepEqual(migrated.takes, {});
assert.equal(migrated.xp, 48);
assert.deepEqual(migrated.favourites, ['ode']);
console.log('v29 tests ok');
