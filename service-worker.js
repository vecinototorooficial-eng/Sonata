const CACHE = 'sonata-mvp-v30.3';
const ASSETS = ['./','./index.html','./styles.css','./app.js','./pitch.js','./music.js','./mic-session.js','./i18n.js','./i18n-packs.js','./i18n-landing.js','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png','./icons/maskable-512.png','./icons/mano-superpuesta.webp','./landing/','./landing/index.html','./landing/images/home.png','./landing/images/practice.png','./landing/images/songs.png','./privacy.html','./terms.html','./og.png','./sitemap.xml','./robots.txt'];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET'||new URL(req.url).origin!==self.location.origin)return;
  e.respondWith(fetch(req).then(response=>{
    if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(req,copy));}
    return response;
  }).catch(()=>caches.match(req).then(cached=>{
    if(cached) return cached;
    const url=new URL(req.url);
    if(/\/landing\/$/.test(url.pathname)) return caches.match('./landing/index.html');
    return caches.match('./index.html');
  })));
});
