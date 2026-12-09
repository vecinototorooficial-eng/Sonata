import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const music = require('../music.js');

const offer = music.premiumOffer({
  currency: 'EUR',
  trialDays: 7,
  prices: { month: { amount: 799, priceId: 'price_m' }, year: { amount: 4999, priceId: 'price_y' } }
}, 'es-ES');
assert.equal(offer.merchant, 'José Valdivieso');
assert.equal(offer.savings, 48);
assert.equal(offer.currency, 'EUR');
assert.equal(offer.trialDays, 7);

const named = music.premiumOffer({
  merchantLegalName: 'Otra persona',
  currency: 'EUR',
  prices: { month: { amount: 799 }, year: { amount: 4999 } }
}, 'es');
assert.equal(named.merchant, 'Otra persona');

const norway = music.premiumOffer({
  currency: 'EUR',
  prices: { month: { amount: 799 }, year: { amount: 4999 } },
  currencyOptions: { NOK: { month: 9900, year: 59900 } }
}, 'nb-NO');
assert.equal(norway.currency, 'NOK');
assert.equal(norway.monthAmount, 9900);

const kept = music.sanitizeProgress({ xp: 22, favourites: ['ode'] });
assert.equal(kept.entitlement, null);
assert.deepEqual(kept.favourites, ['ode']);

console.log('plans-ok');
