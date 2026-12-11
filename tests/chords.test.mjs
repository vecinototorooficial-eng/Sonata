import assert from 'assert';
import { readFileSync } from 'fs';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const music = require('../music.js');
const major = readFileSync(new URL('../guides/chords/c-major.html', import.meta.url), 'utf8');
const minor = readFileSync(new URL('../guides/chords/a-minor.html', import.meta.url), 'utf8');
const sharp = readFileSync(new URL('../guides/chords/c-sharp-major.html', import.meta.url), 'utf8');
const es = readFileSync(new URL('../es/guias/acordes/do-mayor.html', import.meta.url), 'utf8');
const map = readFileSync(new URL('../sitemap.xml', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');

assert.match(major, /data-notes="60,64,67"/);
assert.match(major, /data-fingers="1,3,5"/);
assert.match(major, /href="\/app\.html\?chord=c-major"/);
assert.match(major, /rel="canonical"/);
assert.match(major, /hreflang="es"/);
assert.match(minor, /data-notes="69,72,76"/);
assert.match(sharp, /tecla negra|black key/i);
assert.match(es, /hreflang="en" href="https:\/\/pianosonata\.app\/guides\/chords\/c-major\.html"/);
assert.match(es, /Practicar en Sonata/);
assert.match(map, /https:\/\/pianosonata\.app\/guides\/chords\/b-minor\.html/);
assert.match(map, /https:\/\/pianosonata\.app\/es\/guias\/acordes\/si-menor\.html/);
assert.equal((map.match(/<loc>/g) || []).length > 50, true);
assert.match(sw, /sonata-mvp-v68/);
assert.doesNotMatch(sw, /chords\/c-major/);

assert.deepEqual(music.chordDrill('c-major'), { playable: true, title: 'Acorde de Do mayor', notes: ['Do', 'Mi', 'Sol'] });
assert.deepEqual(music.chordDrill('a-minor').notes, ['La', 'Do5', 'Mi5']);
assert.equal(music.chordDrill('c-sharp-major').playable, false);
assert.equal(music.chordDrill('nope'), null);

console.log('chord tests ok');
