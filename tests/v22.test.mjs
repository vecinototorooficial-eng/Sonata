import {createRequire} from 'module';
import assert from 'assert';
const require = createRequire(import.meta.url);
const music = require('../music.js');

const notes=[{dur:'q'},{dur:'q'},{dur:'h'}];
const windowed=music.upcomingWindow(notes, 0, 0, -1, -1, 2);
assert.deepEqual(windowed.map(item=>item.index), [0,1]);
assert.equal(windowed[0].current, true);
assert.equal(windowed[1].beat, 1);
assert.equal(music.upcomingWindow(notes, 0, 0, -1, -1, 3)[2].dur, 2);

const looped=music.upcomingWindow(notes, 2, 2, 0, 3, 4);
assert.equal(looped[0].index, 2);
assert.equal(looped[1].index, 0);
assert.equal(looped[1].beat, 4);

const saved=music.sanitizeProgress({xp:3, songViews:{twinkle:'fall', ode:'staff', '../x':'fall', bad:'piano'}});
assert.deepEqual(saved.songViews, {twinkle:'fall', ode:'staff'});
assert.equal({xp:3, ...saved}.xp, 3);
console.log('v22 tests ok');
