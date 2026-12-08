import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';

const require = createRequire(import.meta.url);
const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
assert.match(readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8'), /sonata-mvp-v\d+/);
assert.match(css, /min-width:960px\) and \(min-height:640px\)/);
assert.match(css, /\.stage-keys\{grid-column:2/);
assert.match(app, /class="stage-keys"/);
const music = require('../music.js');
const old = music.sanitizeProgress({xp:22, favourites:['ode']});
assert.deepEqual(old.favourites, ['ode']);
assert.equal(old.handsLevel, 1);
console.log('v47-ok');
