import {createRequire} from 'module';
import assert from 'assert';
import fs from 'fs';
import vm from 'vm';
const require = createRequire(import.meta.url);
const music = require('../music.js');

const v26 = {xp:48, coins:20, favourites:['ode'], songScores:{twinkle:2}, completed:{l1:{stars:2}}, backing:true, duet:false, musicianship:{highlow:2, theory:['values']}};
const wrapped = music.attachProfiles(v26);
assert.equal(wrapped.activeProfile, 'p1');
assert.equal(wrapped.roster[0].name, 'Perfil 1');
assert.equal(wrapped.library.p1.xp, 48);
assert.equal(wrapped.library.p1.coins, 20);
assert.deepEqual(wrapped.library.p1.favourites, ['ode']);
assert.equal(wrapped.library.p1.songScores.twinkle, 2);
const clean = music.sanitizeProgress(wrapped.library.p1);
assert.equal(clean.noteNames, 'solfege');
assert.equal(clean.noteNamesChosen, false);
assert.equal(clean.backing, true);
assert.equal(music.sanitizeProgress({noteNames:'letter', noteNamesChosen:true}).noteNames, 'letter');
const again = music.attachProfiles({activeProfile:'p1', roster:wrapped.roster, library:wrapped.library});
assert.equal(again.library.p1.xp, 48);
assert.ok(music.PROFILE_AVATARS.includes('🎹'));

const sandbox = {window:{}};
vm.runInNewContext(fs.readFileSync(new URL('../i18n-packs.js', import.meta.url), 'utf8'), sandbox);
for (const lang of ['pt','fr','it','de']) {
  assert.equal(sandbox.window.SONATA_PACKS[lang]['Informe familiar'] !== 'Informe familiar', true);
  assert.ok(sandbox.window.SONATA_PACKS[lang]['AÑADIR PERFIL']);
}
console.log('v27 tests ok');
