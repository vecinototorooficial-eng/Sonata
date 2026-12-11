import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';

const require = createRequire(import.meta.url);
const music = require('../music.js');
const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');

assert.match(sw, /sonata-mvp-v\d+/);
assert.equal(music.validateCatalog().length, 0);
assert.equal(music.songHand({notes: music.LESSONS.find(item => item.id === 'l1').notes}), 'right');
assert.equal(music.songHand({notes: music.LESSONS.find(item => item.id === 'l13').notes, fixedHand: 'left'}), 'left');
assert.equal(music.songHand({notes: music.LESSONS.find(item => item.id === 'l14').notes, fixedHand: 'both'}), 'both');

const gPos = music.placementFrame(['Sol','La','Si','Do5','Re5'], 'right', 'Sol');
assert.equal(gPos.right[0].name, 'Sol');
assert.equal(gPos.right[0].finger, 1);
assert.equal(gPos.first, 'Sol');
const cPos = music.placementFrame(['Do','Re','Mi','Fa','Sol'], 'right', 'Sol');
assert.equal(cPos.right[0].name, 'Do');
assert.equal(cPos.first, 'Sol');
const l14notes = music.normalizeScore(music.LESSONS.find(item => item.id === 'l14').notes);
const solChord = l14notes[l14notes.length - 1];
const moved = music.placementFrame(l14notes, 'both', solChord.right[0], {right: solChord.right[0], left: solChord.left[0]});
assert.equal(moved.right[0].name, 'Sol');
assert.equal(moved.right[0].finger, 1);
assert.equal(moved.left[moved.left.length - 1].name, 'Sol3');
assert.equal(moved.left[moved.left.length - 1].finger, 1);
const opening = music.placementFrame(l14notes, 'both', 'Do', {right: 'Do', left: 'Do3'});
assert.equal(opening.right[0].name, 'Do');
assert.equal(opening.right[0].finger, 1);
const right = music.placementFrame(['Do', 'Re', 'Mi'], 'right');
assert.equal(right.hands, 'right');
assert.equal(right.first, 'Do');
assert.ok(right.right.some(item => item.name === 'Do' && item.finger === 1));
assert.equal(right.left, null);
assert.ok(right.keys.includes('Do'));

const left = music.placementFrame(music.LESSONS.find(item => item.id === 'l13').notes, 'left');
assert.equal(left.hands, 'left');
assert.ok(left.left.some(item => item.finger === 1));
assert.equal(left.right, null);

const lessons = music.LESSONS;
const l6 = lessons.find(item => item.id === 'l6');
assert.equal(music.lessonOpen(l6, lessons, {completed: {l5: {stars: 1}}}), false);
assert.equal(music.lessonOpen(l6, lessons, {completed: {l5: {stars: 2}}}), true);
assert.equal(music.lessonOpen(l6, lessons, {completed: {l5: {stars: 1}, l9: {stars: 3}}}), true);
const l9 = lessons.find(item => item.id === 'l9');
assert.equal(music.lessonOpen(l9, lessons, {completed: {l9: {stars: 2}}}), true);
assert.equal(music.lessonOpen(lessons[0], lessons, {completed: {}}), true);

const fresh = music.sanitizeProgress({xp: 4, hand: 'both', handPosSkip: ['l9']});
assert.equal(fresh.xp, undefined);
assert.deepEqual(fresh.handPosSkip, ['l9']);
assert.doesNotMatch(app, /data-hand="both"/);
assert.match(app, /id="startPiece"/);
assert.match(app, /Gira el móvil/);
assert.doesNotMatch(app, /orientation\.lock/);
assert.doesNotMatch(app, /skipHandPos|No volver a mostrar/);
assert.match(app, /Never interrupt a song in progress/);

console.log('v50-ok');
