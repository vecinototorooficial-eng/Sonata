const CACHE = 'sonata-mvp-v78';
const ASSETS = ['./','./index.html','./app.html','./site.css','./site.js','./site-langs.js','./styles.css','./config.js','./app.js','./pitch.js','./music.js','./mic-session.js','./oauth.js','./platform.js','./i18n.js','./i18n-packs.js','./i18n-landing.js','./manifest.webmanifest','./favicon.ico?v=70','./icons/favicon.png?v=70','./icons/icon-192.png?v=70','./icons/icon-512.png?v=70','./icons/maskable-512.png?v=70','./icons/apple-touch-icon.png?v=70','./icons/logo-horizontal.png?v=70','./icons/mano-superpuesta.webp','./images/marketing/home.webp?v=70','./images/marketing/learn.webp?v=70','./images/marketing/songs.webp?v=70','./images/marketing/daily.webp?v=70','./images/marketing/chest.webp?v=70','./images/marketing/rewards.webp?v=70','./images/marketing/shop.webp?v=70','./images/marketing/hands.webp?v=70','./images/marketing/falling.webp?v=70','./images/marketing/rhythm.webp?v=70','./images/marketing/gym.webp?v=70','./images/marketing/es/home.webp?v=70','./images/marketing/es/learn.webp?v=70','./images/marketing/es/songs.webp?v=70','./images/marketing/es/daily.webp?v=70','./images/marketing/es/chest.webp?v=70','./images/marketing/es/rewards.webp?v=70','./images/marketing/es/shop.webp?v=70','./images/marketing/es/hands.webp?v=70','./images/marketing/es/falling.webp?v=70','./images/marketing/es/rhythm.webp?v=70','./images/marketing/es/gym.webp?v=70','./landing/','./landing/index.html','./landing/images/home.png?v=70','./landing/images/practice.png?v=70','./landing/images/songs.png?v=70','./privacy.html','./terms.html','./og.png','./sitemap.xml','./robots.txt'];
const TIMEOUT_MS = 2500;
function cached(req){
  return caches.match(req).then(found=>{
    if(found) return found;
    const url=new URL(req.url);
    if(/\/app\.html$/.test(url.pathname)) return caches.match('./app.html');
    if(/\/landing\/?$/.test(url.pathname)) return caches.match('./landing/index.html');
    if(req.mode==='navigate'||url.pathname.endsWith('/')) return caches.match('./index.html');
    return undefined;
  });
}
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin!==self.location.origin)return;
  if(/\/guides(\/|$)/.test(url.pathname)||/\/guias(\/|$)/.test(url.pathname))return;
  e.respondWith(new Promise(resolve=>{
    let done=false;
    const timer=setTimeout(()=>{
      cached(req).then(found=>{if(found&&!done){done=true;resolve(found);}});
    }, TIMEOUT_MS);
    fetch(req).then(response=>{
      clearTimeout(timer);
      if(response&&response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(req,copy));}
      if(!done){done=true;resolve(response);}
    }).catch(()=>{
      clearTimeout(timer);
      if(done) return;
      cached(req).then(found=>{done=true;resolve(found||new Response('',{status:504,statusText:'offline'}));});
    });
  }));
});
