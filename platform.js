/* Sonata · capa de plataforma (web / app nativa con Capacitor).
   En la web (sin window.Capacitor o con isNativePlatform() falso) todas las funciones devuelven
   el comportamiento web de siempre: Stripe, service worker, aviso de instalación y location.origin.
   En Android/iOS: facturación por la tienda (nunca Stripe), inicio de sesión nativo con Google,
   enlace mágico por deep link, botón Atrás, pantalla activa y enlaces externos fuera del WebView.
   Sin secretos: el Client ID de Google y la clave anon de Supabase son públicos. */
(function(root){
  const APP_ID = 'app.pianosonata.sonata';
  const DEEP_LINK = APP_ID + '://auth';
  const PUBLIC_ORIGIN = 'https://pianosonata.app';
  const GOOGLE_WEB_CLIENT_ID = '244362142512-n5omgn2spunnubkcqef8v485636chbrk.apps.googleusercontent.com';
  const PLAY_SUBSCRIPTIONS_URL = 'https://play.google.com/store/account/subscriptions';
  const APP_STORE_SUBSCRIPTIONS_URL = 'https://apps.apple.com/account/subscriptions';
  const KEEP_AWAKE_ROUTES = ['play', 'practice', 'rhythm', 'hands'];
  // Practice screens may rotate (landscape is recommended there); every other screen stays portrait.
  const ROTATE_ROUTES = ['play', 'rhythm', 'hands', 'improv', 'composer'];

  function win(){ return root || {}; }
  function cap(){ return win().Capacitor || null; }
  function isNative(){
    const c = cap();
    try{ return !!(c && typeof c.isNativePlatform === 'function' && c.isNativePlatform()); }catch(e){ return false; }
  }
  function platform(){
    if(!isNative()) return 'web';
    try{ const p = cap().getPlatform(); return p === 'ios' ? 'ios' : p === 'android' ? 'android' : 'web'; }catch(e){ return 'web'; }
  }
  // Plugins nativos: el puente de Capacitor expone registerPlugin(); nunca se tocan en la web.
  const plugins = {};
  function plugin(name){
    if(!isNative()) return null;
    if(plugins[name]) return plugins[name];
    const c = cap();
    const existing = c.Plugins && c.Plugins[name];
    try{ plugins[name] = existing || (typeof c.registerPlugin === 'function' ? c.registerPlugin(name) : null); }catch(e){ plugins[name] = null; }
    return plugins[name];
  }

  // ---- Facturación ----
  // 'stripe' en la web; 'google-play' en Android (Fase 2: Google Play Billing directo); 'app-store' en iOS.
  const billing = {
    provider(){ const p = platform(); return p === 'android' ? 'google-play' : p === 'ios' ? 'app-store' : 'stripe'; },
    allowsWebCheckout(){ return billing.provider() === 'stripe'; },
    storeManaged(){ return billing.provider() !== 'stripe'; },
    manageUrl(){ const p = billing.provider(); return p === 'google-play' ? PLAY_SUBSCRIPTIONS_URL : p === 'app-store' ? APP_STORE_SUBSCRIPTIONS_URL : ''; },
    // Fase 2: aquí se conectará BillingClient (Google Play Billing) vía un plugin propio. En Fase 1 no compra nada.
    async purchase(){ return { ok: false, reason: billing.allowsWebCheckout() ? 'web-checkout' : 'store-billing-pending' }; },
    openManage(){ const url = billing.manageUrl(); return url ? openExternal(url) : Promise.resolve(false); }
  };

  // ---- URLs ----
  function publicOrigin(loc){
    if(isNative()) return PUBLIC_ORIGIN;
    return String(loc && loc.origin || PUBLIC_ORIGIN).replace(/\/$/, '');
  }
  function shareBase(loc){
    if(isNative()) return PUBLIC_ORIGIN + '/app.html';
    return publicOrigin(loc) + String(loc && loc.pathname || '/app.html') + String(loc && loc.search || '');
  }
  function magicLinkRedirect(loc){
    return isNative() ? DEEP_LINK : publicOrigin(loc) + '/app.html';
  }
  // app.pianosonata.sonata://auth#access_token=… → { hash, search } para captureAuthHash().
  function parseDeepLink(url){
    const raw = String(url || '');
    if(raw.toLowerCase().indexOf(DEEP_LINK) !== 0) return null;
    const rest = raw.slice(DEEP_LINK.length);
    if(rest && !/^[/?#]/.test(rest)) return null;
    const hashAt = rest.indexOf('#');
    const beforeHash = hashAt >= 0 ? rest.slice(0, hashAt) : rest;
    const hash = hashAt >= 0 ? rest.slice(hashAt) : '';
    const qAt = beforeHash.indexOf('?');
    const search = qAt >= 0 ? beforeHash.slice(qAt) : '';
    return { hash, search };
  }
  function allowServiceWorker(){ return !isNative(); }
  function allowInstallPrompt(){ return !isNative(); }

  // ---- Enlaces externos ----
  async function openExternal(url){
    const target = String(url || '');
    if(!/^https:\/\//i.test(target)) return false;
    const Browser = plugin('Browser');
    if(Browser){ try{ await Browser.open({ url: target }); return true; }catch(e){} }
    try{ win().open && win().open(target, '_blank', 'noopener'); return true; }catch(e){ return false; }
  }
  // En la app, las páginas del sitio (portada, privacidad, términos, guías) se abren en el navegador
  // con su dirección pública; la app solo empaqueta app.html.
  function externalTarget(href, here){
    let url;
    try{ url = new URL(String(href || ''), here || 'https://localhost/app.html'); }catch(e){ return ''; }
    if(url.protocol !== 'https:' && url.protocol !== 'http:') return '';
    const local = here ? new URL(here).origin : 'https://localhost';
    if(url.origin === local){
      if(/\/app\.html$/i.test(url.pathname)) return '';
      return PUBLIC_ORIGIN + url.pathname + url.search + url.hash;
    }
    return url.protocol === 'https:' ? url.href : '';
  }

  // ---- Pantalla activa ----
  let awake = false;
  function keepAwakeFor(route){ return KEEP_AWAKE_ROUTES.indexOf(String(route || '')) >= 0; }
  function keepAwake(on){
    const want = !!on;
    if(want === awake) return;
    awake = want;
    const K = plugin('KeepAwake');
    if(!K) return;
    try{ const p = want ? K.keepAwake() : K.allowSleep(); if(p && p.catch) p.catch(()=>{}); }catch(e){}
  }

  // ---- Orientación (solo app nativa) ----
  // Menús e inicio fijos en vertical (en horizontal no tienen sitio y el scroll falla); la práctica gira libre
  // y el aviso «Gira el móvil» de app.js sigue igual. En la web no se bloquea nada.
  let orientationMode = '';
  function orientationFor(route){ return ROTATE_ROUTES.indexOf(String(route || '')) >= 0 ? 'any' : 'portrait'; }
  function setOrientation(mode){
    const want = mode === 'any' ? 'any' : 'portrait';
    if(want === orientationMode) return;
    const S = plugin('ScreenOrientation');
    if(!S) return;
    orientationMode = want;
    try{
      const p = want === 'any' ? S.unlock() : S.lock({ orientation: 'portrait' });
      if(p && p.catch) p.catch(() => { orientationMode = ''; });
    }catch(e){ orientationMode = ''; }
  }

  // ---- Háptica (toque suave) ----
  function haptic(){
    const H = plugin('Haptics');
    if(!H) return;
    try{ const p = H.impact({ style: 'LIGHT' }); if(p && p.catch) p.catch(()=>{}); }catch(e){}
  }

  // ---- Inicio de sesión nativo con Google ----
  function idTokenRequest(supabaseUrl, anonKey, idToken, nonce){
    const base = String(supabaseUrl || '').replace(/\/+$/, '');
    if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(base) || !idToken) return null;
    const body = { provider: 'google', id_token: String(idToken) };
    if(nonce) body.nonce = String(nonce);
    return {
      url: base + '/auth/v1/token?grant_type=id_token',
      init: { method: 'POST', headers: { apikey: String(anonKey || ''), Authorization: 'Bearer ' + String(anonKey || ''), 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
    };
  }
  function sessionFromTokenResponse(data, nowMs){
    if(!data || !data.access_token) return null;
    const now = Math.floor((Number.isFinite(nowMs) ? nowMs : Date.now()) / 1000);
    const expiresIn = Number(data.expires_in) > 0 ? Math.floor(Number(data.expires_in)) : 3600;
    const at = Number(data.expires_at);
    const session = {
      access_token: String(data.access_token),
      refresh_token: String(data.refresh_token || ''),
      expires_in: expiresIn,
      expires_at: Number.isFinite(at) && at > 0 ? Math.floor(at) : now + expiresIn,
      token_type: String(data.token_type || 'bearer')
    };
    if(data.user && data.user.id) session.user = { id: String(data.user.id), email: String(data.user.email || ''), user_metadata: data.user.user_metadata || {}, app_metadata: data.user.app_metadata || {} };
    return session;
  }
  function hex(buf){ return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join(''); }
  async function makeNonce(){
    const c = win().crypto;
    if(!c || !c.getRandomValues || !c.subtle) return null;
    const bytes = new Uint8Array(24);
    c.getRandomValues(bytes);
    const raw = hex(bytes.buffer);
    const hashed = hex(await c.subtle.digest('SHA-256', new TextEncoder().encode(raw)));
    return { raw, hashed };
  }
  let socialReady = null;
  function isCancel(err){
    const msg = String(err && (err.code || err.message || err) || '').toLowerCase();
    return /cancel/.test(msg);
  }
  async function nativeGoogleSignIn(cfg, fetchImpl){
    const Social = plugin('SocialLogin');
    if(!Social) { const e = new Error('unavailable'); e.code = 'unavailable'; throw e; }
    if(!socialReady) socialReady = Social.initialize({ google: { webClientId: GOOGLE_WEB_CLIENT_ID } }).catch(err => { socialReady = null; throw err; });
    await socialReady;
    const nonce = await makeNonce().catch(() => null);
    let res;
    try{
      const options = { scopes: ['email', 'profile'] };
      if(nonce) options.nonce = nonce.hashed;
      res = await Social.login({ provider: 'google', options });
    }catch(err){
      const e = new Error(isCancel(err) ? 'cancelled' : 'google');
      e.code = isCancel(err) ? 'cancelled' : 'google';
      throw e;
    }
    const idToken = res && res.result && res.result.idToken;
    const req = idTokenRequest(cfg && cfg.supabaseUrl, cfg && cfg.supabaseAnonKey, idToken, nonce && nonce.raw);
    if(!req){ const e = new Error('google'); e.code = 'google'; throw e; }
    const doFetch = fetchImpl || win().fetch;
    const r = await doFetch(req.url, req.init);
    const data = await r.json().catch(() => null);
    const session = r.ok ? sessionFromTokenResponse(data) : null;
    if(!session){ const e = new Error('google'); e.code = 'google'; throw e; }
    return session;
  }

  // ---- Arranque nativo: deep links, botón Atrás, enlaces externos ----
  const handlers = { back: null, url: null };
  let pendingUrl = '';
  function onBack(fn){ handlers.back = typeof fn === 'function' ? fn : null; }
  function onAuthUrl(fn){
    handlers.url = typeof fn === 'function' ? fn : null;
    if(handlers.url && pendingUrl){ const u = pendingUrl; pendingUrl = ''; deliverUrl(u); }
  }
  function deliverUrl(url){
    const parsed = parseDeepLink(url);
    if(!parsed) return;
    if(handlers.url) handlers.url(parsed);
    else pendingUrl = url;
  }
  function exitApp(){ const App = plugin('App'); if(App){ try{ App.exitApp(); }catch(e){} } }
  function init(){
    if(!isNative()) return;
    const w = win();
    try{ w.document.documentElement.classList.add('native-app', 'native-' + platform()); }catch(e){}
    setOrientation('portrait');
    const App = plugin('App');
    if(App){
      try{
        App.addListener('appUrlOpen', ev => deliverUrl(ev && ev.url));
        App.addListener('backButton', () => {
          const handled = handlers.back ? handlers.back() : false;
          if(!handled) exitApp();
        });
        const launch = App.getLaunchUrl && App.getLaunchUrl();
        if(launch && launch.then) launch.then(r => { if(r && r.url) deliverUrl(r.url); }).catch(()=>{});
      }catch(e){}
    }
    try{
      w.document.addEventListener('click', ev => {
        const a = ev.target && ev.target.closest && ev.target.closest('a[href]');
        if(!a) return;
        const target = externalTarget(a.getAttribute('href'), w.location && w.location.href);
        if(!target) return;
        ev.preventDefault();
        openExternal(target);
      }, true);
    }catch(e){}
  }

  const api = {
    APP_ID, DEEP_LINK, PUBLIC_ORIGIN, GOOGLE_WEB_CLIENT_ID, PLAY_SUBSCRIPTIONS_URL, KEEP_AWAKE_ROUTES, ROTATE_ROUTES,
    isNative, platform, plugin, billing,
    publicOrigin, shareBase, magicLinkRedirect, parseDeepLink, allowServiceWorker, allowInstallPrompt,
    openExternal, externalTarget, keepAwake, keepAwakeFor, orientationFor, setOrientation, haptic,
    idTokenRequest, sessionFromTokenResponse, nativeGoogleSignIn,
    onBack, onAuthUrl, exitApp, init
  };
  if(typeof window !== 'undefined'){ window.SonataPlatform = api; init(); }
  if(typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : {}));
