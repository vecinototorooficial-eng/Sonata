const CACHE = 'sonata-mvp-v67';
const ASSETS = ['./','./index.html','./app.html','./site.css','./site.js','./site-langs.js','./styles.css','./config.js','./app.js','./pitch.js','./music.js','./mic-session.js','./i18n.js','./i18n-packs.js','./i18n-landing.js','./manifest.webmanifest','./icons/favicon.png','./icons/icon-192.png','./icons/icon-512.png','./icons/maskable-512.png','./icons/apple-touch-icon.png','./icons/logo-horizontal.png','./icons/mano-superpuesta.webp','./images/marketing/home.webp','./images/marketing/learn.webp','./images/marketing/songs.webp','./images/marketing/daily.webp','./images/marketing/chest.webp','./images/marketing/rewards.webp','./images/marketing/shop.webp','./images/marketing/hands.webp','./images/marketing/falling.webp','./images/marketing/rhythm.webp','./images/marketing/gym.webp','./images/marketing/es/home.webp','./images/marketing/es/learn.webp','./images/marketing/es/songs.webp','./images/marketing/es/daily.webp','./images/marketing/es/chest.webp','./images/marketing/es/rewards.webp','./images/marketing/es/shop.webp','./images/marketing/es/hands.webp','./images/marketing/es/falling.webp','./images/marketing/es/rhythm.webp','./images/marketing/es/gym.webp','./landing/','./landing/index.html','./landing/images/home.png','./landing/images/practice.png','./landing/images/songs.png','./privacy.html','./terms.html','./og.png','./sitemap.xml','./robots.txt'];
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
