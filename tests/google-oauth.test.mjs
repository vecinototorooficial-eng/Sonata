import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const OAuth = require('../oauth.js');
const read = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const SUPA = 'https://wltwdahpfjqkelsfpaee.supabase.co';

// ---------- Redirect + authorize URL ----------
assert.equal(OAuth.redirectUrl({ origin: 'https://pianosonata.app', pathname: '/app.html' }), 'https://pianosonata.app/app.html');
assert.equal(OAuth.redirectUrl({ origin: 'https://pianosonata.app', pathname: '/' }), 'https://pianosonata.app/app.html');
assert.equal(OAuth.redirectUrl({ origin: 'https://pianosonata.app', pathname: '/index.html' }), 'https://pianosonata.app/app.html');
assert.equal(OAuth.redirectUrl({ origin: 'http://localhost:8080', pathname: '/app.html' }), 'http://localhost:8080/app.html');
const url = OAuth.authorizeUrl(SUPA + '/', 'https://pianosonata.app/app.html');
assert.equal(url, `${SUPA}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent('https://pianosonata.app/app.html')}`);
const parsed = new URL(url);
assert.equal(parsed.searchParams.get('provider'), 'google');
assert.equal(parsed.searchParams.get('redirect_to'), 'https://pianosonata.app/app.html');
assert.equal(OAuth.authorizeUrl('https://evil.example.com', 'https://pianosonata.app/'), '');
assert.equal(OAuth.authorizeUrl('', 'https://pianosonata.app/'), '');

// ---------- Token hash parsing ----------
const now = Date.UTC(2026, 11, 11, 18, 0, 0);
const ok = OAuth.parseAuthReturn('#access_token=aaa.bbb.ccc&expires_at=1797000000&expires_in=3600&provider_token=ya29&refresh_token=rrr&token_type=bearer&type=recovery', '', now);
assert.equal(ok.type, 'session');
assert.deepEqual(ok.session, { access_token: 'aaa.bbb.ccc', refresh_token: 'rrr', expires_in: 3600, expires_at: 1797000000, token_type: 'bearer' });
assert.ok(!('provider_token' in ok.session), 'Google provider token is never stored');
const noAt = OAuth.parseAuthReturn('access_token=x&refresh_token=y&expires_in=1800', '', now);
assert.equal(noAt.session.expires_at, Math.floor(now / 1000) + 1800);
assert.equal(OAuth.parseAuthReturn('#access_token=x', '', now).session.expires_in, 3600);
assert.equal(OAuth.parseAuthReturn('', '', now), null);
assert.equal(OAuth.parseAuthReturn('#v1.song.abc', '?redirect_status=succeeded', now), null);
assert.equal(OAuth.hasAuthReturn('#access_token=x', ''), true);
assert.equal(OAuth.hasAuthReturn('#v1.lesson.x', ''), false);

// ---------- Error parsing ----------
const denied = OAuth.parseAuthReturn('', '?error=access_denied&error_code=user_cancelled&error_description=The+user+denied+%3Cb%3E', now);
assert.deepEqual(denied, { type: 'error', error: 'access_denied', code: 'user_cancelled', description: 'The user denied b' });
const hashErr = OAuth.parseAuthReturn('#error=server_error&error_description=Unable+to+exchange+external+code', '', now);
assert.equal(hashErr.type, 'error');
assert.equal(hashErr.error, 'server_error');
assert.equal(OAuth.parseAuthReturn('#error_description=Only', '', now).error, 'server_error');
assert.equal(OAuth.errorMessage(denied, true), 'Cancelaste el inicio de sesión con Google.');
assert.equal(OAuth.errorMessage(hashErr, true), 'No se pudo iniciar sesión con Google. Inténtalo de nuevo.');
assert.equal(OAuth.errorMessage(OAuth.parseAuthReturn('#error=access_denied&error_code=otp_expired', ''), false), 'El enlace de acceso no es válido o ha caducado. Pide uno nuevo.');
assert.equal(OAuth.errorMessage(ok, true), '');

