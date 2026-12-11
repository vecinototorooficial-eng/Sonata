/* Sonata · inicio de sesión con Google (Supabase Auth, flujo implícito).
   Funciones puras: construir la URL de autorización, leer el retorno (#access_token=… o error)
   y limpiar la URL. Sin secretos: el Client Secret vive solo en Supabase. */
(function(){
  const ERROR_KEYS = ['error', 'error_code', 'error_description'];
  const TOKEN_KEYS = ['access_token', 'refresh_token', 'expires_in', 'expires_at', 'token_type', 'provider_token', 'provider_refresh_token', 'type'];
  const MSG = {
    cancelled: 'Cancelaste el inicio de sesión con Google.',
    google: 'No se pudo iniciar sesión con Google. Inténtalo de nuevo.',
    link: 'El enlace de acceso no es válido o ha caducado. Pide uno nuevo.',
    success: 'Sesión iniciada con Google.'
  };
  function redirectUrl(loc){
    const origin = String(loc && loc.origin || '').replace(/\/$/, '');
    let path = String(loc && loc.pathname || '/');
    if(!path.startsWith('/')) path = '/' + path;
    // La portada (/, /index.html) no es la app: volver directamente a /app.html evita un salto y conserva el hash.
    if(path === '/' || path === '/index.html') path = '/app.html';
    return origin + path;
  }
  function authorizeUrl(supabaseUrl, redirect, provider){
    const base = String(supabaseUrl || '').replace(/\/+$/, '');
    if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(base)) return '';
    return `${base}/auth/v1/authorize?provider=${encodeURIComponent(provider || 'google')}&redirect_to=${encodeURIComponent(String(redirect || ''))}`;
  }
  function params(str, lead){
    const s = String(str || '');
    return new URLSearchParams(s.startsWith(lead) ? s.slice(1) : s);
  }
  function parseAuthReturn(hash, search, nowMs){
    const h = params(hash, '#');
    const q = params(search, '?');
    const errSrc = h.get('error') || h.get('error_description') ? h : (q.get('error') || q.get('error_description') ? q : null);
    if(errSrc){
      return {
        type: 'error',
        error: String(errSrc.get('error') || 'server_error').slice(0, 80),
        code: String(errSrc.get('error_code') || '').slice(0, 80),
        description: String(errSrc.get('error_description') || '').replace(/[<>]/g, '').slice(0, 300)
      };
    }
    const access = h.get('access_token') || '';
    if(!access) return null;
    const now = Math.floor((Number.isFinite(nowMs) ? nowMs : Date.now()) / 1000);
    const expiresIn = Number(h.get('expires_in')) > 0 ? Math.floor(Number(h.get('expires_in'))) : 3600;
    const at = Number(h.get('expires_at'));
    return {
      type: 'session',
      session: {
        access_token: access,
        refresh_token: h.get('refresh_token') || '',
        expires_in: expiresIn,
        expires_at: Number.isFinite(at) && at > 0 ? Math.floor(at) : now + expiresIn,
        token_type: h.get('token_type') || 'bearer'
      }
    };
  }
  function hasAuthReturn(hash, search){
    return !!parseAuthReturn(hash, search);
  }
  // Ruta limpia: sin hash (tokens) y sin parámetros de error en la query. El resto de la query se conserva.
  function sanitizedUrl(pathname, search){
    const q = params(search, '?');
    for(const key of ERROR_KEYS.concat(TOKEN_KEYS)) q.delete(key);
    const rest = q.toString();
    return String(pathname || '/') + (rest ? '?' + rest : '');
  }
  function errorMessage(result, viaGoogle){
    if(!result || result.type !== 'error') return '';
    if(result.error === 'access_denied' && viaGoogle) return MSG.cancelled;
    return viaGoogle ? MSG.google : MSG.link;
  }
  const api = { redirectUrl, authorizeUrl, parseAuthReturn, hasAuthReturn, sanitizedUrl, errorMessage, MESSAGES: MSG };
  if(typeof window !== 'undefined') window.SonataOAuth = api;
  if(typeof module !== 'undefined') module.exports = api;
})();
