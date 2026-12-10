import assert from 'assert';
import { readFileSync } from 'fs';

const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
const hub = readFileSync(new URL('../guides/index.html', import.meta.url), 'utf8');
const chords = readFileSync(new URL('../guides/piano-chords.html', import.meta.url), 'utf8');
const es = readFileSync(new URL('../es/guias/acordes-de-piano.html', import.meta.url), 'utf8');
const map = readFileSync(new URL('../sitemap.xml', import.meta.url), 'utf8');
const home = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

assert.match(sw, /sonata-mvp-v\d+/);
assert.match(sw, /\/guides/);
assert.match(sw, /\/guias/);
assert.doesNotMatch(sw, /guides\/piano-chords\.html/);
assert.match(hub, /rel="canonical" href="https:\/\/pianosonata\.app\/guides\/"/);
assert.match(hub, /hreflang="es" href="https:\/\/pianosonata\.app\/es\/guias\/"/);
assert.match(chords, /property="og:title"/);
assert.match(chords, /4 semitones/);
assert.match(es, /hreflang="en" href="https:\/\/pianosonata\.app\/guides\/piano-chords\.html"/);
assert.match(es, /lang="es"/);
assert.match(map, /https:\/\/pianosonata\.app\/guides\/first-steps\.html/);
assert.match(map, /https:\/\/pianosonata\.app\/es\/guias\/primeros-pasos\.html/);
assert.match(home, /data-guides/);

console.log('guides tests ok');