// ---------- URL sanitization ----------
assert.equal(OAuth.sanitizedUrl('/app.html', ''), '/app.html');
assert.equal(OAuth.sanitizedUrl('/app.html', '?error=access_denied&error_code=x&error_description=y'), '/app.html');
assert.equal(OAuth.sanitizedUrl('/app.html', '?app=1&error=access_denied&error_description=y'), '/app.html?app=1');
assert.equal(OAuth.sanitizedUrl('/app.html', '?access_token=leak&refresh_token=leak&lang=de'), '/app.html?lang=de');
for (const out of [OAuth.sanitizedUrl('/app.html', '?app=1&access_token=a'), OAuth.sanitizedUrl('/', '?error=x')]) {
  assert.doesNotMatch(out, /#|access_token|refresh_token|error/);
}

// ---------- Wiring in app.js / pages / worker ----------
const app = read('app.js');
const cap = app.slice(app.indexOf('function captureAuthHash('), app.indexOf('async function loadAuthUser('));
assert.ok(cap.indexOf('history.replaceState(') > 0 && cap.indexOf('history.replaceState(') < cap.indexOf('localStorage.setItem(key'), 'tokens leave the URL before anything else');
assert.match(cap, /localStorage\.setItem\(CLAIM_KEY,'1'\)/, 'Google login claims the single active device like the email link');
assert.match(app, /\/auth\/v1\/user`/);
assert.match(app, /const freshLogin=captureAuthHash\(\);[\s\S]{0,400}loadAuthUser\(freshLogin\)[\s\S]{0,120}pullCloudProgress\(\)/);
assert.match(app, /e\.target\.closest\('#googleSignIn'\)\)\{startGoogleSignIn\(\);return\}/);
assert.match(app, /\$\{googleButton\(\)\}<form id="emailForm"/);
assert.match(app, /<span>Continuar con Google<\/span>/);
assert.match(app, /<div class="auth-or" role="separator"><span>o<\/span><\/div>/);
assert.match(app, /fill="#4285F4"/);
assert.match(app, /sessionStorage\.setItem\(OAUTH_PENDING_KEY,'google'\)/);
assert.doesNotMatch(app + read('oauth.js') + read('config.js'), /GOCSPX|client_secret/i, 'no OAuth secret in client code');
assert.match(read('app.html'), /<script defer src="\.\/oauth\.js"><\/script>\s*<script defer src="\.\/config\.js"><\/script>\s*<script defer src="\.\/platform\.js"><\/script>\s*<script defer src="\.\/app\.js">/);
assert.match(read('index.html'), /authLike[\s\S]*location\.replace\('app\.html' \+ q \+ hash\)/);
const sw = read('service-worker.js');
assert.match(sw, /const CACHE = 'sonata-mvp-v78';/);
assert.match(sw, /'\.\/oauth\.js'/);
assert.match(read('styles.css'), /\.google-btn\{/);

// ---------- i18n: every new string in the 6 languages ----------
function load(lang) {
  const win = {};
  const ctx = { window: win, localStorage: { getItem: () => lang, setItem() {} }, document: { readyState: 'loading', addEventListener() {}, getElementById() { return null; } }, queueMicrotask, MutationObserver: class {}, console };
  win.window = win;
  vm.createContext(ctx);
  vm.runInContext(read('i18n-packs.js'), ctx);
  vm.runInContext(read('i18n-landing.js'), ctx);
  vm.runInContext(read('i18n.js'), ctx);
  return win.SonataI18n.translate;
}
const expected = {
  'Continuar con Google': { en: 'Continue with Google', pt: 'Continuar com o Google', fr: 'Continuer avec Google', it: 'Continua con Google', de: 'Weiter mit Google' },
  'o': { en: 'or', pt: 'ou', fr: 'ou', it: 'oppure', de: 'oder' },
  [OAuth.MESSAGES.cancelled]: { en: 'You cancelled signing in with Google.' },
  [OAuth.MESSAGES.google]: { en: 'Could not sign in with Google. Please try again.' },
  [OAuth.MESSAGES.link]: { en: 'The sign-in link is invalid or has expired. Request a new one.' },
  [OAuth.MESSAGES.success]: { en: 'Signed in with Google.' }
};
const es = load('es');
for (const [source, want] of Object.entries(expected)) {
  assert.equal(es(source), source, `es keeps ${source}`);
  for (const lang of ['en', 'pt', 'fr', 'it', 'de']) {
    const out = load(lang)(source);
    if (want[lang]) assert.equal(out, want[lang], `${lang}: ${source}`);
    else assert.notEqual(out, source, `${lang} translates ${source}`);
  }
}
console.log('google oauth ok');
