import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync, existsSync } from 'node:fs';

const read = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const src = read('platform.js');

function load({ native = false, platform = 'android', pluginImpl = {} } = {}) {
  const listeners = {};
  const calls = [];
  const docListeners = [];
  const win = {
    location: { origin: 'https://pianosonata.app', pathname: '/app.html', search: '', href: 'https://pianosonata.app/app.html' },
    document: { documentElement: { classList: { add: (...c) => calls.push(['class', ...c]) } }, addEventListener: (t, fn) => docListeners.push([t, fn]) },
    open: (url) => calls.push(['window.open', url]),
    crypto: globalThis.crypto,
    fetch: async () => { throw new Error('no fetch'); }
  };
  if (native) {
    const make = name => new Proxy({}, {
      get(_, method) {
        if (method === 'then') return undefined;
        return (...args) => {
          calls.push([name, method, ...args]);
          if (method === 'addListener') { listeners[`${name}:${args[0]}`] = args[1]; return Promise.resolve({ remove() {} }); }
          const impl = pluginImpl[name] && pluginImpl[name][method];
          return impl ? impl(...args) : Promise.resolve({});
        };
      }
    });
    win.Capacitor = { isNativePlatform: () => true, getPlatform: () => platform, Plugins: {}, registerPlugin: make };
  }
  win.window = win;
  const ctx = { window: win, URL, TextEncoder, Uint8Array, console, Promise, JSON, setTimeout };
  vm.createContext(ctx);
  vm.runInContext(src, ctx);
  return { P: win.SonataPlatform, calls, listeners, docListeners, win };
}

// 1. Web: comportamiento de siempre (Stripe, service worker, aviso de instalación, location.origin).
{
  const { P, calls, docListeners } = load();
  assert.equal(P.isNative(), false);
  assert.equal(P.platform(), 'web');
  assert.equal(P.billing.provider(), 'stripe');
  assert.equal(P.billing.allowsWebCheckout(), true);
  assert.equal(P.billing.storeManaged(), false);
  assert.equal(P.billing.manageUrl(), '');
  assert.equal(P.allowServiceWorker(), true);
  assert.equal(P.allowInstallPrompt(), true);
  assert.equal(P.magicLinkRedirect({ origin: 'https://pianosonata.app' }), 'https://pianosonata.app/app.html');
  assert.equal(P.shareBase({ origin: 'http://localhost:8080', pathname: '/app.html', search: '?x=1' }), 'http://localhost:8080/app.html?x=1');
  assert.equal(P.plugin('App'), null);
  P.keepAwake(true);
  assert.equal(calls.length, 0, 'web never touches native plugins');
  assert.equal(docListeners.length, 0, 'web does not intercept links');
}

