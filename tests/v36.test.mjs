import {createRequire} from 'module';
import assert from 'assert';
import {readFileSync} from 'fs';
const require = createRequire(import.meta.url);
const music = require('../music.js');
const Mic = require('../mic-session.js');

const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
assert.match(sw, /sonata-mvp-v\d+/);
assert.match(sw, /TIMEOUT_MS = 2500/);
assert.match(sw, /\.\/icons\/favicon\.png/);
assert.doesNotMatch(html, /src="\.\/i18n-packs\.js"/);
assert.doesNotMatch(html, /src="\.\/i18n-landing\.js"/);
const i18n = readFileSync(new URL('../i18n.js', import.meta.url), 'utf8');
const packsAt = i18n.indexOf("scriptUrl('i18n-packs.js')");
const landingAt = i18n.indexOf("scriptUrl('i18n-landing.js')");
assert.ok(packsAt > 0 && landingAt > packsAt);
assert.match(i18n, /script\.remove\(\)/);
assert.match(i18n, /packPromise=null/);
assert.match(html, /theme-color" content="#218fe0"/);
for (const file of ['./app.js', './styles.css', './i18n.js', './music.js', './mic-session.js', './manifest.webmanifest', './icons/favicon.png']) {
  assert.match(sw, new RegExp(file.replace(/[.]/g, '\\.')));
}

assert.equal(Mic.classifyError('AbortError', true), 'busy');
assert.equal(Mic.classifyError('NotReadableError', true), 'busy');
assert.equal(Mic.classifyError('NotAllowedError', true), 'denied');
assert.equal(Mic.classifyError('NotFoundError', true), 'missing');
assert.equal(Mic.classifyError('SecurityError', false), 'insecure');
assert.equal(Mic.classifyError('SecurityError', true), 'insecure');

assert.deepEqual(music.midiEvent(0xb0, 64, 80), {type:'sustain', down:true});
assert.deepEqual(music.midiEvent(0xb0, 64, 10), {type:'sustain', down:false});
assert.deepEqual(music.midiEvent(0x90, 60, 0), {type:'ignore'});
assert.deepEqual(music.midiEvent(0x90, 60, 40), {type:'note', note:60});
assert.equal(music.midiNoteName(60), 'Do');
assert.equal(music.midiNoteName(61), null);
assert.equal(music.midiNoteName(72), 'Do5');

const migrated = {...{xp: 22, favourites: ['ode']}, ...music.sanitizeProgress({xp: 22, favourites: ['ode']})};
assert.equal(migrated.xp, 22);
assert.deepEqual(migrated.favourites, ['ode']);
console.log('v36 tests ok');
