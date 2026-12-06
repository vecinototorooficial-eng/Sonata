import {createRequire} from 'module';
import assert from 'assert';

const require = createRequire(import.meta.url);
const music = require('../music.js');

const errors = music.validateCatalog();
assert.deepEqual(errors, [], errors.join('; '));
assert.ok(music.SONGS.length >= 15);
assert.ok(music.LESSONS.some(lesson => lesson.id === 'l15'));

const ode = music.normalizeScore(music.SONGS.find(song => song.id === 'ode').notes);
assert.deepEqual(ode.slice(0, 4).map(step => step.right[0]), ['Mi', 'Mi', 'Fa', 'Sol']);
assert.equal(ode[14].dur, 'h');

const twinkle = music.normalizeScore(music.SONGS.find(song => song.id === 'twinkle').notes);
assert.equal(twinkle[6].dur, 'h');
assert.equal(twinkle[6].right[0], 'Sol');

assert.equal(music.judgeTiming(0), 'on');
assert.equal(music.judgeTiming(0.2), 'on');
assert.equal(music.judgeTiming(-0.3), 'early');
assert.equal(music.judgeTiming(0.4), 'late');

assert.equal(music.claimDecision({lastDate:'2026-12-07', today:'2026-12-06', gate:false, practiced:false}).ok, false);
assert.equal(music.claimDecision({lastDate:'2026-12-06', today:'2026-12-06', gate:false, practiced:true}).reason, 'claimed');
assert.equal(music.claimDecision({lastDate:'2026-12-05', today:'2026-12-06', gate:true, practiced:false}).reason, 'practice');
assert.equal(music.claimDecision({lastDate:'2026-12-05', today:'2026-12-06', gate:true, practiced:true, streak:2}).streak, 3);
assert.equal(music.claimDecision({lastDate:'2026-12-01', today:'2026-12-06', gate:false, practiced:true, streak:6}).streak, 1);

const reward = music.rollChestReward(7, () => 0);
assert.equal(reward.tier, 'gold');
assert.equal(reward.xp, 28);
assert.equal(music.chestTier(1), 'bronze');
assert.equal(music.chestTier(3), 'silver');

const migrated = music.sanitizeProgress({xp:42, coins:7, completed:{l1:{stars:3}}});
assert.equal(migrated.bpm, 80);
assert.equal(migrated.dailyGoal, 10);
assert.deepEqual(migrated.practiceLog, {});
assert.equal(migrated.dailyChestDate, '');
const old = {xp:42, completed:{l1:{stars:2}}, micChoice:'granted'};
const merged = {...old, ...migrated};
assert.equal(merged.xp, 42);
assert.equal(merged.completed.l1.stars, 2);
assert.equal(merged.micChoice, 'granted');

const dotted = music.drawCurrent({right:['Si'], left:[], dur:'t', rest:false, chord:''});
assert.match(dotted, /<circle /);
assert.equal(music.SONGS.find(song => song.id === 'minuet').pickup, 1);
const grand = music.drawCurrent({right:['Do','Mi','Sol'], left:['Do3'], dur:'h', rest:false, chord:'Do'});
assert.match(grand, /Pentagrama grande|grand/);
assert.match(grand, /𝄢/);
assert.match(grand, /𝄞/);

console.log('v19 tests ok');
