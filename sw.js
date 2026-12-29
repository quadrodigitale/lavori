/* l'app si apre anche senza rete: prima si prova online, se non va si usa l'ultima copia. I file dei dati hanno un nome nuovo ogni volta: quelli gia' presi non si riscaricano */
const C='lavori-3',B=['./','index.html','porta.js','fuori.js','manifest.webmanifest','icona-180.png','icona-192.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(B)).catch(()=>{}))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('lavori-')&&x!=C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!='GET'||u.origin!=location.origin||u.pathname.includes('/foto/'))return;const dati=/\/dati-[^/]*$/.test(u.pathname);e.respondWith((async()=>{const c=await caches.open(C),ho=await c.match(e.request,{ignoreSearch:true});if(dati&&ho)return ho;
 const rete=fetch(e.request).then(async r=>{if(r.ok){await c.put(e.request,r.clone());if(dati)for(const k of await c.keys())if(/\/dati-/.test(k.url)&&k.url!=e.request.url)await c.delete(k)}return r});
 if(!ho)return rete.catch(()=>Response.error());try{const r=await Promise.race([rete,new Promise((_,x)=>setTimeout(x,5000))]);return r.ok?r:ho}catch{rete.catch(()=>{});return ho}})())});
