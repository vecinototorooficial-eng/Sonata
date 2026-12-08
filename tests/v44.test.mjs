import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';

const require = createRequire(import.meta.url);
const music = require('../music.js');
assert.match(readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8'), /sonata-mvp-v\d+/);

assert.equal(music.seasonEvent('2026-12-08').id, 'winter');
assert.equal(music.seasonEvent('2026-12-08').key, '2026-12');
assert.equal(music.seasonEvent('2026-04-02').id, 'spring');
assert.equal(music.seasonEvent('2026-07-01').name, 'Cofre de verano');
assert.equal(music.seasonEvent('2026-10-31').id, 'autumn');
assert.equal(music.seasonEvent('nope').key, '');

const reward = music.seasonReward('winter', ()=>0);
assert.equal(reward.xp, 10);
assert.equal(reward.coins, 12);
const high = music.seasonReward('summer', ()=>0.99);
assert.equal(high.xp, 20);
assert.equal(high.coins, 24);

const old = music.sanitizeProgress({xp:22, favourites:['ode'], songScores:{ode:1}});
assert.deepEqual(old.favourites, ['ode']);
assert.equal(old.freezeTokens, 0);
assert.equal(old.eventChestMonth, '');
assert.equal(old.streakFreeze, true);
const bought = music.sanitizeProgress({freezeTokens:9, eventChestMonth:'2026-13', xp:4});
assert.equal(bought.freezeTokens, 5);
assert.equal(bought.eventChestMonth, '');
assert.equal(music.sanitizeProgress({freezeTokens:2, eventChestMonth:'2026-12'}).eventChestMonth, '2026-12');
console.log('v44-ok');
