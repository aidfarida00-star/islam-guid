const V='coran-v28';
const SHELL=['./','index.html','app.js','adhan.min.js','manifest.json','icon-192.png','icon-512.png','quran_fr.json','quran_en.json','quran.json','quran_transliteration.json'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!=='coran-extra').map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(req.headers.get('range')||/\.mp3$/.test(url.pathname))return; // audio : réseau direct
  if(url.origin===location.origin){
    // réseau d'abord pour avoir les mises à jour, cache si hors ligne
    e.respondWith(fetch(req,{cache:'no-cache'}).then(r=>{if(r.ok){const c=r.clone();caches.open(V).then(x=>x.put(req,c))}return r}).catch(()=>caches.match(req,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))));
    return;
  }
  if(/fonts\.(googleapis|gstatic)\.com|cdnjs\.cloudflare\.com|quranenc\.com|api\.quran\.com|cdn\.jsdelivr\.net/.test(url.host)){
    e.respondWith(caches.open('coran-extra').then(c=>c.match(req).then(hit=>{const net=fetch(req).then(r=>{if(r.ok||r.type==='opaque')c.put(req,r.clone());return r}).catch(()=>hit);return hit||net})));
  }
});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window'}).then(cs=>cs.length?cs[0].focus():self.clients.openWindow('./#priere')))});
