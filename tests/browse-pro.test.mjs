import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const music = require('../music.js');
const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const i18n = readFileSync(new URL('../i18n.js', import.meta.url), 'utf8');
const packs = readFileSync(new URL('../i18n-packs.js', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');

// Free users can open every Premium category and sub-view: navigation no longer opens the offer.
assert.doesNotMatch(app, /PREMIUM_ROUTES\[next\]/);
assert.doesNotMatch(app, /if\(PREMIUM_ROUTES/);
for (const view of ['courses', 'course', 'technique', 'gym', 'rhythm', 'hands', 'listen', 'musicianship', 'create', 'improv', 'composer']) {
  assert.match(app, new RegExp(`[{,]\\s*${view}:(${view}Page|\\w+)`), `${view} view exists`);
}

// Home category cards still show the PRO badge for free users.
assert.match(app, /const locked=!premiumAccess\(\);\s*return `<button class="home-tile"[\s\S]*?pro-badge">PRO/);

// Starting or using a Premium activity still requires Premium.
const gate = /if\((!premiumAccess\(\)\)\{openPremiumFlow\(\);return;\}|requirePremium\(\)\) return;)/;
for (const fn of ['startGym', 'startSight', 'startRhythmRound', 'startHands', 'startImprov', 'startEar', 'openTheory', 'startComposerPlayback', 'startComposerRecord', 'playImprovTake']) {
  const start = app.indexOf(`function ${fn}(`);
  assert.ok(start >= 0, `${fn} exists`);
  const body = app.slice(start, start + 400);
  assert.match(body, gate, `${fn} is gated by Premium`);
}
assert.match(app, /const requirePremium = \(\) => \{ if\(premiumAccess\(\)\) return false; openPremiumFlow\(\); return true; \};/);
for (const sel of ['#composerNew', '#composerExport', '#composerShare', '#composerDelete', '#improvRecord', '[data-composer-drop]']) {
  const at = app.indexOf(`closest('${sel}')`);
  assert.ok(at >= 0, `${sel} handler exists`);
  assert.match(app.slice(at, at + 160), /if\(requirePremium\(\)\)\s*return;/, `${sel} is gated by Premium`);
}
for (const id of ['composerTitle', 'composerBars', 'composerQuantize', 'composerBpm']) {
  const at = app.indexOf(`e.target.id==='${id}'`);
  assert.ok(at >= 0, `${id} handler exists`);
  assert.match(app.slice(at, at + 200), /requirePremium\(\)/, `${id} edits are gated by Premium`);
}

// Browsing stays possible: opening a course and switching hub tabs are not gated.
assert.match(app, /const courseBtn=e\.target\.closest\('\[data-course\]'\);if\(courseBtn\)\{openCourseId=courseBtn\.dataset\.course;navigate\('course'\);return\}/);
assert.match(app, /const hubTab=e\.target\.closest\('\[data-hub-tab\]'\);/);

// PRO indicators inside Premium views.
assert.match(app, /proNotice\(\)/);
assert.match(app, /pro-tag">PRO/);

// Free tier stays free: Unit 1 lessons and 20 starter songs.
assert.equal(music.LESSONS.filter(l => l.unit === 1).length, 5);
assert.equal(music.SONGS.filter(s => s.premium !== true).length, 20);
assert.match(app, /const isLocked = lesson => lesson\.unit>1 && !lesson\.free && !premiumAccess\(\);/);

// Home "Unidad X · Y de Z" is split so every language can translate it.
assert.match(app, /<p><span>Unidad<\/span> <span>\$\{lesson\.unit\}<\/span> · <span>\$\{done\} de \$\{unitLessons\.length\}<\/span><\/p>/);
assert.match(i18n, /\[\/\^Unidad\$\/, \{en:'Unit', pt:'Unidade', fr:'Unité', it:'Unità', de:'Einheit'\}\]/);
assert.match(i18n, /"Puedes ver todo lo que incluye\. Para empezar a practicar necesitas Sonata Premium\.": "You can look through everything it includes\./);
for (const lang of ['pt', 'fr', 'it', 'de']) assert.ok(packs.includes('Puedes ver todo lo que incluye. Para empezar a practicar necesitas Sonata Premium.'), `${lang} pack`);

assert.match(sw, /sonata-mvp-v75/);
console.log('browse pro tests ok');
