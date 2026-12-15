import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const read = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const app = read('app.js');
const migration = read('supabase/migrations/20261212220000_delete_own_account.sql');
const privacy = read('privacy.html');
const terms = read('terms.html');

// ---------- Migration ----------
assert.match(migration, /create or replace function public\.delete_own_account\(\)/);
assert.match(migration, /security definer/);
assert.match(migration, /set search_path = public, auth/);
assert.match(migration, /v_uid := auth\.uid\(\);/);
assert.match(migration, /raise exception 'Not authenticated'/);
assert.match(migration, /delete from public\.user_progress where user_id = v_uid/);
assert.match(migration, /delete from public\.entitlements where user_id = v_uid/);
assert.match(migration, /delete from auth\.users where id = v_uid/);
assert.match(migration, /revoke all on function public\.delete_own_account\(\) from public, anon/);
assert.match(migration, /grant execute on function public\.delete_own_account\(\) to authenticated/);
assert.doesNotMatch(migration, /to anon|grant execute[^;]*to public/i);

// ---------- Legal pages ----------
for (const page of [privacy, terms]) {
  assert.doesNotMatch(page, /BORRADOR|borrador|draft-banner/);
  assert.doesNotMatch(page, /Nyserra/i);
  assert.match(page, /José Valdivieso/);
}
assert.match(privacy, /id="delete-account"/);
assert.match(privacy, /Perfil › Tu cuenta › Eliminar cuenta/);
assert.match(privacy, /hello@pianosonata\.app/);
assert.match(privacy, /https:\/\/pianosonata\.app/);
assert.match(privacy, /RECORD_AUDIO/);
assert.match(privacy, /Supabase/);
assert.match(privacy, /Google Play Billing/);
assert.match(privacy, /7 días/);
assert.match(privacy, /identificador de publicidad/);

