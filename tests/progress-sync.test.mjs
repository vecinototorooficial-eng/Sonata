import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Music = require('../music.js');
const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const migration = readFileSync(new URL('../supabase/migrations/20261211170000_user_progress.sql', import.meta.url), 'utf8');

// ---------- Supabase migration ----------
assert.match(migration, /create table if not exists public\.user_progress/);
assert.match(migration, /user_id uuid primary key references auth\.users \(id\) on delete cascade/);
assert.match(migration, /payload jsonb not null default '\{\}'::jsonb/);
assert.match(migration, /updated_at timestamptz not null default now\(\)/);
assert.match(migration, /alter table public\.user_progress enable row level security/);
assert.match(migration, /grant select, insert, update on public\.user_progress to authenticated/);
for (const cmd of ['select', 'insert', 'update']) assert.match(migration, new RegExp(`for ${cmd} to authenticated`));
assert.equal((migration.match(/auth\.uid\(\) = user_id/g) || []).length, 4);
assert.doesNotMatch(migration, /to anon|delete on/i);

// ---------- Pure merge rules ----------
const learner = extra => ({ xp: 0, coins: 0, completed: {}, chests: {}, songScores: {}, ownedSkins: ['classic'], favourites: [], userSongs: [], projects: [], practiceDays: [], practiceLog: {}, streak: 0, bestStreak: 0, ...extra });
const full = (snap, extra) => ({ activeProfile: 'p1', roster: [{ id: 'p1', name: 'Perfil 1', avatar: '🎹' }], library: { p1: snap }, ...extra });

// A new device adopts the cloud snapshot and keeps its own device-only settings.
{
  const local = full(learner({ micChoice: 'granted', email: 'me@x.com', entitlement: { status: 'active' } }));
  const cloud = full(learner({ xp: 120, coins: 30, completed: { l1: { stars: 3 } }, bpm: 90 }));
  assert.equal(Music.hasMeaningfulProgress(local), false);
  assert.equal(Music.hasMeaningfulProgress(cloud), true);
  const merged = Music.mergeProgressStates(local, cloud, {});
  assert.equal(merged.library.p1.xp, 120);
  assert.deepEqual(merged.library.p1.completed, { l1: { stars: 3 } });
  assert.equal(merged.library.p1.bpm, 90);
  assert.equal(merged.library.p1.micChoice, 'granted');
  assert.equal(merged.library.p1.email, 'me@x.com');
}

