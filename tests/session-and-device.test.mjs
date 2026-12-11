import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Music = require('../music.js');
const OAuth = require('../oauth.js');
const read = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const app = read('app.js');
const migration = read('supabase/migrations/20261211190000_user_progress_active_device.sql');

// ---------- Migration ----------
assert.match(migration, /alter table public\.user_progress/);
assert.match(migration, /add column if not exists active_device_id text/);
assert.match(migration, /add column if not exists active_device_updated_at timestamptz/);
assert.doesNotMatch(migration, /to anon|grant .* to public|disable row level security|drop policy|delete on/i);

// ---------- Wiring in app.js ----------
assert.match(app, /fetch\([^\n]*\/auth\/v1\/token\?grant_type=refresh_token/);
assert.match(app, /body:JSON\.stringify\(\{refresh_token:used\}\)/);
assert.match(app, /\/auth\/v1\/logout\?scope=others/);
assert.match(app, /localStorage\.getItem\(DEVICE_KEY\)/);
assert.match(app, /crypto\.randomUUID/);
assert.match(app, /document\.addEventListener\('visibilitychange',\(\)=>\{[\s\S]*?scheduleSessionRefresh\(\)[\s\S]*?checkActiveDevice\(\)/);
assert.match(app, /window\.addEventListener\('online',/);
assert.match(app, /setInterval\(\(\)=>\{[^}]*checkActiveDevice\(\);\s*\},60000\)/);
for (const name of ['refreshEntitlement', 'startCheckout', 'pullCloudProgress', 'pushCloudProgress']) {
  const at = app.indexOf(`async function ${name}(`);
  assert.ok(at > 0, name);
  const body = app.slice(at, at + 2600);
  assert.match(body, /ensureFreshSession\(\)|freshAccessToken\(\)/, `${name} refreshes the session first`);
}
assert.match(read('service-worker.js'), /sonata-mvp-v77/);

// ---------- Pieces of app.js under test ----------
const cut = (from, to) => {
  const a = app.indexOf(from);
  const b = app.indexOf(to, a);
  assert.ok(a > 0 && b > a, `${from} .. ${to}`);
  return app.slice(a, b);
};
const authBlock = cut('  function accountsOn(){', '  function accountCard(){');
const tokenBlock = cut('  function accessToken(){', '  async function startCheckout(){');
const syncBlock = cut('  async function refreshEntitlement(){', '  function getLesson');
const constants = [app.match(/  const SYNC_META_KEY = [^\n]*/)[0], app.match(/  const DEVICE_KEY = [^\n]*/)[0], app.match(/  const CLAIM_KEY = [^\n]*/)[0], app.match(/  const cloud = [^\n]*/)[0]].join('\n');

const b64 = value => Buffer.from(JSON.stringify(value)).toString('base64url');
const nowSec = () => Math.floor(Date.now() / 1000);
const UID = '11111111-2222-3333-4444-555555555555';
let jti = 0;
const jwt = (uid, sid, exp) => `${b64({ alg: 'none' })}.${b64({ sub: uid, email: 'me@x.com', session_id: sid, exp, jti: ++jti })}.sig`;
const tick = () => new Promise(resolve => setImmediate(resolve));
const learner = extra => ({ xp: 0, coins: 0, completed: {}, chests: {}, songScores: {}, ownedSkins: ['classic'], favourites: [], userSongs: [], projects: [], practiceDays: [], practiceLog: {}, streak: 0, bestStreak: 0, ...extra });

// ---------- Fake Supabase (auth with rotating refresh tokens + user_progress + entitlements) ----------
function makeServer() {
  const srv = { rows: {}, sessions: new Map(), refresh: new Map(), calls: [], tokenCalls: 0, tokenDelay: 0, tokenStatus: 0, logoutStatus: 204, entitlements: {}, seq: 0 };
  srv.login = (uid = UID, ttl = 3600) => {
    const sid = `s${++srv.seq}`;
    const session = { id: sid, uid, revoked: false, refreshToken: `r${srv.seq}-0`, ttl };
    srv.sessions.set(sid, session);
    srv.refresh.set(session.refreshToken, { session, used: false });
    return srv.issue(session);
  };
  srv.issue = session => {
    const exp = nowSec() + session.ttl;
    return { access_token: jwt(session.uid, session.id, exp), refresh_token: session.refreshToken, expires_in: session.ttl, expires_at: exp, token_type: 'bearer', user: { id: session.uid, email: 'me@x.com' } };
  };
  const decode = token => { try { return JSON.parse(Buffer.from(String(token).split('.')[1], 'base64url').toString()); } catch (e) { return null; } };
  const bearer = init => decode(String((init.headers || {}).Authorization || '').replace('Bearer ', ''));
  const resp = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body });
  srv.fetch = async (url, init = {}) => {
    url = String(url);
    srv.calls.push({ url, init });
    if (srv.offline) throw new TypeError('Failed to fetch');
    if (url.includes('/auth/v1/token?grant_type=refresh_token')) {
      srv.tokenCalls++;
      assert.equal(init.headers.apikey, 'anon-key');
      assert.equal(init.headers['Content-Type'], 'application/json');
      if (srv.tokenDelay) await new Promise(resolve => setTimeout(resolve, srv.tokenDelay));
      if (srv.tokenStatus) return resp(srv.tokenStatus, { error: 'x' });
      const entry = srv.refresh.get(JSON.parse(init.body).refresh_token);
      if (!entry || entry.used || entry.session.revoked) return resp(400, { error: 'invalid_grant', error_description: 'Invalid Refresh Token' });
      entry.used = true;
      const session = entry.session;
      session.refreshToken = `r${session.id.slice(1)}-${Number(session.refreshToken.split('-')[1]) + 1}`;
      srv.refresh.set(session.refreshToken, { session, used: false });
      return resp(200, srv.issue(session));
    }
    const claims = bearer(init);
    if (url.includes('/auth/v1/logout?scope=others')) {
      if (srv.logoutStatus === 0) throw new TypeError('network');
      if (srv.logoutStatus >= 400) return resp(srv.logoutStatus, {});
      srv.sessions.forEach(session => { if (session.uid === claims.sub && session.id !== claims.session_id) session.revoked = true; });
      return resp(204, null);
    }
    if (!claims || claims.exp <= nowSec()) return resp(401, { message: 'JWT expired' });
    if (url.includes('/rest/v1/entitlements')) return resp(200, srv.entitlements[claims.sub] ? [srv.entitlements[claims.sub]] : []);
    if (url.includes('/rest/v1/user_progress')) {
      if (init.method === 'POST') {
        const body = JSON.parse(init.body);
        assert.equal(body.user_id, claims.sub, 'RLS: only own row');
        const row = srv.rows[claims.sub] || { payload: {}, updated_at: 't0', active_device_id: null };
        srv.rows[claims.sub] = { ...row, ...Object.fromEntries(Object.entries(body).filter(([k]) => k !== 'user_id')) };
        return resp(201, []);
      }
      const row = srv.rows[claims.sub];
      const select = new URL(url).searchParams.get('select').split(',');
      return resp(200, row ? [Object.fromEntries(select.map(key => [key, row[key] === undefined ? null : row[key]]))] : []);
    }
    throw new Error(`unexpected ${url}`);
  };
  srv.posts = predicate => srv.calls.filter(call => call.init.method === 'POST' && call.url.includes('/rest/v1/user_progress') && predicate(JSON.parse(call.init.body)));
  return srv;
}

function makeDevice(srv, { name = 'A', store = {}, visible = 'visible' } = {}) {
  const ls = new Map(Object.entries(store));
  const localStorage = { getItem: key => (ls.has(key) ? ls.get(key) : null), setItem: (key, value) => ls.set(key, String(value)), removeItem: key => ls.delete(key) };
  const timers = [];
  const events = { toasts: [], navigations: [], headers: 0 };
  const doc = { visibilityState: visible };
  const loc = { hash: '', pathname: '/app.html', search: '' };
  const cfg = { accounts: true, payments: true, supabaseUrl: 'https://abc.supabase.co', supabaseAnonKey: 'anon-key' };
  const defaultState = () => learner({});
  const factory = new Function('deps', `
    const {Music,fetch,localStorage,window,document,location,history,NOTE_BY_LANG,events}=deps;
    ${constants}
    const defaultState=deps.defaultState;
    let state=deps.state, route='home', activity=null;
    const setTimeout=deps.setTimeout, clearTimeout=deps.clearTimeout;
    const navigate=r=>events.navigations.push(r), toast=(m,c,ms)=>events.toasts.push({m,ms}), syncHeader=()=>{events.headers++;};
    const hydrateLearner=x=>({...defaultState(),...(x||{})});
    const settleWelcome=x=>x;
    const blankProfiles=p=>({...p,activeProfile:'p1',roster:[{id:'p1',name:'Perfil 1',avatar:'🎹'}],library:{p1:{...p}}});
    function syncLibrary(){state.library=state.library||{};state.library[state.activeProfile]=Object.fromEntries(Object.entries(state).filter(([k])=>!['activeProfile','roster','library'].includes(k)));}
    function save(){syncLibrary();localStorage.setItem('sonata_mvp_v1',JSON.stringify(state));scheduleCloudPush();}
    ${authBlock}
    ${tokenBlock}
    ${syncBlock}
    return {cloud,authFlight,readAuthSession,readAuthRaw,captureAuthHash,ensureFreshSession,scheduleSessionRefresh,refreshEntitlement,pull:pullCloudProgress,push:pushCloudProgress,flush:flushCloudProgress,check:checkActiveDevice,signOut:signOutAccount,deviceId,save,accessToken,setRoute(r){route=r},get state(){return state},set state(v){state=v}};
  `);
  const api = factory({
    Music, fetch: srv.fetch, localStorage, events, document: doc, location: loc,
    window: { SONATA_CONFIG: cfg, SonataOAuth: OAuth, scrollY: 0, scrollTo() {} }, history: { replaceState() {} }, NOTE_BY_LANG: { es: 'solfege', en: 'letter' },
    defaultState, state: { ...defaultState(), activeProfile: 'p1', roster: [{ id: 'p1', name: 'Perfil 1', avatar: '🎹' }], library: {} },
    setTimeout: (fn, ms) => { const t = { fn, ms, cleared: false }; timers.push(t); return t; }, clearTimeout: t => { if (t && typeof t === 'object') t.cleared = true; }
  });
  const KEY = 'sb-abc-auth-token';
  const device = {
    name, api, ls, timers, events, doc, loc,
    stored: () => JSON.parse(ls.get(KEY) || 'null'),
    // Completes a magic-link sign-in on this device (what the redirect to /app.html does).
    async magicLink(uid = UID) {
      const s = srv.login(uid);
      loc.hash = `#access_token=${s.access_token}&refresh_token=${s.refresh_token}&expires_in=${s.expires_in}&token_type=bearer`;
      api.captureAuthHash();
      loc.hash = '';
      return s;
    },
    setStored(patch) { ls.set(KEY, JSON.stringify({ ...device.stored(), ...patch })); },
    activeTimers: () => timers.filter(t => !t.cleared)
  };
  return device;
}

// 1. Magic-link return persists refresh_token and expires_at, and marks a fresh login to claim the account.
{
  const srv = makeServer();
  const d = makeDevice(srv);
  const s = await d.magicLink();
  const stored = d.stored();
  assert.equal(stored.access_token, s.access_token);
  assert.equal(stored.refresh_token, s.refresh_token);
  assert.equal(stored.expires_in, 3600);
  assert.ok(Math.abs(stored.expires_at - (nowSec() + 3600)) <= 2);
  assert.equal(d.ls.get('sonata_claim_device'), '1');
  assert.ok(d.api.readAuthSession());
}

// 2. A token with more than 60 s left is returned as is (no network).
{
  const srv = makeServer();
  const d = makeDevice(srv);
  const s = await d.magicLink();
  assert.equal(await d.api.ensureFreshSession(), s.access_token);
  assert.equal(srv.calls.length, 0);
}

// 3. Expired / about to expire: refreshed, rotated refresh_token + expires_at + user persisted.
for (const left of [-3600, -1, 30, 59]) {
  const srv = makeServer();
  const d = makeDevice(srv);
  const s = await d.magicLink();
  d.setStored({ expires_at: nowSec() + left });
  assert.equal(left <= 0, d.api.readAuthSession() === null, 'an expired token is not treated as a session until refreshed');
  const token = await d.api.ensureFreshSession();
  assert.equal(srv.tokenCalls, 1);
  assert.notEqual(token, s.access_token);
  const stored = d.stored();
  assert.equal(stored.access_token, token);
  assert.notEqual(stored.refresh_token, s.refresh_token, 'rotated refresh token is stored');
  assert.match(stored.refresh_token, /^r1-1$/);
  assert.ok(stored.expires_at > nowSec() + 3000);
  assert.deepEqual(stored.user, { id: UID, email: 'me@x.com' });
  assert.ok(d.api.readAuthSession());
  const call = srv.calls[0];
  assert.equal(call.url, 'https://abc.supabase.co/auth/v1/token?grant_type=refresh_token');
  assert.equal(call.init.method, 'POST');
  assert.deepEqual(JSON.parse(call.init.body), { refresh_token: s.refresh_token });
  // Next call uses the new token with no further request, and the following rotation uses the rotated token.
  assert.equal(await d.api.ensureFreshSession(), token);
  assert.equal(srv.tokenCalls, 1);
  d.setStored({ expires_at: nowSec() + 5 });
  await d.api.ensureFreshSession();
  assert.equal(d.stored().refresh_token, 'r1-2');
}

// 4. Single flight: parallel callers share one request (a second use would burn the rotated token).
{
  const srv = makeServer();
  srv.tokenDelay = 15;
  const d = makeDevice(srv);
  await d.magicLink();
  d.setStored({ expires_at: nowSec() - 10 });
  srv.entitlements[UID] = { status: 'active', plan: 'year', trial_end: null, current_period_end: new Date(Date.now() + 86400000 * 300).toISOString() };
  const results = await Promise.all([d.api.ensureFreshSession(), d.api.ensureFreshSession(), d.api.refreshEntitlement(), d.api.pull(), d.api.ensureFreshSession()]);
  assert.equal(srv.tokenCalls, 1, 'one refresh for all parallel callers');
  assert.equal(results[0], results[1]);
  assert.equal(results[0], results[4]);
  assert.ok(d.api.readAuthSession(), 'session survives');
  assert.equal(d.api.state.entitlement.status, 'active', 'entitlement fetched with the refreshed token');
  assert.equal(d.api.cloud.readyUid, UID);
  assert.equal(d.api.authFlight.promise, null);
}

// 5. Offline keeps the session (no wipe); a still-valid token keeps working, an expired one is retried later.
{
  const srv = makeServer();
  const d = makeDevice(srv);
  const s = await d.magicLink();
  d.api.state.entitlement = { status: 'active', plan: 'year', until: Date.now() + 1e9 };
  srv.offline = true;
  d.setStored({ expires_at: nowSec() + 20 });
  assert.equal(await d.api.ensureFreshSession(), s.access_token, 'token still valid for 20 s is used while offline');
  d.setStored({ expires_at: nowSec() - 20 });
  assert.equal(await d.api.ensureFreshSession(), '');
  assert.equal(d.stored().refresh_token, s.refresh_token, 'session kept for when the network returns');
  assert.ok(d.api.state.entitlement, 'entitlement not wiped by a network failure');
  assert.ok(d.activeTimers().length >= 1, 'a retry is scheduled');
  assert.deepEqual(d.events.toasts, []);
  srv.offline = false;
  const token = await d.api.ensureFreshSession();
  assert.ok(token && token !== s.access_token);
  assert.ok(d.api.readAuthSession());
  // 5xx / 429 are transient too.
  srv.tokenStatus = 503;
  d.setStored({ expires_at: nowSec() - 5 });
  assert.equal(await d.api.ensureFreshSession(), '');
  assert.ok(d.stored().refresh_token);
  srv.tokenStatus = 429;
  assert.equal(await d.api.ensureFreshSession(), '');
  assert.ok(d.stored().refresh_token);
}

// 6. Revoked / invalid refresh token (400 / 401): clean sign-out without crashing.
for (const status of [400, 401]) {
  const srv = makeServer();
  const d = makeDevice(srv);
  await d.magicLink();
  d.api.state.entitlement = { status: 'active', plan: 'year', until: Date.now() + 1e9 };
  d.setStored({ expires_at: nowSec() - 5 });
  srv.tokenStatus = status;
  assert.equal(await d.api.ensureFreshSession(), '');
  assert.equal(d.ls.has('sb-abc-auth-token'), false);
  assert.equal(d.api.state.entitlement, null);
  assert.equal(d.api.cloud.readyUid, '');
  assert.equal(d.events.toasts.length, 1);
  assert.equal(await d.api.ensureFreshSession(), '', 'no session, no request');
  assert.equal(srv.tokenCalls, 1);
}
// 6b. Another tab rotated the token while we were refreshing: its tokens are used, not wiped.
{
  const srv = makeServer();
  const d = makeDevice(srv);
  const s = await d.magicLink();
  d.setStored({ expires_at: nowSec() - 5 });
  srv.tokenStatus = 400;
  const other = { access_token: jwt(UID, 's1', nowSec() + 3600), refresh_token: 'r1-9', expires_at: nowSec() + 3600 };
  const originalFetch = srv.fetch;
  const pending = d.api.ensureFreshSession();
  d.setStored(other);
  assert.equal(await pending, other.access_token);
  assert.equal(d.stored().refresh_token, 'r1-9');
  assert.notEqual(other.refresh_token, s.refresh_token);
  assert.ok(originalFetch);
}
// 6c. Signing out while a refresh is in flight does not resurrect the session.
{
  const srv = makeServer();
  srv.tokenDelay = 10;
  const d = makeDevice(srv);
  await d.magicLink();
  d.setStored({ expires_at: nowSec() - 5 });
  const pending = d.api.ensureFreshSession();
  d.ls.delete('sb-abc-auth-token');
  assert.equal(await pending, '');
  assert.equal(d.ls.has('sb-abc-auth-token'), false);
}

// 7. Proactive refresh timer: armed before expiry while visible, never while hidden, re-armed after a refresh.
{
  const srv = makeServer();
  const d = makeDevice(srv);
  await d.magicLink();
  d.api.scheduleSessionRefresh();
  let timers = d.activeTimers();
  assert.equal(timers.length, 1);
  assert.ok(timers[0].ms > 3300 * 1000 && timers[0].ms <= 3510 * 1000, `fires ~90 s before expiry (${timers[0].ms})`);
  await timers[0].fn();
  assert.equal(srv.tokenCalls, 1, 'timer forces a refresh although the token is still valid');
  assert.equal(d.activeTimers().length, 1, 'next refresh armed');
  d.doc.visibilityState = 'hidden';
  d.api.scheduleSessionRefresh();
  assert.equal(d.activeTimers().length, 0);
  d.doc.visibilityState = 'visible';
  const guest = makeDevice(makeServer());
  guest.api.scheduleSessionRefresh();
  assert.equal(guest.activeTimers().length, 0);
}

// 8. Fresh login claims the account for this device and revokes the other sessions.
{
  const srv = makeServer();
  const a = makeDevice(srv, { name: 'A' });
  const sA = await a.magicLink();
  assert.equal(await a.api.pull(), true);
  const claim = srv.posts(body => body.active_device_id)[0];
  assert.ok(claim, 'claim written to user_progress');
  const claimBody = JSON.parse(claim.init.body);
  assert.equal(claimBody.user_id, UID);
  assert.equal(claimBody.active_device_id, a.api.deviceId());
  assert.ok(claimBody.active_device_updated_at);
  assert.equal(claim.init.headers.Authorization, `Bearer ${a.stored().access_token}`);
  assert.equal(srv.rows[UID].active_device_id, a.api.deviceId());
  assert.equal(a.ls.has('sonata_claim_device'), false, 'claim flag consumed');
  assert.equal(a.api.cloud.deviceOwned, true);
  assert.equal(a.api.cloud.readyUid, UID);
  const logout = srv.calls.find(call => call.url.endsWith('/auth/v1/logout?scope=others'));
  assert.ok(logout && logout.init.method === 'POST');
  assert.equal(logout.init.headers.Authorization, `Bearer ${sA.access_token}`);
  assert.equal(logout.init.headers.apikey, 'anon-key');
  assert.equal(a.ls.get('sonata_device_id'), a.api.deviceId(), 'device id persisted');
  assert.match(a.api.deviceId(), /^[0-9a-f-]{8,80}$/);
}

// 9. Same device keeps syncing normally: no new claim, pushes go through.
{
  const srv = makeServer();
  const a = makeDevice(srv);
  await a.magicLink();
  await a.api.pull();
  const claims = () => srv.posts(body => body.active_device_id).length;
  assert.equal(claims(), 1);
  a.api.state.xp = 77;
  a.api.save();
  assert.equal(await a.api.push(), true);
  assert.equal(srv.rows[UID].payload.library.p1.xp, 77);
  assert.equal(srv.rows[UID].active_device_id, a.api.deviceId(), 'push does not touch the owner');
  assert.equal(await a.api.pull(), true);
  assert.equal(await a.api.check(), 'ok');
  assert.equal(claims(), 1);
  assert.equal(a.events.toasts.length, 0);
}

// 10. Another device takes over: the old one is displaced (session + entitlement cleared, notice, nothing uploaded).
{
  const srv = makeServer();
  srv.entitlements[UID] = { status: 'active', plan: 'year', trial_end: null, current_period_end: new Date(Date.now() + 86400000 * 300).toISOString() };
  const a = makeDevice(srv, { name: 'A' });
  const b = makeDevice(srv, { name: 'B' });
  await a.magicLink();
  await a.api.pull();
  await a.api.refreshEntitlement();
  assert.equal(a.api.state.entitlement.status, 'active');
  a.api.state.xp = 10;
  a.api.save();
  await a.api.push();
  const aDevice = a.api.deviceId();

  await b.magicLink();
  assert.equal(await b.api.pull(), true);
  assert.notEqual(a.api.deviceId(), b.api.deviceId());
  assert.equal(srv.rows[UID].active_device_id, b.api.deviceId());
  b.api.state.xp = 500;
  b.api.save();
  await b.api.push();
  const cloudBefore = JSON.stringify(srv.rows[UID]);

  // A has unsynced progress, then detects the displacement.
  a.api.state.xp = 11;
  a.api.save();
  const postsBefore = srv.calls.filter(call => call.init.method === 'POST').length;
  const toastsBefore = a.events.toasts.length;
  assert.equal(await a.api.check(), 'displaced');
  assert.equal(a.ls.has('sb-abc-auth-token'), false, 'session cleared');
  assert.equal(a.api.state.entitlement, null, 'Premium locked again');
  assert.equal(a.api.cloud.readyUid, '');
  assert.equal(a.api.cloud.deviceOwned, false);
  assert.equal(a.events.toasts.length, toastsBefore + 1);
  assert.equal(a.events.toasts.at(-1).m, 'Tu cuenta se abrió en otro dispositivo. Vuelve a iniciar sesión aquí si quieres usarla en este.');
  assert.ok(a.events.toasts.at(-1).ms >= 6000, 'notice stays long enough to read');
  assert.ok(a.events.headers >= 1 && a.events.navigations.includes('home'), 're-rendered');
  assert.equal(a.api.readAuthSession(), null);
  // Nothing from A can overwrite the new device's cloud state.
  assert.equal(await a.api.push(), false);
  assert.equal(await a.api.pull(), false);
  a.api.flush();
  await tick();
  assert.equal(JSON.stringify(srv.rows[UID]), cloudBefore);
  assert.equal(srv.calls.filter(call => call.init.method === 'POST').length, postsBefore);
  assert.equal(srv.rows[UID].active_device_id, b.api.deviceId());
  assert.notEqual(srv.rows[UID].active_device_id, aDevice);
  assert.equal(srv.rows[UID].payload.library.p1.xp, 500);
  // Device B stays active and keeps Premium.
  assert.equal(await b.api.check(), 'ok');
  assert.equal(b.events.toasts.length, 0);
}

// 11. Displacement is also caught right before a push (stale cloud owner), and keepalive flushes are blocked once displaced.
{
  const srv = makeServer();
  const a = makeDevice(srv);
  await a.magicLink();
  await a.api.pull();
  srv.rows[UID].active_device_id = 'another-device-id-123';
  a.api.state.xp = 42;
  a.api.save();
  const before = JSON.stringify(srv.rows[UID]);
  assert.equal(await a.api.push(), false);
  assert.equal(JSON.stringify(srv.rows[UID]), before, 'push aborted before writing');
  assert.equal(a.ls.has('sb-abc-auth-token'), false);
  assert.equal(a.events.toasts.length, 1);
}
{
  const srv = makeServer();
  const a = makeDevice(srv);
  await a.magicLink();
  await a.api.pull();
  a.api.state.xp = 5;
  a.api.save();
  a.api.cloud.deviceOwned = false; // e.g. never confirmed in this page session
  const before = srv.calls.length;
  assert.equal(await a.api.push({ keepalive: true }), false);
  assert.equal(srv.calls.length, before);
}

// 12. Legacy accounts (no owner yet) are claimed by the first device that syncs, without revoking sessions; the next one is displaced.
{
  const srv = makeServer();
  srv.rows[UID] = { payload: Music.progressPayload({ activeProfile: 'p1', roster: [{ id: 'p1', name: 'Perfil 1', avatar: '🎹' }], library: { p1: learner({ xp: 9 }) } }), updated_at: 'x', active_device_id: null };
  const a = makeDevice(srv, { name: 'A' });
  const b = makeDevice(srv, { name: 'B' });
  const sA = srv.login();
  a.ls.set('sb-abc-auth-token', JSON.stringify(sA));
  const sB = srv.login();
  b.ls.set('sb-abc-auth-token', JSON.stringify(sB));
  assert.equal(await a.api.pull(), true);
  assert.equal(srv.rows[UID].active_device_id, a.api.deviceId());
  assert.equal(srv.calls.filter(call => call.url.includes('logout')).length, 0, 'no revocation without a fresh login');
  assert.equal(await b.api.pull(), false);
  assert.equal(b.ls.has('sb-abc-auth-token'), false);
  assert.equal(b.events.toasts.length, 1);
  assert.equal(srv.rows[UID].payload.library.p1.xp, 9, 'cloud progress untouched');
}

// 13. Server-side revocation: logout?scope=others makes the old device fail its next refresh, which signs it out quietly (no crash).
{
  const srv = makeServer();
  const a = makeDevice(srv, { name: 'A' });
  const b = makeDevice(srv, { name: 'B' });
  await a.magicLink();
  await a.api.pull();
  await b.magicLink();
  await b.api.pull();
  assert.equal(srv.sessions.get('s1').revoked, true);
  assert.equal(srv.sessions.get('s2').revoked, false);
  a.setStored({ expires_at: nowSec() - 5 });
  assert.equal(await a.api.ensureFreshSession(), '');
  assert.equal(a.ls.has('sb-abc-auth-token'), false);
  assert.ok(b.api.readAuthSession(), 'new device keeps its session');
}

// 14. The login never breaks if the revoke call or the claim hits trouble.
for (const logoutStatus of [500, 404, 0]) {
  const srv = makeServer();
  srv.logoutStatus = logoutStatus;
  const a = makeDevice(srv);
  await a.magicLink();
  assert.equal(await a.api.pull(), true, `logout=${logoutStatus}`);
  assert.equal(srv.rows[UID].active_device_id, a.api.deviceId());
  assert.ok(a.api.readAuthSession());
}
{
  const srv = makeServer();
  const a = makeDevice(srv);
  await a.magicLink();
  srv.offline = true;
  assert.equal(await a.api.pull(), false);
  assert.equal(a.ls.get('sonata_claim_device'), '1', 'claim retried later');
  assert.ok(a.api.readAuthSession(), 'offline never signs out');
  srv.offline = false;
  assert.equal(await a.api.pull(), true);
  assert.equal(srv.rows[UID].active_device_id, a.api.deviceId());
}

// 15. A fresh login on a displaced device takes the account back (and displaces the other one).
{
  const srv = makeServer();
  const a = makeDevice(srv, { name: 'A' });
  const b = makeDevice(srv, { name: 'B' });
  await a.magicLink(); await a.api.pull();
  await b.magicLink(); await b.api.pull();
  assert.equal(await a.api.check(), 'displaced');
  await a.magicLink(); // signs in again on A
  assert.equal(await a.api.pull(), true);
  assert.equal(srv.rows[UID].active_device_id, a.api.deviceId());
  assert.equal(await b.api.check(), 'displaced');
}

// 16. Sign-out clears the pending claim and timers; a different account on the same device claims its own row.
{
  const srv = makeServer();
  const a = makeDevice(srv);
  await a.magicLink();
  a.api.scheduleSessionRefresh();
  await a.api.signOut();
  assert.equal(a.ls.has('sonata_claim_device'), false);
  assert.equal(a.activeTimers().length, 0);
  assert.equal(a.api.cloud.deviceOwned, false);
  const other = '99999999-8888-7777-6666-555555555555';
  await a.magicLink(other);
  assert.equal(await a.api.pull(), true);
  assert.equal(srv.rows[other].active_device_id, a.api.deviceId());
  assert.equal(srv.rows[UID], undefined);
}

// 17. Guests never touch the network.
{
  const srv = makeServer();
  const g = makeDevice(srv);
  assert.equal(await g.api.ensureFreshSession(), '');
  assert.equal(await g.api.pull(), false);
  assert.equal(await g.api.check(), 'none');
  assert.equal(srv.calls.length, 0);
}

// Google OAuth return: same session shape as the magic link (keeps Supabase's expires_at), claims the device, then the same pull flow.
{
  const srv = makeServer();
  const d = makeDevice(srv);
  const s = srv.login(UID);
  const at = nowSec() + 3000;
  d.loc.hash = `#access_token=${s.access_token}&expires_at=${at}&expires_in=3000&provider_token=ya29.secret&refresh_token=${s.refresh_token}&token_type=bearer`;
  const fresh = d.api.captureAuthHash();
  assert.equal(fresh.access_token, s.access_token);
  const stored = d.stored();
  assert.equal(stored.refresh_token, s.refresh_token);
  assert.equal(stored.expires_at, at);
  assert.ok(!('provider_token' in stored));
  assert.equal(d.ls.get('sonata_claim_device'), '1');
  assert.ok(await d.api.pull());
  assert.equal(srv.rows[UID].active_device_id, d.api.deviceId());
  assert.ok(srv.calls.some(call => call.url.includes('/auth/v1/logout?scope=others')));
}
// OAuth error return: nothing stored, a localized message is queued.
{
  const srv = makeServer();
  const d = makeDevice(srv);
  d.loc.search = '?error=access_denied&error_description=denied';
  assert.equal(d.api.captureAuthHash(), null);
  assert.equal(d.stored(), null);
  d.timers.filter(t => !t.cleared && t.ms === 300).forEach(t => t.fn());
  assert.equal(d.events.toasts.at(-1).m, 'El enlace de acceso no es válido o ha caducado. Pide uno nuevo.');
}

console.log('session and device tests ok');
