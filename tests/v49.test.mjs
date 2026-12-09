import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const app=readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const sw=readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
const css=readFileSync(new URL('../styles.css', import.meta.url), 'utf8');

assert.match(sw, /sonata-mvp-v\d+/);
assert.doesNotMatch(app, /ensurePitch\(\)\.catch/);
assert.match(app, /function adoptProfile\(id, options\)\{\n    coachIntent='';/);
assert.match(app, /name!==next\.name\)\{[\s\S]{0,320}paintHands\(\)/);
assert.match(app, /function focusOpenDialog\(\)/);
assert.match(css, /lesson-controls \.btn\{font-size:9px;padding:8px 10px;min-height:44px\}/);
assert.match(app, /osc\.stop\(t\+\.45\)/);

console.log('v49-ok');