// 2. Android: facturación por Google Play, nunca Stripe; deep link; enlaces públicos.
{
  const { P, calls, listeners } = load({ native: true });
  assert.equal(P.isNative(), true);
  assert.equal(P.platform(), 'android');
  assert.equal(P.billing.provider(), 'google-play');
  assert.equal(P.billing.allowsWebCheckout(), false);
  assert.equal(P.billing.storeManaged(), true);
  assert.equal(P.billing.manageUrl(), 'https://play.google.com/store/account/subscriptions');
  assert.equal(P.allowServiceWorker(), false);
  assert.equal(P.allowInstallPrompt(), false);
  assert.equal(P.magicLinkRedirect({ origin: 'https://localhost' }), 'app.pianosonata.sonata://auth');
  assert.equal(P.shareBase({ origin: 'https://localhost', pathname: '/app.html', search: '' }), 'https://pianosonata.app/app.html');
  assert.deepEqual(JSON.parse(JSON.stringify(await P.billing.purchase())), { ok: false, reason: 'store-billing-pending' });
  assert.ok(calls.some(c => c[0] === 'class' && c.includes('native-app')));
  assert.ok(listeners['App:appUrlOpen'], 'listens to appUrlOpen');
  assert.ok(listeners['App:backButton'], 'listens to the hardware back button');

  await P.billing.openManage();
  assert.ok(calls.some(c => c[0] === 'Browser' && c[1] === 'open' && c[2].url === 'https://play.google.com/store/account/subscriptions'));

  // Pantalla activa solo al tocar.
  assert.equal(P.keepAwakeFor('play'), true);
  assert.equal(P.keepAwakeFor('practice'), true);
  assert.equal(P.keepAwakeFor('rhythm'), true);
  assert.equal(P.keepAwakeFor('home'), false);
  P.keepAwake(true); P.keepAwake(true); P.keepAwake(false);
  assert.deepEqual(calls.filter(c => c[0] === 'KeepAwake').map(c => c[1]), ['keepAwake', 'allowSleep']);

  // Atrás: si Sonata no lo gestiona (inicio), sale de la app.
  let handled = true;
  P.onBack(() => handled);
  listeners['App:backButton']();
  assert.ok(!calls.some(c => c[0] === 'App' && c[1] === 'exitApp'));
  handled = false;
  listeners['App:backButton']();
  assert.ok(calls.some(c => c[0] === 'App' && c[1] === 'exitApp'));

  // Deep link del enlace mágico → captureAuthHash().
  const got = [];
  listeners['App:appUrlOpen']({ url: 'app.pianosonata.sonata://auth#access_token=abc&refresh_token=r&expires_in=3600' });
  P.onAuthUrl(link => got.push(link));
  assert.deepEqual(JSON.parse(JSON.stringify(got)), [{ hash: '#access_token=abc&refresh_token=r&expires_in=3600', search: '' }], 'a link received before app.js is ready is delivered later');
  listeners['App:appUrlOpen']({ url: 'app.pianosonata.sonata://auth?error=access_denied&error_description=x' });
  assert.deepEqual(JSON.parse(JSON.stringify(got[1])), { hash: '', search: '?error=access_denied&error_description=x' });
  listeners['App:appUrlOpen']({ url: 'https://evil.example/#access_token=x' });
  assert.equal(got.length, 2, 'only the Sonata scheme is accepted');
  assert.equal(P.parseDeepLink('app.pianosonata.sonata://authx#access_token=1'), null);

  // Páginas del sitio y externos se abren fuera del WebView.
  assert.equal(P.externalTarget('./index.html?site=1', 'https://localhost/app.html'), 'https://pianosonata.app/index.html?site=1');
  assert.equal(P.externalTarget('./privacy.html', 'https://localhost/app.html'), 'https://pianosonata.app/privacy.html');
  assert.equal(P.externalTarget('./app.html#x', 'https://localhost/app.html'), '');
  assert.equal(P.externalTarget('mailto:hello@pianosonata.app', 'https://localhost/app.html'), '');
  assert.equal(P.externalTarget('https://example.com/a', 'https://localhost/app.html'), 'https://example.com/a');
}

