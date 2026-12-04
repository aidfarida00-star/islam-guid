const V='coran-v39';
const SHELL=['./','index.html','app.js','adhan.min.js','manifest.json','icon-192.png','icon-512.png','quran_fr.json','quran_en.json','quran.json','quran_transliteration.json'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!=='coran-extra'&&k!=='coran-audio').map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
// renvoie la partie demandée d'un fichier audio téléchargé (le lecteur demande souvent un morceau)
async function ranged(res,range){
  if(!range||res.type==='opaque')return res;
  const m=/bytes=(\d*)-(\d*)/.exec(range);const buf=await res.arrayBuffer();const len=buf.byteLength;
  if(!m)return new Response(buf,{status:200,headers:{'Content-Type':'audio/mpeg','Content-Length':String(len)}});
  let a=m[1]===''?Math.max(0,len-(+m[2]||0)):+m[1],b=m[1]!==''&&m[2]!==''?+m[2]:len-1;b=Math.min(b,len-1);
  if(a>b||a>=len)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+len}});
  return new Response(buf.slice(a,b+1),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Range':`bytes ${a}-${b}/${len}`,'Content-Length':String(b-a+1),'Accept-Ranges':'bytes'}});
}
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(/\.mp3$/.test(url.pathname)){ // audio : copie téléchargée si elle existe, sinon réseau
    e.respondWith(caches.open('coran-audio').then(c=>c.match(req.url,{ignoreSearch:true,ignoreVary:true})).then(hit=>hit?ranged(hit,req.headers.get('range')):fetch(req)).catch(()=>fetch(req)));
    return;
  }
  if(req.headers.get('range'))return;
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
