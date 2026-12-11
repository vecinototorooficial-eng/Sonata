import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');

// Rotation is a recommendation only: never lock the orientation or force fullscreen.
assert.doesNotMatch(app, /orientation\.lock\s*\(/);
assert.doesNotMatch(app, /requestFullscreen\s*\(/);
assert.doesNotMatch(app, /askLandscape/);

// Defensive recovery from any previously locked state.
assert.match(app, /function unlockOrientation/);
assert.match(app, /screen\.orientation\.unlock\(\)/);
assert.match(app, /document\.exitFullscreen/);
assert.match(app, /if\(!practicing\) unlockOrientation\(\)/);

// Overlay reacts to every rotation signal and never traps the user.
assert.match(app, /addEventListener\('resize', syncOrientation\)/);
assert.match(app, /addEventListener\('orientationchange', syncOrientation\)/);
assert.match(app, /screen\.orientation\.addEventListener\('change', syncOrientation\)/);
assert.match(app, /id="rotateStay"[^>]*>Seguir en vertical/);
assert.match(app, /function skipRotate/);
assert.match(app, /e\.key==='Escape'&&rotateBox&&!rotateBox\.hidden/);
assert.match(app, /if\(!portrait\|\|!practicing\) portraitSkip=false/);
assert.match(app, /const hold=portrait&&practicing&&!portraitSkip/);
assert.match(app, /else if\(!hold&&portraitHold\)\{portraitHold=false;releaseClocks\(\);\}/);
assert.match(app, /role','dialog'/);
assert.match(css, /\.rotate-stay/);
assert.match(css, /\.rotate-overlay\[hidden\]\{display:none\}/);

console.log('orientation tests ok');
