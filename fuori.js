/* Quello che all'app dava Claude, qui lo da' il telefono: archivio, foto e salvataggio dei PDF.
   Tutto quello che contiene nomi e importi e' scritto sul telefono gia' cifrato, con una chiave che esce solo dal dispositivo ammesso. */
(()=>{const{ARC,chiudi,apri}=self.PORTA,TE=new TextEncoder,TD=new TextDecoder;
const J=(k,o)=>chiudi(k,TE.encode(JSON.stringify(o))),L=async(k,b)=>JSON.parse(TD.decode(await apri(k,b)));
const prendi=async f=>{let r;try{r=await fetch(f,{cache:'no-cache'})}catch{throw Object.assign(Error('rete'),{code:'rete'})}if(!r.ok)throw Object.assign(Error('rete'),{code:'rete'});return r.arrayBuffer()};
const dice=t=>{const e=document.querySelector('#t span');if(e)e.textContent=t};
self.APRI=async(k,lk,CH,dk)=>{
 const M=new Map,ON=new Set,URLF=new Map,FM=new Map,scrivi=(p,o)=>J(lk,o).then(b=>ARC.metti('doc',p,b));let D;
 {const ks=await ARC.chiavi('doc'),vs=await ARC.tutti('doc');await Promise.all(ks.map(async(p,i)=>{try{M.set(p,await L(lk,vs[i]))}catch{await ARC.togli('doc',p)}}))}
 {const ks=await ARC.chiavi('foto'),vs=await ARC.tutti('foto');ks.forEach((id,i)=>{FM.set(id,vs[i]);if(vs[i].b)URLF.set(id,URL.createObjectURL(vs[i].b))})}
 /* unisce i dati online a quelli scritti qui (o.m = scritto qui e non ancora online). Vince il piu' recente. Restituisce le parti cambiate */
 const unisci=async(N,di)=>{const FK=await crypto.subtle.importKey('raw',self.PORTA.d64(N.fk),'AES-GCM',false,['decrypt']),att=[],cam=new Set,via=new Map(N.via||[]);
  /* prima le foto, cosi' quando arrivano i lavori ci sono gia'. Se ne manca una si riprova la volta dopo */
  const MAN=[];for(const x of N.foto){const o=FM.get(x[0]);if(!o)MAN.push(x);else if(o.m){const q={b:o.b};FM.set(x[0],q);att.push(ARC.metti('foto',x[0],q))}}
  let n=0;const tot=MAN.length,una=async()=>{for(let x;x=MAN.shift();){const[id,f,t]=x;try{const b=new Blob([await apri(FK,await prendi('foto/'+f))],{type:t}),o={b};await ARC.metti('foto',id,o);FM.set(id,o);URLF.set(id,URL.createObjectURL(b))}catch(e){console.warn('foto',id,e)}di?.(++n,tot)}};if(tot){di?.(0,tot);await Promise.all([una(),una(),una()])}
  ON.clear();for(const[p,d,t]of N.doc){ON.add(p);const q=M.get(p),pari=q?.d&&JSON.stringify(q.d)===JSON.stringify(d);if(q&&!q.m&&pari)continue;if(q?.m&&!pari&&(q.t||q.d?.tm||0)>(t||d.tm||0))continue;const o={d};M.set(p,o);att.push(scrivi(p,o));if(!pari)cam.add(p.split('/')[0])}
  for(const[p,q]of[...M])if(!ON.has(p)&&(!q.m||!q.d||(via.get(p)||0)>=(q.t||0))){M.delete(p);att.push(ARC.togli('doc',p));if(q.d)cam.add(p.split('/')[0])}
  await Promise.all(att);return cam};
 const B0=await self.PORTA.leggiDati(CH.f);D=await L(k,B0);await self.PORTA.fissa(CH,B0);await unisci(D,(n,t)=>dice(`Preparo le foto, ${n} di ${t}`));
 /* ---- la memoria veloce dell'app: resta in memoria e si salva cifrata */
 let ME={};try{const b=await ARC.leggi('memo','io');if(b)ME=await L(lk,b)}catch{}let mt=0;const salvaME=()=>{clearTimeout(mt);mt=setTimeout(()=>J(lk,ME).then(b=>ARC.metti('memo','io',b)).catch(()=>{}),250)};
 self.MEMO={getItem:k=>k in ME?ME[k]:null,setItem(k,v){v=String(v);if(ME[k]!==v){ME[k]=v;salvaME()}},removeItem(k){if(k in ME){delete ME[k];salvaME()}}};
 /* ---- gli stessi servizi, con gli stessi nomi */
 const AS=new Map,foto=c=>({metadata:{fromCache:false},docs:[...M].filter(([p,o])=>o.d&&p.startsWith(c+'/')).map(([p,o])=>({id:p.slice(c.length+1),data:()=>structuredClone(o.d)})),get empty(){return!this.docs.length},get size(){return this.docs.length}}),avvisa=c=>{for(const f of AS.get(c)||[])setTimeout(()=>f(foto(c)),0)};
 const doc=p=>({async set(d){d=structuredClone(d);const o={d,m:1,t:Date.now()};await scrivi(p,o);M.set(p,o);avvisa(p.split('/')[0])},async delete(){if(ON.has(p)){const o={m:1,t:Date.now()};await scrivi(p,o);M.set(p,o)}else{await ARC.togli('doc',p);M.delete(p)}avvisa(p.split('/')[0])},async get(){const o=M.get(p);return{exists:!!o?.d,id:p.split('/')[1],data:()=>o?.d}}});
 const DB={doc,collection:c=>({doc:i=>doc(c+'/'+i),onSnapshot(f){(AS.get(c)||AS.set(c,new Set).get(c)).add(f);setTimeout(()=>f(foto(c)),0);return()=>AS.get(c).delete(f)}})};
 const AF={async upload(b,{type}={}){const id='t'+[...crypto.getRandomValues(new Uint8Array(15))].map(x=>x.toString(16).padStart(2,'0')).join(''),o={b:b.type?b:new Blob([b],{type:type||'image/jpeg'}),m:1};try{await ARC.metti('foto',id,o)}catch(e){throw{code:e?.name=='QuotaExceededError'?'quota_or_state':'rete'}}FM.set(id,o);URLF.set(id,URL.createObjectURL(o.b));return{id}},async delete(id){const o=FM.get(id);if(!o)return;if(o.m){await ARC.togli('foto',id);FM.delete(id)}else{const x={x:1};await ARC.metti('foto',id,x);FM.set(id,x)}}};
 const salva=async({filename,data})=>{const f=new File([data],filename,{type:data.type||'application/octet-stream'});if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]});return}catch(e){if(e?.name=='AbortError')throw{code:'declined'};if(e?.name!='NotAllowedError')throw e}}const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)};
 self.claude={use:async n=>({db:DB,assets:AF,downloads:{save:salva}})[n]||null};self.FOTOL=id=>URLF.get(id);
 /* ---- novita' scritte qui e non ancora online */
 const nuove=()=>[...M].filter(([p,o])=>o.m&&!/^(impostazioni|meteo|diagnosi)\//.test(p));
 self.FUORI={versione:D.v,quante:()=>nuove().length+[...FM.values()].filter(o=>o.m).length,async file(){const F=[];for(const[id,o]of FM)if(o.m&&o.b){const u=new Uint8Array(await o.b.arrayBuffer());let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));F.push([id,o.b.type,btoa(s)])}const g=new Date;return{filename:`Novita_Lavori_${g.getFullYear()}-${String(g.getMonth()+1).padStart(2,'0')}-${String(g.getDate()).padStart(2,'0')}.json`,data:new Blob([JSON.stringify({da:'lavori',quando:g.toISOString(),online:D.v,doc:[...M].filter(([,o])=>o.m).map(([p,o])=>[p,o.d||null,o.t]),foto:F})],{type:'application/json'})}},salva};
 /* quando si torna sull'app: se online e' cambiato qualcosa lo prende da sola, senza chiederlo */
 let ult=Date.now(),sto=0;const rinfresca=async()=>{if(sto||document.hidden||Date.now()-ult<15000)return;sto=1;ult=Date.now();try{const C2=JSON.parse(TD.decode(await prendi('chiavi.json')));if(C2.f!=CH.f){const B=await prendi(C2.f),N=await L(await dk(C2),B),cam=await unisci(N);await self.PORTA.fissa(C2,B);CH=C2;self.FUORI.versione=N.v;for(const c of cam)avvisa(c)}}catch(e){console.warn('aggiorna',e)}sto=0};self.FUORI.rinfresca=()=>{ult=0;return rinfresca()};
 const icona=navigator.standalone||matchMedia('(display-mode: standalone)').matches,z=document.createElement('i');z.style.cssText='position:fixed;top:0;width:1px;height:env(safe-area-inset-top)';document.body.append(z);const su=icona&&z.offsetHeight>0;
 document.open();document.write(su?D.html.replace('<body>','<body class="fuori">'):D.html);document.close();document.addEventListener('visibilitychange',rinfresca);self.addEventListener('pageshow',rinfresca);self.addEventListener('online',rinfresca);setTimeout(self.FUORI.rinfresca,900)}})();