// Both sides have progress: nothing is lost.
{
  const local = full(learner({
    xp: 50, coins: 90, streak: 5, bestStreak: 5, lastDay: '2026-12-10', dailyCoinDate: '2026-12-09',
    completed: { l1: { stars: 1 }, l2: { stars: 2 } }, songScores: { s1: 1, s2: 3 }, chests: { common: { xp: 20, coins: 10 } },
    ownedSkins: ['classic', 'neon'], favourites: ['s1'], practiceDays: ['2026-12-09', '2026-12-10'], practiceLog: { '2026-12-10': 60000, '2026-12-09': 1000 },
    userSongs: [{ id: 'u1', title: 'A' }], projects: [{ id: 'c1', name: 'local' }], bpm: 70, noteNames: 'letter', micChoice: 'granted'
  }), { activeProfile: 'p1' });
  const cloud = full(learner({
    xp: 200, coins: 10, streak: 2, bestStreak: 9, lastDay: '2026-12-11', dailyCoinDate: '2026-12-11',
    completed: { l1: { stars: 3 }, l3: { stars: 1 } }, songScores: { s1: 3 }, chests: { rare: { xp: 40, coins: 30 } },
    ownedSkins: ['classic', 'gold'], favourites: ['s2', 's1'], practiceDays: ['2026-12-11'], practiceLog: { '2026-12-10': 30000, '2026-12-11': 5000 },
    userSongs: [{ id: 'u2', title: 'B' }], projects: [{ id: 'c1', name: 'cloud' }, { id: 'c2', name: 'extra' }], bpm: 100, noteNames: 'solfege', micChoice: 'denied'
  }));
  cloud.roster.push({ id: 'p2', name: 'Ana', avatar: '🌙' });
  cloud.library.p2 = learner({ xp: 15 });

  const keepLocal = Music.mergeProgressStates(local, cloud, { preferCloud: false });
  const l = keepLocal.library.p1;
  assert.equal(l.xp, 200);
  assert.equal(l.coins, 90);
  assert.equal(l.streak, 5);
  assert.equal(l.bestStreak, 9);
  assert.equal(l.lastDay, '2026-12-11');
  assert.equal(l.dailyCoinDate, '2026-12-11');
  assert.deepEqual(l.completed, { l1: { stars: 3 }, l2: { stars: 2 }, l3: { stars: 1 } });
  assert.deepEqual(l.songScores, { s1: 3, s2: 3 });
  assert.deepEqual(Object.keys(l.chests).sort(), ['common', 'rare']);
  assert.deepEqual(l.ownedSkins.sort(), ['classic', 'gold', 'neon']);
  assert.deepEqual(l.favourites.sort(), ['s1', 's2']);
  assert.deepEqual(l.practiceDays, ['2026-12-09', '2026-12-10', '2026-12-11']);
  assert.deepEqual(l.practiceLog, { '2026-12-10': 60000, '2026-12-09': 1000, '2026-12-11': 5000 });
  assert.deepEqual(l.userSongs.map(song => song.id).sort(), ['u1', 'u2']);
  assert.deepEqual(l.projects.map(item => item.id).sort(), ['c1', 'c2']);
  assert.equal(l.projects.find(item => item.id === 'c1').name, 'local');
  assert.equal(l.bpm, 70);
  assert.equal(l.noteNames, 'letter');
  assert.equal(l.micChoice, 'granted');
  assert.deepEqual(keepLocal.roster.map(item => item.id), ['p1', 'p2']);
  assert.equal(keepLocal.activeProfile, 'p1');
  assert.equal(keepLocal.library.p2.xp, 15);

  const keepCloud = Music.mergeProgressStates(local, cloud, { preferCloud: true });
  assert.equal(keepCloud.library.p1.bpm, 100);
  assert.equal(keepCloud.library.p1.noteNames, 'solfege');
  assert.equal(keepCloud.library.p1.micChoice, 'granted', 'device settings always stay local');
  assert.equal(keepCloud.library.p1.projects.find(item => item.id === 'c1').name, 'cloud');
  assert.equal(keepCloud.library.p1.xp, 200);

  // Merging is idempotent.
  const again = Music.mergeProgressStates(keepLocal, cloud, { preferCloud: false });
  assert.deepEqual(Music.progressPayload(again), Music.progressPayload(keepLocal));
}

// Device-only data never goes to the cloud.
{
  const payload = Music.progressPayload(full(learner({ xp: 1, email: 'me@x.com', entitlement: { status: 'active' }, micChoice: 'granted', takes: { s: [] }, survey: { name: 'Ana' }, midiId: 'm' })));
  const text = JSON.stringify(payload);
  for (const key of ['email', 'entitlement', 'micChoice', 'takes', 'survey', 'midiId', 'me@x.com']) assert.ok(!text.includes(key), `${key} stays on the device`);
  assert.equal(payload.version, 1);
  assert.equal(payload.library.p1.xp, 1);
}
// Empty cloud payload leaves local intact.
assert.equal(Music.mergeProgressStates(full(learner({ xp: 9 })), {}, {}).library.p1.xp, 9);

