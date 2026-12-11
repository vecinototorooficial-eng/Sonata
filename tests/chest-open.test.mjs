import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');

assert.match(app, /function showChestPrize/);
assert.match(app, /function showDailyPrize/);
assert.match(app, /showChestPrize\(\{/);
assert.match(app, /aria-modal="true"/);
assert.match(app, /id="dismissPrize"/);
assert.match(app, /claimSeasonChest/);
assert.match(app, /prefers-reduced-motion: reduce/);
assert.match(css, /chest-wobble/);
assert.match(css, /chest-confetti/);
assert.match(css, /prefers-reduced-motion: reduce/);
assert.match(app, /playChestFanfare/);

console.log('chest open tests ok');
