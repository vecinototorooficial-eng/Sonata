import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const music = require('../music.js');
const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');

const freeLessons = music.LESSONS.filter(lesson => lesson.unit === 1);
const premiumLessons = music.LESSONS.filter(lesson => lesson.unit > 1);
assert.equal(freeLessons.length, 5);
assert.equal(premiumLessons.length, 12);
assert.equal(premiumLessons.filter(lesson => lesson.free).length, 0);

const freeSongs = music.SONGS.filter(song => song.premium !== true);
const premiumSongs = music.SONGS.filter(song => song.premium === true);
assert.equal(music.SONGS.length, 91);
assert.equal(freeSongs.length, 20);
assert.equal(premiumSongs.length, 71);
assert.ok(freeSongs.every(song => song.grade === 'fácil' || song.id === 'ode' || song.id === 'birthday' || song.id === 's1' || song.id === 's2'));

assert.match(app, /class="home-compact"/);
assert.match(app, /class="home-hero"/);
assert.match(app, /class="home-grid"/);
assert.match(app, /Empieza tu primera lección/);
assert.match(app, /Hacer prueba de nivel \(2 min\)/);
assert.match(app, /CONTINUAR →/);
assert.match(app, /class="pro-badge">PRO/);
assert.match(app, /UNIDAD 2 · MÁS NOTAS · PREMIUM/);
assert.match(app, /UNIDAD 3 · LECTURA, RITMO Y DOS MANOS · PREMIUM/);
assert.match(app, /Seguir gratis/);
assert.match(app, /funnelDone/);
assert.match(app, /needsFunnel\(\)/);
assert.doesNotMatch(app, /Tu camino musical','Ver lecciones'/);
assert.match(css, /\.home-grid\{display:grid;grid-template-columns:1fr 1fr/);

const saved = music.sanitizeProgress({ email: 'Hola@PianoSonata.app', funnelDone: true, learnGoal: 'fun' });
assert.equal(saved.email, 'hola@pianosonata.app');
assert.equal(saved.funnelDone, true);
assert.equal(saved.learnGoal, 'fun');

console.log('home freemium tests ok');
