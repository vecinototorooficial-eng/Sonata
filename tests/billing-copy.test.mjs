import {createRequire} from 'module';
import assert from 'assert';

const require = createRequire(import.meta.url);
const music = require('../music.js');

const cfg = {payments:true, trialDays:7, prices:{month:{amount:799}, year:{amount:4999}}};
const facts = music.billingFacts(cfg, new Date(2026, 11, 10));
assert.equal(facts.month, '7,99 €');
assert.equal(facts.year, '49,99 €');
assert.equal(facts.trialEnd, '2026-12-17');
assert.match(facts.summary, /7,99 € al mes o 49,99 € al año/);
assert.match(facts.summary, /termina el 2026-12-17/);
assert.match(facts.cancel, /un solo toque/);
assert.match(facts.cancel, /2026-12-17/);
assert.equal(music.billingFacts({payments:false}, new Date(2026, 11, 10)), null);

console.log('billing copy tests ok');