// 3. Inicio de sesión nativo con Google → Supabase id_token.
{
  const req = P0 => P0.idTokenRequest('https://wltwdahpfjqkelsfpaee.supabase.co/', 'anon-key', 'IDTOKEN', 'raw-nonce');
  const { P } = load({ native: true });
  const r = req(P);
  assert.equal(r.url, 'https://wltwdahpfjqkelsfpaee.supabase.co/auth/v1/token?grant_type=id_token');
  assert.equal(r.init.method, 'POST');
  assert.equal(r.init.headers.apikey, 'anon-key');
  assert.deepEqual(JSON.parse(r.init.body), { provider: 'google', id_token: 'IDTOKEN', nonce: 'raw-nonce' });
  assert.equal(P.idTokenRequest('https://evil.example', 'k', 't'), null);
  assert.equal(P.idTokenRequest('https://wltwdahpfjqkelsfpaee.supabase.co', 'k', ''), null);

  const s = P.sessionFromTokenResponse({ access_token: 'a', refresh_token: 'r', expires_in: 3600, token_type: 'bearer', user: { id: 'u1', email: 'x@y.z' } }, 1_000_000_000_000);
  assert.deepEqual(JSON.parse(JSON.stringify(s)), { access_token: 'a', refresh_token: 'r', expires_in: 3600, expires_at: 1_000_003_600, token_type: 'bearer', user: { id: 'u1', email: 'x@y.z', user_metadata: {}, app_metadata: {} } });
  assert.equal(P.sessionFromTokenResponse({ error: 'x' }), null);
}
{
  const sent = [];
  const { P, calls } = load({
    native: true,
    pluginImpl: { SocialLogin: { initialize: async () => ({}), login: async () => ({ provider: 'google', result: { idToken: 'GOOGLE_ID_TOKEN' } }) } }
  });
  const fakeFetch = async (url, init) => { sent.push([url, init]); return { ok: true, json: async () => ({ access_token: 'AT', refresh_token: 'RT', expires_in: 3600 }) }; };
  const session = await P.nativeGoogleSignIn({ supabaseUrl: 'https://wltwdahpfjqkelsfpaee.supabase.co', supabaseAnonKey: 'ANON' }, fakeFetch);
  assert.equal(session.access_token, 'AT');
  assert.equal(session.refresh_token, 'RT');
  const init = calls.find(c => c[0] === 'SocialLogin' && c[1] === 'initialize');
  assert.deepEqual(JSON.parse(JSON.stringify(init[2])), { google: { webClientId: '244362142512-n5omgn2spunnubkcqef8v485636chbrk.apps.googleusercontent.com' } });
  const login = calls.find(c => c[0] === 'SocialLogin' && c[1] === 'login');
  assert.equal(login[2].provider, 'google');
  assert.deepEqual(JSON.parse(JSON.stringify(login[2].options.scopes)), ['email', 'profile']);
  assert.match(login[2].options.nonce, /^[0-9a-f]{64}$/, 'Google gets the SHA-256 of the nonce');
  assert.equal(sent.length, 1);
  const body = JSON.parse(sent[0][1].body);
  assert.equal(body.id_token, 'GOOGLE_ID_TOKEN');
  const { createHash } = await import('node:crypto');
  assert.equal(createHash('sha256').update(body.nonce).digest('hex'), login[2].options.nonce, 'Supabase gets the raw nonce');
}
{
  const { P } = load({ native: true, pluginImpl: { SocialLogin: { initialize: async () => ({}), login: async () => { throw new Error('User cancelled the selector'); } } } });
  await assert.rejects(P.nativeGoogleSignIn({ supabaseUrl: 'https://wltwdahpfjqkelsfpaee.supabase.co', supabaseAnonKey: 'A' }, async () => ({})), e => e.code === 'cancelled');
  const { P: P2 } = load({ native: true, pluginImpl: { SocialLogin: { initialize: async () => ({}), login: async () => ({ result: { idToken: 't' } }) } } });
  await assert.rejects(P2.nativeGoogleSignIn({ supabaseUrl: 'https://wltwdahpfjqkelsfpaee.supabase.co', supabaseAnonKey: 'A' }, async () => ({ ok: false, json: async () => ({ error: 'bad' }) })), e => e.code === 'google');
}

