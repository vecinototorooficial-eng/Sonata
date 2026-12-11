import {createRequire} from 'module';
import assert from 'assert';

const require = createRequire(import.meta.url);
const music = require('../music.js');

assert.equal(music.placementStart('beginner'), 'l1');
assert.equal(music.placementStart('reading'), 'l9');
assert.equal(music.placementStart('rhythm'), 'l10');
assert.equal(music.placementStart('confident'), 'l11');

const lessons = music.LESSONS;
const byId = id => lessons.find(lesson => lesson.id === id);
const confident = {placement:{level:'confident', at:'2026-12-10'}, completed:{}};
assert.equal(music.lessonOpen(byId('l11'), lessons, confident), true);
assert.equal(music.lessonOpen(byId('l1'), lessons, confident), true);
assert.equal(music.lessonOpen(byId('l12'), lessons, confident), false);
assert.equal(music.placedBefore('l8', lessons, confident), true);
assert.equal(music.placedBefore('l11', lessons, confident), false);

const fresh = {completed:{}};
assert.equal(music.lessonOpen(byId('l1'), lessons, fresh), true);
assert.equal(music.lessonOpen(byId('l11'), lessons, fresh), false);
assert.equal(music.lessonOpen(byId('l9'), lessons, {placement:{level:'reading'}, completed:{}}), true);
assert.equal(music.lessonOpen(byId('l10'), lessons, {placement:{level:'rhythm'}, completed:{}}), true);

const confidentIndex = lessons.findIndex(lesson => lesson.id === 'l11');
const afterGate = lessons.findIndex(lesson => lesson.id === 'l12');
assert.equal(music.nextPlanIndex(lessons, confident, false), confidentIndex);
assert.equal(music.nextPlanIndex(lessons, {placement:{level:'confident'}, completed:{l11:{stars:1}}}, false), confidentIndex);
assert.equal(music.nextPlanIndex(lessons, {placement:{level:'confident'}, completed:{l11:{stars:1}}}, true), afterGate);
assert.notEqual(music.nextPlanIndex(lessons, {completed:{l1:{stars:3}}}, false), 0);
const allDone = {completed:{}};
lessons.forEach(lesson => { allDone.completed[lesson.id] = {stars:3}; });
assert.equal(music.nextPlanIndex(lessons, allDone, false), 4);
assert.equal(music.nextPlanIndex(lessons, allDone, true), lessons.length - 1);

console.log('placement start tests ok');
