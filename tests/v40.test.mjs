import {createRequire} from 'module';
import assert from 'assert';
import {readFileSync} from 'fs';
const require = createRequire(import.meta.url);
const music = require('../music.js');
assert.match(readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8'), /sonata-mvp-v40/);

const notes = music.cosmeticSet(['ink', 'nope', 'ink'], 'ink', ['round', 'ink', 'goldnote'], 'round');
assert.deepEqual(notes.owned, ['round', 'ink']);
assert.equal(notes.equipped, 'ink');
const fallback = music.cosmeticSet(['goldnote'], 'missing', ['round', 'ink', 'goldnote'], 'round');
assert.equal(fallback.equipped, 'round');
assert.ok(fallback.owned.includes('goldnote'));
const fresh = music.cosmeticSet(undefined, undefined, ['confetti', 'stars'], 'confetti');
assert.deepEqual(fresh.owned, ['confetti']);
assert.equal(fresh.equipped, 'confetti');

const migrated = {...{xp: 9, favourites: ['ode'], coins: 40}, ...music.sanitizeProgress({xp: 9, favourites: ['ode'], coins: 40})};
assert.equal(migrated.xp, 9);
assert.equal(migrated.coins, 40);
assert.deepEqual(migrated.favourites, ['ode']);
console.log('v40 tests ok');
