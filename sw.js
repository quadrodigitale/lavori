/* l'app si apre anche senza rete: prima si prova online, se non va si usa l'ultima copia */
const C='lavori-1',B=['./','index.html','porta.js','manifest.webmanifest','icona-180.png','icona-192.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(B)).catch(()=>{}))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('lavori-')&&x!=C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!='GET'||u.origin!=location.origin||u.pathname.includes('/foto/'))return;e.respondWith((async()=>{const c=await caches.open(C);try{const r=await Promise.race([fetch(e.request),new Promise((_,x)=>setTimeout(x,6000))]);if(r.ok)c.put(e.request,r.clone());return r}catch{return await c.match(e.request,{ignoreSearch:true})||Response.error()}})())});