// ---------- UI wiring ----------
assert.match(app, /id="signOut">CERRAR SESIÓN<\/button><div class="danger-zone">[^`]*id="deleteAccount">Eliminar cuenta<\/button>/);
assert.match(app, /if\(e\.target\.closest\('#deleteAccount'\)\)\{deleteOwnAccount\(\);return\}/);
assert.doesNotMatch(app, /José Valdivieso|Nyserra/);
const card = app.slice(app.indexOf('function accountCard('), app.indexOf('async function sendMagicLink('));
assert.ok(card.indexOf('deleteAccount') > card.indexOf('const body=session'), 'delete button only in the signed-in branch');
assert.ok(card.indexOf('deleteAccount') < card.indexOf(': `<p>Sin cuenta'), 'delete button is not shown when signed out');

// ---------- i18n: every new key in all 6 languages ----------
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
const KEYS = [
  'Eliminar cuenta',
  'Eliminar la cuenta borra para siempre tu cuenta y el progreso guardado en la nube, y quita el progreso de este dispositivo.',
  '¿Eliminar tu cuenta? Se borrarán para siempre tu cuenta y todo el progreso sincronizado en la nube. No se puede deshacer.',
  'Último paso: confirma para eliminar la cuenta definitivamente.',
  'Tu cuenta y tus datos en la nube se han eliminado.',
  'No se pudo eliminar la cuenta. Revisa la conexión e inténtalo de nuevo.',
  'Vuelve a iniciar sesión para eliminar la cuenta.',
  'Eliminar tu cuenta y tus datos',
  'Micrófono',
  'Pagos'
];
const es = load('es');
for (const key of KEYS) assert.equal(es(key), key);
const expected = { en: 'Delete account', pt: 'Eliminar conta', fr: 'Supprimer le compte', it: 'Elimina account', de: 'Konto löschen' };
for (const lang of ['en', 'pt', 'fr', 'it', 'de']) {
  const tr = load(lang);
  assert.equal(tr('Eliminar cuenta'), expected[lang]);
  for (const key of KEYS) assert.notEqual(tr(key), key, `${lang} lacks "${key}"`);
  // Every paragraph of the privacy page translates.
  const texts = [...privacy.split('<main')[1].matchAll(/>([^<>]+)</g)].map(m => m[1].trim()).filter(t => /\p{L}/u.test(t) && !/Valdivieso|pianosonata/.test(t));
  for (const t of texts) assert.notEqual(tr(t), t, `${lang} leaves privacy text untranslated: ${t.slice(0, 50)}`);
}

// ---------- Deletion flow ----------
const at = app.indexOf('  async function deleteOwnAccount(){');
const end = app.indexOf('\n  function getLesson(id){', at);
const source = app.slice(at, end);
async function run({ confirms, ok = true, session = { base: 'https://x.supabase.co', anon: 'anon', token: 'tok', uid: 'u1' }, throws = false }) {
  const log = [];
  const answers = [...confirms];
  const ctx = {
    cloud: {}, log,
    window: {},
    document: { getElementById: () => ({ disabled: false }) },
    confirm: msg => { log.push(['confirm', msg]); return answers.shift(); },
    ensureFreshSession: async () => { log.push(['refresh']); },
    syncSession: () => session,
    cloudHeaders: (s, extra) => ({ apikey: s.anon, Authorization: `Bearer ${s.token}`, ...extra }),
    fetch: async (url, opts) => { log.push(['fetch', url, opts]); if (throws) throw new Error('offline'); return { ok }; },
    dropAuthSession: () => log.push(['drop']),
    resetLocalProgress: () => log.push(['reset']),
    setSyncMeta: v => log.push(['meta', v]),
    navigate: r => log.push(['nav', r]),
    toast: m => log.push(['toast', m])
  };
  vm.createContext(ctx);
  vm.runInContext(source + '\nthis.deleteOwnAccount=deleteOwnAccount;', ctx);
  await ctx.deleteOwnAccount();
  return log.map(e => e[0] === 'fetch' ? ['fetch', e[1], e[2].method, e[2].headers.Authorization, e[2].body] : e);
}
// Cancel at the first or second step: nothing is sent.
assert.ok(!(await run({ confirms: [false] })).some(e => e[0] === 'fetch'));
assert.ok(!(await run({ confirms: [true, false] })).some(e => e[0] === 'fetch'));
// Confirmed: calls the RPC, signs out, clears local state, shows the toast.
let log = await run({ confirms: [true, true] });
const call = log.find(e => e[0] === 'fetch');
assert.deepEqual(call, ['fetch', 'https://x.supabase.co/rest/v1/rpc/delete_own_account', 'POST', 'Bearer tok', '{}']);
const order = log.map(e => e[0]);
assert.ok(order.indexOf('fetch') < order.indexOf('drop') && order.indexOf('drop') < order.indexOf('reset'));
assert.equal(JSON.stringify(log.find(e => e[0] === 'meta')), '["meta",{}]');
assert.deepEqual(log.at(-1), ['toast', 'Tu cuenta y tus datos en la nube se han eliminado.']);
// Server error or offline: keeps the session and reports the failure.
for (const opts of [{ ok: false }, { throws: true }]) {
  log = await run({ confirms: [true, true], ...opts });
  assert.ok(!log.some(e => e[0] === 'drop' || e[0] === 'reset'));
  assert.deepEqual(log.at(-1), ['toast', 'No se pudo eliminar la cuenta. Revisa la conexión e inténtalo de nuevo.']);
}
// No session: asks to sign in again and sends nothing.
log = await run({ confirms: [true, true], session: null });
assert.ok(!log.some(e => e[0] === 'fetch'));
assert.deepEqual(log.at(-1), ['toast', 'Vuelve a iniciar sesión para eliminar la cuenta.']);

// ---------- Android version ----------
const gradle = read('android/app/build.gradle');
assert.match(gradle, /versionCode 3\n/);
assert.match(gradle, /versionName "1\.0\.2"/);
console.log('delete account ok');