// 4. app.js: guardas de facturación y comportamiento nativo sin romper la web.
const app = read('app.js');
assert.match(app, /function webCheckoutAllowed\(\)\{const P=plat\(\);return !P\|\|P\.billing\.allowsWebCheckout\(\);\}/);
assert.match(app, /function loadStripeJs\(\)\{\n[^\n]*\n\s*if\(!webCheckoutAllowed\(\)\) return Promise\.reject/, 'js.stripe.com is never loaded natively');
assert.match(app, /async function startCheckout\(\)\{\n\s*if\(!webCheckoutAllowed\(\)\)\{offerStep='store';renderOffer\(\);return;\}/);
assert.match(app, /async function confirmCheckout\(\)\{\n\s*if\(!webCheckoutAllowed\(\)\) return;/);
assert.match(app, /function openPremiumFlow\(\)\{[\s\S]{0,300}if\(storeBilling\(\)\)\{\s*offerStep='store';/);
assert.match(app, /if\(e\.target\.closest\('#cancelPremium'\)\)\{\n\s*if\(storeBilling\(\)\)\{plat\(\)\.billing\.openManage\(\);return;\}/);
assert.match(app, /if\(act==='store-manage'\)\{plat\(\)&&plat\(\)\.billing\.openManage\(\);return\}/);
assert.match(app, /function startGoogleSignIn\(\)\{\n\s*if\(nativeApp\(\)\)\{startNativeGoogleSignIn\(\);return;\}/);
assert.match(app, /localStorage\.setItem\(key, JSON\.stringify\(session\)\);\n\s*try\{localStorage\.setItem\(CLAIM_KEY,'1'\);\}catch\(e\)\{\}\n\s*toast\(msg\.success\);\n\s*await afterLogin\(session\);/);
assert.match(app, /function afterLogin\(session\)\{[\s\S]{0,200}loadAuthUser\(session\)\.finally\(\(\)=>pullCloudProgress\(\)[\s\S]{0,80}refreshEntitlement\(\)/);
assert.match(app, /plat\(\)\?plat\(\)\.magicLinkRedirect\(location\):location\.origin\+'\/app\.html'/);
assert.match(app, /plat\(\)\.onAuthUrl\(link=>\{const session=captureAuthHash\(link\);/);
assert.match(app, /if\(plat\(\)\) plat\(\)\.keepAwake\(plat\(\)\.keepAwakeFor\(next\)\);/);
assert.match(app, /if\(\(!plat\(\)\|\|plat\(\)\.allowServiceWorker\(\)\)&&'serviceWorker' in navigator/);
assert.match(app, /if\(dismissed\|\|standalone\|\|\(plat\(\)&&!plat\(\)\.allowInstallPrompt\(\)\)\) return;/);
assert.match(app, /plat\(\)\?plat\(\)\.shareBase\(location\):location\.origin\+location\.pathname\+location\.search/);
assert.match(read('app.html'), /<script defer src="\.\/platform\.js"><\/script>\s*<script defer src="\.\/app\.js">/);
assert.match(read('service-worker.js'), /'\.\/platform\.js'/);

// 5. Textos nuevos en los 6 idiomas.
const i18n = read('i18n.js');
const packs = JSON.parse(read('i18n-packs.js').replace(/^window\.SONATA_PACKS = /, '').trim().replace(/;$/, ''));
const NEW = ['Sonata Premium en Google Play', 'En Android, las suscripciones a Sonata Premium se gestionan a través de Google Play.', 'Muy pronto podrás suscribirte aquí mismo con Google Play. Mientras tanto, puedes seguir practicando gratis.', 'Si ya eres Premium, inicia sesión en Perfil con tu cuenta y tu acceso se activará en este dispositivo.', 'GESTIONAR EN GOOGLE PLAY'];
for (const key of NEW) {
  assert.ok(app.includes(key), `app.js uses ${key}`);
  assert.ok(i18n.includes(JSON.stringify(key) + ':'), `en: ${key}`);
  for (const lang of ['pt', 'fr', 'it', 'de']) assert.ok(packs[lang][key], `${lang}: ${key}`);
}

// 6. Nunca nombres legales/personales en la app ni en sus metadatos.
const shipped = ['platform.js', 'app.js', 'app.html', 'capacitor.config.ts', 'android/app/src/main/res/values/strings.xml', 'android/app/src/main/AndroidManifest.xml', 'android/app/build.gradle'];
for (const f of shipped) {
  if (!existsSync(new URL(`../${f}`, import.meta.url))) continue;
  const text = read(f);
  assert.ok(!/Nyserra/i.test(text), `${f} must not mention the LLC`);
  assert.ok(!/Valdivieso/i.test(text), `${f} must not mention a personal name`);
}

// 7. Capacitor: config y empaquetado local.
const capCfg = read('capacitor.config.ts');
assert.match(capCfg, /appId: 'app\.pianosonata\.sonata'/);
assert.match(capCfg, /appName: 'Sonata'/);
assert.match(capCfg, /webDir: 'www'/);
assert.match(capCfg, /allowMixedContent: false/);
const build = read('scripts/build-web.mjs');
for (const f of ['app.html', 'app.js', 'styles.css', 'music.js', 'i18n.js', 'i18n-packs.js', 'i18n-landing.js', 'mic-session.js', 'oauth.js', 'pitch.js', 'config.js', 'platform.js', 'manifest.webmanifest', 'favicon.ico']) assert.ok(build.includes(`'${f}'`), `build-web copies ${f}`);
assert.ok(!build.includes("'service-worker.js'"), 'no service worker in the app bundle');
const ignore = read('.gitignore');
for (const entry of ['node_modules/', 'www/', 'android/keystore.properties', '*.jks', '*.keystore']) assert.ok(ignore.split('\n').includes(entry), `.gitignore has ${entry}`);
if (existsSync(new URL('../android/app/src/main/AndroidManifest.xml', import.meta.url))) {
  const manifest = read('android/app/src/main/AndroidManifest.xml');
  for (const perm of ['INTERNET', 'RECORD_AUDIO', 'MODIFY_AUDIO_SETTINGS']) assert.match(manifest, new RegExp(`android\\.permission\\.${perm}`));
  assert.match(manifest, /android:scheme="app\.pianosonata\.sonata"/);
  assert.match(manifest, /android:host="auth"/);
  const gradle = read('android/app/build.gradle');
  assert.match(gradle, /versionCode 1\b/);
  assert.match(gradle, /versionName "1\.0\.0"/);
  assert.match(gradle, /signingConfigs\s*\{[\s\S]*release/);
  assert.ok(!/storePassword\s+['"][^'"]+['"]/.test(gradle), 'no hard-coded keystore password');
}
console.log('platform tests ok');
