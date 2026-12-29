/* l'app si apre anche senza rete: per la porta si prova online, e se la rete e' lenta si usa la copia. Elenco, dati e foto li tiene la pagina */
const C='lavori-5',B=['./','index.html','porta.js','fuori.js','manifest.webmanifest','icona-180.png','icona-192.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(B)).catch(()=>{}))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('lavori-')&&x!=C&&x!='lavori-dati').map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!='GET'||u.origin!=location.origin||/\/(foto\/|dati-|chiavi\.json)/.test(u.pathname))return;e.respondWith((async()=>{const c=await caches.open(C),ho=await c.match(e.request,{ignoreSearch:true}),rete=fetch(e.request.url,{cache:'no-cache'}).then(async r=>{if(r.ok)await c.put(e.request,r.clone());return r});
 if(!ho)return rete.catch(()=>Response.error());rete.catch(()=>{});try{const r=await Promise.race([rete,new Promise((_,x)=>setTimeout(x,1800))]);return r.ok?r:ho}catch{return ho}})())});
