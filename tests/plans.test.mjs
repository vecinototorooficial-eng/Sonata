import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const music = require('../music.js');

const offer = music.premiumOffer({
  currency: 'EUR',
  trialDays: 7,
  prices: { month: { amount: 799, priceId: 'price_m' }, year: { amount: 4999, priceId: 'price_y' } }
}, 'es-ES');
assert.equal(offer.merchant, 'Sonata');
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
const openEnded = music.sanitizeProgress({ entitlement: { status: 'active' } });
assert.equal(openEnded.entitlement.until, 0);
assert.deepEqual(kept.favourites, ['ode']);

const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const createSub = readFileSync(new URL('../supabase/functions/create-subscription/index.ts', import.meta.url), 'utf8');
const webhook = readFileSync(new URL('../supabase/functions/stripe-webhook/index.ts', import.meta.url), 'utf8');
const reminders = readFileSync(new URL('../supabase/functions/send-trial-reminders/index.ts', import.meta.url), 'utf8');
const config = readFileSync(new URL('../supabase/config.toml', import.meta.url), 'utf8');
assert.match(app, /ent\.until<=Date\.now\(\)/);
assert.match(app, /rest\/v1\/entitlements/);
assert.match(createSub, /STRIPE_PRICE_MONTH/);
assert.match(createSub, /STRIPE_PRICE_YEAR/);
assert.match(createSub, /allowed\.has\(priceId\)/);
assert.match(createSub, /trial_end/);
assert.match(createSub, /awaitingCard/);
assert.match(createSub, /priceOf\(current\) === priceId/);
assert.match(createSub, /settledOther/);
assert.match(createSub, /abandoned\(item\)/);
assert.match(webhook, /default_payment_method/);
assert.match(webhook, /items\?\.data/);
assert.match(app, /row\.status==='incomplete'/);
assert.match(webhook, /current_period_end/);
assert.match(reminders, /CRON_SECRET/);
assert.doesNotMatch(reminders, /decodeJwtPayload/);
assert.match(config, /\[functions\.stripe-webhook\][\s\S]*verify_jwt = false/);
assert.match(config, /\[functions\.send-trial-reminders\][\s\S]*verify_jwt = false/);

const publicConfig = readFileSync(new URL('../config.js', import.meta.url), 'utf8');
assert.match(publicConfig, /accounts:\s*true/);
assert.match(publicConfig, /payments:\s*true/);
assert.match(publicConfig, /hello@pianosonata\.app/);
assert.match(publicConfig, /merchantLegalName:\s*'Sonata'/);
assert.doesNotMatch(publicConfig, /José Valdivieso/);
assert.match(publicConfig, /price_1UlRbC4roxdgnx6W0BD5dpB5/);
assert.match(publicConfig, /price_1UlRbE4roxdgnx6W1ditH4q2/);
assert.match(publicConfig, /pk_live_/);
assert.doesNotMatch(publicConfig, /sk_live_|sk_test_|service_role/);
assert.match(app, /auth\/v1\/otp/);
assert.match(reminders, /hello@pianosonata\.app/);
assert.match(reminders, /https:\/\/pianosonata\.app\/app\.html/);
assert.doesNotMatch(reminders, /Nyserra|contacto@ejemplo/);
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');
assert.match(sw, /sonata-mvp-v76/);
assert.match(sw, /\.\/icons\/apple-touch-icon\.png/);
assert.match(sw, /\.\/icons\/logo-horizontal\.png/);
assert.match(sw, /\.\/og\.png/);
assert.match(sw, /\.\/config\.js/);

console.log('plans-ok');
