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

assert.match(app, /showChestPrize\(\{\s*aria:'Cofre del día'/);
assert.match(app, /aria:'Recompensa'/);
assert.match(app, /aria:'Cofre de temporada'/);
assert.match(app, /state\.quietFx\) return/);
assert.match(app, /chestFxTimer=setTimeout\([\s\S]*?350\)/);
assert.match(app, /function dismissPrize\(\)\{\s*clearTimeout\(chestFxTimer\)/);
assert.match(app, /if\(dismiss\) dismiss\.focus\(\)/);
assert.match(app, /if\(e\.key==='Escape'\)\{dismissPrize\(\);return\}/);
assert.match(css, /\.chest-glow\{[^}]*radial-gradient/);
assert.match(css, /\.chest-prize\.is-open \.chest-box\{animation:chest-lift/);
assert.match(css, /prefers-reduced-motion: reduce\)\{[\s\S]*?\.chest-bit\{animation:none/);

console.log('chest open tests ok');