// ---------- Wiring in app.js ----------
assert.match(app, /\/rest\/v1\/user_progress\?select=payload,updated_at,active_device_id&user_id=eq\.\$\{encodeURIComponent\(s\.uid\)\}/);
assert.match(app, /\/rest\/v1\/user_progress\?on_conflict=user_id/);
assert.match(app, /Prefer:'resolution=merge-duplicates,return=minimal'/);
assert.match(app, /function save\(\)\{[^\n]*scheduleCloudPush\(\)/);
assert.match(app, /setTimeout\(\(\)=>\{pushCloudProgress\(\);\},1800\)/);
assert.match(app, /document\.addEventListener\('visibilitychange'[\s\S]*?pullCloudProgress\(\)[\s\S]*?flushCloudProgress\(\)/);
assert.match(app, /addEventListener\('pagehide',flushCloudProgress\)/);
assert.match(app, /const freshLogin=captureAuthHash\(\);\n\s*scheduleSessionRefresh\(\);\n[^\n]*\n\s*if\(freshLogin\) loadAuthUser\(freshLogin\)\.finally\(\(\)=>\{pullCloudProgress\(\)[^\n]*\n\s*else pullCloudProgress\(\);/);
assert.doesNotMatch(app, /El progreso de práctica se queda en este dispositivo/);
assert.match(app, /Sin cuenta, el progreso de práctica se queda en este dispositivo\. Con una cuenta, se sincroniza/);
assert.match(app, /Tu progreso de práctica se guarda en tu cuenta y se sincroniza entre tus dispositivos/);

// ---------- Behaviour of the sync block with a fake Supabase ----------
const start = app.indexOf('  // ---- Sincronización del progreso en la nube');
const end = app.indexOf('  function getLesson');
assert.ok(start > 0 && end > start);
const block = app.slice(start, end);

const b64 = value => Buffer.from(JSON.stringify(value)).toString('base64url');
const UID = '11111111-2222-3333-4444-555555555555';
const jwt = (sub = UID) => `${b64({ alg: 'none' })}.${b64({ sub, email: 'me@x.com' })}.sig`;

function makeEnv({ offline = false, session = true, uid = UID, row = null, store = {}, snapshot }) {
  const ls = new Map(Object.entries(store));
  const localStorage = { getItem: key => (ls.has(key) ? ls.get(key) : null), setItem: (key, value) => ls.set(key, String(value)), removeItem: key => ls.delete(key) };
  const calls = [];
  const db = { row };
  const timers = [];
  const fetch = async (url, init = {}) => {
    calls.push({ url: String(url), init });
    if (offline) throw new TypeError('Failed to fetch');
    if (init.method === 'POST') {
      const body = JSON.parse(init.body);
      db.row = { ...(db.row || {}), ...(body.payload ? { payload: body.payload, updated_at: body.updated_at } : { payload: db.row ? db.row.payload : {} }) };
      if (body.active_device_id) db.row.active_device_id = body.active_device_id;
      return { ok: true, status: 201, json: async () => [] };
    }
    return { ok: true, status: 200, json: async () => (db.row ? [db.row] : []) };
  };
  const cfg = { accounts: true, supabaseUrl: 'https://abc.supabase.co', supabaseAnonKey: 'anon-key' };
  const token = jwt(uid);
  let current = session ? { access_token: token, expires_at: Math.floor(Date.now() / 1000) + 3000 } : null;
  const defaultState = () => learner({ ownedSkins: ['classic'] });
  const factory = new Function('deps', `
    const {Music,fetch,localStorage,window,cfg,NOTE_BY_LANG,getSession,activityRef}=deps;
    const SYNC_META_KEY='sonata_sync_meta', DEVICE_KEY='sonata_device_id', CLAIM_KEY='sonata_claim_device';
    const authFlight={timer:0};
    const ensureFreshSession=async()=>{const s=getSession();return s?s.access_token:''};
    const dropAuthSession=()=>{cloud.readyUid='';cloud.deviceOwned=false;if(state.entitlement){state.entitlement=null;save();}};
    const repaintAfterSessionChange=()=>{};
    const cloud={timer:0,seq:0,readyUid:'',pulling:null,pushing:null,again:false,applying:false,replaceNext:false};
    const defaultState=deps.defaultState;
    let state=deps.state, route='home', activity=null;
    const setTimeout=deps.setTimeout, clearTimeout=()=>{};
    const accountsOn=()=>true;
    const readAuthSession=()=>getSession();
    const accessToken=()=>{const s=getSession();return s?s.access_token:''};
    const authStorageKey=()=>'sb-abc-auth-token';
    const navigate=()=>{}, toast=()=>{};
    const hydrateLearner=x=>({...defaultState(),...(x||{})});
    const settleWelcome=x=>x;
    const blankProfiles=p=>({...p,activeProfile:'p1',roster:[{id:'p1',name:'Perfil 1',avatar:'🎹'}],library:{p1:{...p}}});
    function syncLibrary(){state.library=state.library||{};state.library[state.activeProfile]=Object.fromEntries(Object.entries(state).filter(([k])=>!['activeProfile','roster','library'].includes(k)));}
    function save(){syncLibrary();localStorage.setItem('sonata_mvp_v1',JSON.stringify(state));scheduleCloudPush();}
    ${block}
    return {cloud,pull:pullCloudProgress,push:pushCloudProgress,signOut:signOutAccount,save,get state(){return state},set state(v){state=v},syncMeta,flush:flushCloudProgress};
  `);
  const toState = snap => ({ ...snap, activeProfile: 'p1', roster: [{ id: 'p1', name: 'Perfil 1', avatar: '🎹' }], library: {} });
  const api = factory({
    Music, fetch, localStorage, window: { SONATA_CONFIG: cfg, scrollY: 0, scrollTo() {} }, cfg, NOTE_BY_LANG: { es: 'solfege', en: 'letter' },
    getSession: () => current, defaultState, state: toState(snapshot || defaultState()), setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; }
  });
  api.state.library = { p1: {} };
  return { api, calls, db, timers, ls, localStorage, dropSession: () => { current = null; } };
}
const cfgHeaders = call => call.init.headers;

// 1. New device signs in and adopts the cloud snapshot (GET shape + headers).
{
  const cloudPayload = Music.progressPayload(full(learner({ xp: 120, completed: { l1: { stars: 3 } } })));
  const env = makeEnv({ row: { payload: cloudPayload, updated_at: '2026-12-11T10:00:00Z' } });
  assert.equal(await env.api.pull(), true);
  assert.equal(env.api.state.xp, 120);
  assert.deepEqual(env.api.state.completed, { l1: { stars: 3 } });
  const get = env.calls[0];
  assert.equal(get.url, `https://abc.supabase.co/rest/v1/user_progress?select=payload,updated_at,active_device_id&user_id=eq.${UID}`);
  assert.equal(cfgHeaders(get).apikey, 'anon-key');
  assert.equal(cfgHeaders(get).Authorization, `Bearer ${jwt()}`);
  assert.equal(env.calls.filter(call => call.init.method === 'POST' && JSON.parse(call.init.body).payload).length, 0, 'nothing to upload when already identical');
  assert.equal(env.api.cloud.readyUid, UID);
  assert.equal(JSON.parse(env.ls.get('sonata_sync_meta')).uid, UID);
}

// 2. Local progress before signing in is merged and uploaded; later saves are debounced.
{
  const cloudPayload = Music.progressPayload(full(learner({ xp: 200, completed: { l1: { stars: 3 } } })));
  const env = makeEnv({ row: { payload: cloudPayload, updated_at: 'x' }, snapshot: learner({ xp: 40, completed: { l2: { stars: 2 } } }) });
  await env.api.pull();
  assert.equal(env.api.state.xp, 200);
  assert.deepEqual(Object.keys(env.api.state.completed).sort(), ['l1', 'l2']);
  const posts = env.calls.filter(call => call.init.method === 'POST' && JSON.parse(call.init.body).payload);
  assert.equal(posts.length, 1);
  assert.equal(posts[0].url, 'https://abc.supabase.co/rest/v1/user_progress?on_conflict=user_id');
  assert.equal(cfgHeaders(posts[0]).Prefer, 'resolution=merge-duplicates,return=minimal');
  assert.equal(cfgHeaders(posts[0])['Content-Type'], 'application/json');
  const body = JSON.parse(posts[0].init.body);
  assert.equal(body.user_id, UID);
  assert.ok(body.updated_at);
  assert.deepEqual(Object.keys(body.payload.library.p1.completed).sort(), ['l1', 'l2']);
  await new Promise(resolve => setTimeout(resolve, 10));
  assert.equal(JSON.parse(env.ls.get('sonata_sync_meta')).dirty, false);

  // A later save schedules a single debounced push.
  env.timers.length = 0;
  env.api.state.xp = 260;
  env.api.save();
  env.api.save();
  assert.ok(env.timers.length >= 1 && env.timers.every(timer => timer.ms === 1800));
  assert.equal(JSON.parse(env.ls.get('sonata_sync_meta')).dirty, true);
  await env.timers[env.timers.length - 1].fn();
  await new Promise(resolve => setTimeout(resolve, 10));
  assert.equal(env.db.row.payload.library.p1.xp, 260);
  // Push folds in what another device uploaded meanwhile.
  env.db.row = { payload: Music.progressPayload(full(learner({ xp: 260, completed: { l1: { stars: 3 }, l2: { stars: 2 }, l9: { stars: 1 } } }))), updated_at: 'y' };
  env.api.state.xp = 300;
  env.api.save();
  await env.api.push();
  assert.equal(env.db.row.payload.library.p1.xp, 300);
  assert.ok(env.db.row.payload.library.p1.completed.l9, 'progress from another device is kept');
}

// 3. No push before the first successful pull (never overwrite the cloud with an empty device).
{
  const env = makeEnv({ row: { payload: Music.progressPayload(full(learner({ xp: 500 }))), updated_at: 'x' } });
  env.api.save();
  assert.equal(await env.api.push(), false);
  assert.equal(env.calls.length, 0);
}

// 4. Guests and offline users never touch the network and keep working.
{
  const env = makeEnv({ session: false });
  env.api.state.xp = 10;
  env.api.save();
  assert.equal(await env.api.pull(), false);
  assert.equal(env.calls.length, 0);
  assert.equal(JSON.parse(env.ls.get('sonata_mvp_v1')).xp, 10);
}
// Offline with a session: pull fails quietly, local progress keeps working and is never lost.
{
  const env = makeEnv({ offline: true, snapshot: learner({ xp: 33 }) });
  assert.equal(await env.api.pull(), false);
  env.api.state.xp = 34;
  env.api.save();
  assert.equal(JSON.parse(env.ls.get('sonata_mvp_v1')).xp, 34);
  assert.equal(await env.api.push(), false);
  assert.equal(env.api.state.xp, 34);
}

// 5. Sign-out removes synced progress from the device, but keeps unsynced progress.
{
  const env = makeEnv({ row: { payload: Music.progressPayload(full(learner({ xp: 80 }))), updated_at: 'x' } });
  await env.api.pull();
  await new Promise(resolve => setTimeout(resolve, 10));
  assert.equal(env.api.state.xp, 80);
  await env.api.signOut();
  assert.equal(env.api.state.xp, 0, 'progress of the account is not left on the device');
  assert.equal(env.ls.get('sonata_sync_meta'), undefined);
  assert.equal(env.ls.has('sb-abc-auth-token'), false);
}
{
  const env = makeEnv({ row: { payload: Music.progressPayload(full(learner({ xp: 80 }))), updated_at: 'x' } });
  await env.api.pull();
  await new Promise(resolve => setTimeout(resolve, 10));
  env.api.state.xp = 95;
  env.api.save();
  env.dropSession(); // push cannot run: nothing is wiped, no data is lost
  await env.api.signOut();
  assert.equal(env.api.state.xp, 95);
}

// 6. Another account's progress is never mixed into a new account.
{
  const other = '99999999-8888-7777-6666-555555555555';
  const env = makeEnv({ uid: other, row: null, store: { sonata_sync_meta: JSON.stringify({ uid: UID, dirty: false }) }, snapshot: learner({ xp: 400, completed: { l1: { stars: 3 } } }) });
  await env.api.pull();
  assert.equal(env.api.state.xp, 0);
  assert.equal(env.calls.filter(call => call.init.method === 'POST' && JSON.parse(call.init.body).payload).length, 0);
  assert.equal(JSON.parse(env.ls.get('sonata_sync_meta')).uid, other);
}

console.log('progress sync tests ok');
