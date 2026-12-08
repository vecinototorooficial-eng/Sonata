import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';

const require = createRequire(import.meta.url);
const music = require('../music.js');
assert.match(readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8'), /sonata-mvp-v\d+/);

assert.equal(music.coachDrill({}).id, 'scale');
assert.equal(music.coachDrill({}).minutes, 5);
const notes = music.coachDrill({missedNotes:{Do:5, Fa:1, Nope:9}});
assert.equal(notes.id, 'notes');
assert.deepEqual(notes.notes, ['Do']);
const hands = music.coachDrill({sessionHistory:[{id:'hands', accuracy:40},{id:'rhythm', accuracy:40}]});
assert.equal(hands.id, 'hands');
const rhythm = music.coachDrill({sessionHistory:[{id:'rhythm', accuracy:50},{id:'song', accuracy:20}]});
assert.equal(rhythm.id, 'rhythm');
const sight = music.coachDrill({sessionHistory:[{id:'sight', accuracy:55}]});
assert.equal(sight.id, 'sight');
const steady = music.coachDrill({sessionHistory:[{id:'hands', accuracy:90},{id:'rhythm', accuracy:88}]});
assert.equal(steady.id, 'scale');
const old = music.sanitizeProgress({xp:22, favourites:['ode'], sessionSteps:['warm','nope','coach']});
assert.deepEqual(old.favourites, ['ode']);
assert.deepEqual(old.sessionSteps, ['warm','coach']);
console.log('v48-ok');
