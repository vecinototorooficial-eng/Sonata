import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

// v1.0.2 · Android feedback from a Xiaomi phone (notch + 3-button navigation bar).
const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
const css = read('styles.css');
const app = read('app.js');
const platformSrc = read('platform.js');
const capCfg = read('capacitor.config.ts');

// 1. Safe areas: header, tab bar, overlays and the landscape practice screen keep clear of system bars and cutouts.
assert.match(capCfg, /SystemBars:\s*\{[\s\S]*insetsHandling:\s*'css'/);
assert.match(read('app.html'), /viewport-fit=cover/);
for (const side of ['top', 'right', 'bottom', 'left']) {
  assert.match(css, new RegExp('max\\(env\\(safe-area-inset-' + side + ',0px\\),var\\(--safe-area-inset-' + side + ',0px\\)\\)'));
}
assert.match(css, /\.topbar\{height:calc\(64px \+ var\(--sat\)\);padding-top:var\(--sat\)/);
assert.match(css, /\.bottom-nav\{height:calc\(69px \+ var\(--sab\)\);padding-bottom:var\(--sab\)/);
assert.match(css, /\.hand-position\{padding:max\(8px,var\(--sat\)\) max\(8px,var\(--sar\)\) max\(8px,var\(--sab\)\) max\(8px,var\(--sal\)\)\}/);
assert.match(css, /html body:has\(\.lesson-stage\) main\{display:flex;flex-direction:column[^}]*padding:max\(4px,var\(--sat\)\) max\(8px,calc\(var\(--sar\) \+ 4px\)\) max\(4px,var\(--sab\)\) max\(8px,calc\(var\(--sal\) \+ 4px\)\)\}/);

// 2. Paywall rules no longer turn every content card into a crushed flex row; cards stack on phones.
assert.doesNotMatch(css, /(^|\})\.plan-card\{display:flex/);
assert.doesNotMatch(css, /(^|\})\.plan-grid\{display:grid;grid-template-columns:1\.1fr/);
assert.match(css, /\.plan-modal \.plan-card\{display:flex/);
assert.match(css, /main \.plan-card\{display:block/);
assert.match(css, /@media\(max-width:600px\)\{\s*main \.plan-card>\.btn\{display:block;width:100%/);
for (const fn of ['sightCard', 'rhythmCard', 'handsCard']) assert.match(app, new RegExp('function ' + fn + '\\('));

// 3. Orientation: menus portrait in the app, practice free; the rotate prompt stays exactly as it was.
assert.match(app, /node\.innerHTML='<div class="rotate-phone" aria-hidden="true"><\/div><h2>Gira el móvil<\/h2><p>Se practica mejor en horizontal\.<\/p><button type="button" class="btn rotate-stay" id="rotateStay">Seguir en vertical<\/button>'/);
assert.match(app, /plat\(\)\.setOrientation\(plat\(\)\.orientationFor\(route\)\)/);
assert.match(css, /\.rotate-overlay\{position:fixed;inset:0;z-index:80;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;background:#12324d;color:#fff;text-align:center;padding:24px\}/);
// Landscape no longer freezes scrolling on menu screens (tablets, web): only the practice screen is fixed.
assert.doesNotMatch(css, /(^|\s)html,body\{height:100%;overflow:hidden\}/);
assert.match(css, /html:has\(\.lesson-stage\),html:has\(\.lesson-stage\) body\{height:100%;overflow:hidden\}/);
assert.ok(JSON.parse(read('package.json')).dependencies['@capacitor/screen-orientation'], 'screen-orientation plugin installed');

function load(native) {
  const calls = [];
  const win = {
    location: { origin: 'https://pianosonata.app', pathname: '/app.html', search: '', href: 'https://pianosonata.app/app.html' },
    document: { documentElement: { classList: { add() {} } }, addEventListener() {} },
    crypto: globalThis.crypto
  };
  if (native) {
    const make = name => new Proxy({}, { get(_, m) { if (m === 'then') return undefined; return (...a) => { calls.push([name, m, ...a]); return Promise.resolve({}); }; } });
    win.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: {}, registerPlugin: make };
  }
  win.window = win;
  const ctx = { window: win, URL, TextEncoder, Uint8Array, console, Promise, JSON, setTimeout };
  vm.createContext(ctx);
  vm.runInContext(platformSrc, ctx);
  return { P: win.SonataPlatform, calls };
}
{
  const { P, calls } = load(false);
  for (const r of ['play', 'rhythm', 'hands', 'improv', 'composer']) assert.equal(P.orientationFor(r), 'any');
  for (const r of ['home', 'path', 'songs', 'profile', 'musicianship', 'shop', 'courses']) assert.equal(P.orientationFor(r), 'portrait');
  P.setOrientation('portrait'); P.setOrientation('any');
  assert.equal(calls.length, 0, 'web never locks the orientation');
}
{
  const { P, calls } = load(true);
  const orient = () => calls.filter(c => c[0] === 'ScreenOrientation').map(c => c[1] + (c[2] ? ':' + c[2].orientation : ''));
  assert.deepEqual(orient(), ['lock:portrait'], 'the app starts locked to portrait');
  P.setOrientation(P.orientationFor('home'));
  assert.deepEqual(orient(), ['lock:portrait'], 'no repeated native calls');
  P.setOrientation(P.orientationFor('play'));
  P.setOrientation(P.orientationFor('play'));
  assert.deepEqual(orient(), ['lock:portrait', 'unlock']);
  P.setOrientation(P.orientationFor('profile'));
  assert.deepEqual(orient(), ['lock:portrait', 'unlock', 'lock:portrait']);
}

// 4. Landscape "Before you start" fills the height.
assert.match(css, /\.hand-position-card\{display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;gap:2px;min-height:100%/);

// 5-6. Landscape practice: big staff / falling notes with the hand on the right, controls row just above the piano,
// piano with a solid minimum height, and nothing that needs scrolling.
const block = css.slice(css.indexOf('/* Landscape practice on a phone'));
assert.ok(block.length > 100, 'landscape practice block exists');
assert.match(block, /grid-template-areas:'target staff rail' 'feedback staff rail' 'tools tools tools' 'keyboard keyboard keyboard'/);
assert.match(block, /\.lesson-stage>\.staff\{grid-area:staff;display:flex!important;[^}]*height:100%!important/);
assert.match(block, /\.lesson-stage>\.fall-board\{grid-area:staff;[^}]*height:100%!important/);
assert.match(block, /\.hand-rail\{grid-area:rail;display:flex!important/);
assert.match(block, /\.stage-keys \.practice-keyboard\{width:100%;max-width:none;height:clamp\(92px,29dvh,170px\)/);
assert.match(block, /main\{display:flex;flex-direction:column;gap:3px;height:100dvh;min-height:0;width:100%;max-width:none;overflow:hidden/);
assert.match(block, /\.lesson-controls\{flex:none;display:flex;flex-wrap:nowrap/);

// Falling notes follow the real board height (78% hit line on every board, 148px on the classic 190px board).
assert.match(css, /\.fall-hit\{[^}]*top:78%/);
assert.doesNotMatch(css, /\.fall-hit\{[^}]*top:\d+px/);
const geoSrc = app.match(/function fallGeometry\(board\)\{[\s\S]*?\n  \}/)[0];
const fallGeometry = new Function(geoSrc + '; return fallGeometry;')();
assert.deepEqual(fallGeometry(null), { hit: 148, px: 56 });
assert.deepEqual(fallGeometry({ clientHeight: 190 }), { hit: 148, px: 56 });
const short = fallGeometry({ clientHeight: 110 });
assert.ok(short.hit < 110 && short.hit > 70 && short.px < 56, 'short boards keep the hit line inside');

// Key labels: the big label is the letter (English name / computer key), never solfège for letter readers.
assert.match(app, /const big=LETTER\[note\]\|\|noteName\(note\);/);
assert.match(app, /const small=state\.noteNames==='letter'\?Music\.solfege\(note\):noteName\(note\);/);
assert.match(app, /<span class="key-letter" data-i18n-skip>\$\{big\}<\/span><span class="key-name">\$\{small\}<\/span>/);

// Versions and brand rules.
assert.match(read('android/app/build.gradle'), /versionCode 3\n[\s\S]*versionName "1\.0\.2"/);
assert.match(read('service-worker.js'), /const CACHE = 'sonata-mvp-v80';/);
for (const f of ['styles.css', 'app.js', 'platform.js', 'capacitor.config.ts']) assert.doesNotMatch(read(f), /Nyserra/i);
console.log('android v1.0.2 ok');
